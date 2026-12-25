<script setup lang="ts">
import { computed, nextTick, reactive, ref, useId, watch } from 'vue'
import AirportInput from './AirportInput.vue'
import AppIcon from '@/components/common/AppIcon.vue'
import PassengerPicker from './PassengerPicker.vue'
import StatusIcon from '@/components/common/StatusIcon.vue'
import { useFlightsStore } from '@/stores/flights'
import { useI18n } from '@/i18n'
import { addDays, daysBetween, isIsoDate } from '@/lib/dates'
import {
  BOOKING_HORIZON_DAYS,
  cabins,
  defaultSearch,
  searchProblems,
  tripTypes,
  type SearchProblem,
} from '@/lib/flightSearch'
import type { Cabin, FlightSearch, Passengers, TripType } from '@/types/flights'

const props = defineProps<{
  /** Fills the form; missing fields fall back to sensible defaults. */
  initial?: Partial<FlightSearch> | null
  /** Problems found before the form was shown, e.g. in a shared link. */
  problems?: SearchProblem[]
}>()

const emit = defineEmits<{
  search: [search: FlightSearch]
}>()

const flights = useFlightsStore()
const { t } = useI18n()
const uid = useId()
const ids = {
  trip: `${uid}-trip`,
  from: `${uid}-from`,
  to: `${uid}-to`,
  depart: `${uid}-depart`,
  return: `${uid}-return`,
  cabin: `${uid}-cabin`,
}

const form = reactive({
  trip: 'round' as TripType,
  from: '',
  to: '',
  depart: '',
  return: '',
  cabin: 'economy' as Cabin,
})
const passengers = ref<Passengers>({ adults: 1, children: 0, infants: 0 })
const problems = ref<SearchProblem[]>([])

/** Remembered so moving the departure can move the return with it. */
let lastDepart = ''

function fill(initial: Partial<FlightSearch> | null | undefined) {
  const base = defaultSearch(initial?.from ?? flights.homeAirport, initial?.to ?? '', flights.today)
  const usable = (date: string | undefined) =>
    isIsoDate(date) && date >= flights.today ? date : undefined
  form.trip = initial?.trip ?? 'round'
  form.from = initial?.from ?? base.from
  form.to = initial?.to ?? ''
  form.depart = usable(initial?.depart) ?? base.depart
  form.return = usable(initial?.return) ?? addDays(form.depart, 7)
  form.cabin = initial?.cabin ?? 'economy'
  passengers.value = {
    adults: Number.isInteger(initial?.adults) ? initial!.adults! : 1,
    children: Number.isInteger(initial?.children) ? initial!.children! : 0,
    infants: Number.isInteger(initial?.infants) ? initial!.infants! : 0,
  }
  lastDepart = form.depart
  problems.value = props.problems ?? []
}

watch(() => props.initial, fill, { immediate: true, deep: true })

const maxDate = computed(() => addDays(flights.today, BOOKING_HORIZON_DAYS))

/** Moving the departure keeps the trip the same length, as most people intend. */
function onDepartChange() {
  if (isIsoDate(lastDepart) && isIsoDate(form.depart) && isIsoDate(form.return)) {
    const shifted = addDays(form.return, daysBetween(lastDepart, form.depart))
    form.return = shifted < form.depart ? form.depart : shifted
  }
  lastDepart = form.depart
  clear('depart')
}

function swap() {
  ;[form.from, form.to] = [form.to, form.from]
  clear('from')
  clear('to')
  clear('same')
}

function clear(problem: SearchProblem) {
  problems.value = problems.value.filter((p) => p !== problem)
}

function has(problem: SearchProblem) {
  return problems.value.includes(problem)
}

function build(): FlightSearch {
  const search: FlightSearch = {
    trip: form.trip,
    from: form.from,
    to: form.to,
    depart: form.depart,
    cabin: form.cabin,
    ...passengers.value,
  }
  if (form.trip === 'round') search.return = form.return
  return search
}

const FIELD_FOR: Record<SearchProblem, string | null> = {
  from: ids.from,
  to: ids.to,
  same: ids.to,
  depart: ids.depart,
  return: ids.return,
  passengers: null,
}

async function submit() {
  const search = build()
  problems.value = searchProblems(search, flights.today)
  if (problems.value.length) {
    await nextTick()
    const field = FIELD_FOR[problems.value[0]!]
    if (field) document.getElementById(field)?.focus()
    return
  }
  flights.remember(search)
  emit('search', search)
}
</script>

<template>
  <form
    class="acme-card search-form"
    role="search"
    :aria-label="t('search.label')"
    novalidate
    @submit.prevent="submit"
  >
    <div class="options">
      <fieldset class="trip-type">
        <legend class="acme-visually-hidden">{{ t('search.tripType') }}</legend>
        <label v-for="type in tripTypes" :key="type" class="acme-choice">
          <input v-model="form.trip" type="radio" :name="ids.trip" :value="type" />
          {{ t(`search.trip_${type}`) }}
        </label>
      </fieldset>

      <div class="party">
        <PassengerPicker v-model="passengers" @update:model-value="clear('passengers')" />

        <label class="acme-visually-hidden" :for="ids.cabin">{{ t('search.cabin') }}</label>
        <select :id="ids.cabin" v-model="form.cabin" class="acme-input cabin" name="cabin">
          <option v-for="cabin in cabins" :key="cabin" :value="cabin">
            {{ t(`search.cabin_${cabin}`) }}
          </option>
        </select>
      </div>
    </div>

    <div class="fields">
      <AirportInput
        :id="ids.from"
        v-model="form.from"
        class="from"
        name="from"
        :label="t('search.from')"
        :placeholder="t('search.fromPlaceholder')"
        :invalid="has('from')"
        @update:model-value="clear('from')"
      />
      <button
        class="acme-btn acme-btn--secondary acme-btn--icon swap"
        type="button"
        :aria-label="t('search.swap')"
        @click="swap"
      >
        <AppIcon name="swap" :size="16" />
      </button>
      <AirportInput
        :id="ids.to"
        v-model="form.to"
        class="to"
        name="to"
        :label="t('search.to')"
        :placeholder="t('search.toPlaceholder')"
        :invalid="has('to') || has('same')"
        @update:model-value="(clear('to'), clear('same'))"
      />

      <div class="dates" :class="{ single: form.trip === 'oneway' }">
        <div class="acme-field">
          <label class="acme-label" :for="ids.depart">{{ t('search.depart') }}</label>
          <input
            :id="ids.depart"
            v-model="form.depart"
            class="acme-input"
            type="date"
            name="depart"
            :min="flights.today"
            :max="maxDate"
            required
            :aria-invalid="has('depart')"
            @change="onDepartChange"
          />
        </div>
        <div v-if="form.trip === 'round'" class="acme-field">
          <label class="acme-label" :for="ids.return">{{ t('search.return') }}</label>
          <input
            :id="ids.return"
            v-model="form.return"
            class="acme-input"
            type="date"
            name="return"
            :min="form.depart || flights.today"
            :max="maxDate"
            required
            :aria-invalid="has('return')"
            @change="clear('return')"
          />
        </div>
      </div>

      <button class="acme-btn acme-btn--primary submit" type="submit">
        {{ t('search.submit') }}
      </button>
    </div>

    <div v-if="problems.length" class="acme-alert acme-alert--danger problems" role="alert">
      <span class="acme-alert__icon"><StatusIcon variant="danger" /></span>
      <ul>
        <li v-for="problem in problems" :key="problem">{{ t(`search.error_${problem}`) }}</li>
      </ul>
    </div>
  </form>
</template>

<style scoped>
.search-form {
  gap: var(--acme-space-4);
  padding: var(--acme-space-5);
  overflow: visible;
}

.options,
.trip-type,
.party {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--acme-space-3) var(--acme-space-5);
}

.trip-type {
  margin: 0;
  padding: 0;
  border: 0;
}

.party {
  gap: var(--acme-space-3);
}

.fields {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--acme-space-3);
}

/* Error text under a field must not push its neighbours out of line, so every
   field hangs from the top and the unlabelled buttons skip the label's height. */
.fields > :is(.swap, .submit) {
  margin-block-start: calc(var(--acme-text-sm) * var(--acme-leading-normal) + var(--acme-space-2));
}

.dates {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--acme-space-3);
}

.dates.single {
  grid-template-columns: minmax(0, 1fr);
}

.problems ul {
  margin: 0;
  padding-inline-start: var(--acme-space-5);
}

@media (min-width: 640px) {
  .fields {
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  }

  .dates {
    grid-column: 1 / 3;
  }
}

@media (min-width: 1024px) {
  .fields {
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) minmax(0, 1.3fr) auto;
  }

  .dates {
    grid-column: auto;
  }
}

@media (max-width: 639.98px) {
  .search-form {
    padding: var(--acme-space-4);
  }

  .fields > :is(.swap, .submit) {
    margin-block-start: 0;
  }

  .swap {
    justify-self: end;
  }

  .submit {
    min-height: var(--acme-control-lg);
    margin-block-start: var(--acme-space-1);
    font-size: var(--acme-text-md);
  }

  .dates .acme-input {
    padding-inline: var(--acme-space-2);
  }
}
</style>
