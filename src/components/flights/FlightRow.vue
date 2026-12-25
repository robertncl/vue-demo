<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import AirlineMark from './AirlineMark.vue'
import AppIcon from '@/components/common/AppIcon.vue'
import { findAirline } from '@/data/airlines'
import { findAirport } from '@/data/airports'
import { useI18n } from '@/i18n'
import type { Cabin, FlightOption } from '@/types/flights'

const props = defineProps<{
  option: FlightOption
  /** Total for everyone travelling, in USD. */
  total: number
  /** What the total covers, e.g. "round trip". */
  priceNote: string
  cabin: Cabin
  /** Median emissions of the result set, for the comparison line. */
  medianEmissions?: number
  /** The select button's text; omit for a read-only row. */
  actionLabel?: string
  /** Starts expanded, e.g. on the booking summary. */
  open?: boolean
}>()

const emit = defineEmits<{
  select: [option: FlightOption]
}>()

const { t, plural, money, time, duration, number } = useI18n()
const detailsId = `flight-${useId()}`
const expanded = ref(props.open ?? false)

const first = computed(() => props.option.segments[0]!)
const last = computed(() => props.option.segments[props.option.segments.length - 1]!)

const airlineNames = computed(() =>
  props.option.airlines.map((code) => findAirline(code)?.name ?? code).join(', '),
)

/** Days between the local departure date and a later local time, e.g. +1. */
function dayOffset(wallMinutes: number) {
  return Math.floor(wallMinutes / 1440) - Math.floor(props.option.departs / 1440)
}

function signed(n: number) {
  return n > 0 ? `+${n}` : `${n}`
}

const arrivalOffset = computed(() => dayOffset(props.option.arrives))

const stopsLabel = computed(() =>
  props.option.stops === 0 ? t('flights.nonstop') : plural('flights.stops', props.option.stops),
)

/** Under the stop count: the layover length and where, or every connecting airport. */
const stopsDetail = computed(() => {
  const { layovers } = props.option
  if (layovers.length === 0) return ''
  if (layovers.length === 1) return `${duration(layovers[0]!.durationMin)} ${layovers[0]!.airport}`
  return layovers.map((layover) => layover.airport).join(', ')
})

const emissionsDelta = computed(() => {
  const median = props.medianEmissions
  if (!median) return 0
  return Math.round(((props.option.emissionsKg - median) / median) * 100)
})

function airportName(code: string) {
  const airport = findAirport(code)
  return airport ? `${airport.name} (${code})` : code
}

function cityName(code: string) {
  return findAirport(code)?.city ?? code
}

function legroom(airlineCode: string, distanceKm: number) {
  if (props.cabin === 'economy') {
    return t('flights.legroom', { inches: findAirline(airlineCode)?.legroom ?? 31 })
  }
  if (props.cabin === 'premium') return t('flights.legroom', { inches: 38 })
  if (props.cabin === 'first') return t('flights.suite')
  return distanceKm > 4500 ? t('flights.flatBed') : t('flights.recliner')
}

const summaryLabel = computed(() =>
  t('flights.rowLabel', {
    airline: airlineNames.value,
    from: cityName(first.value.from),
    departs: time(props.option.departs),
    to: cityName(last.value.to),
    arrives: time(props.option.arrives),
    duration: duration(props.option.durationMin),
    stops: stopsLabel.value,
    price: money(props.total),
    note: props.priceNote,
  }),
)
</script>

<template>
  <li class="flight-row" :class="{ expanded }">
    <button
      class="summary"
      type="button"
      :aria-expanded="expanded"
      :aria-controls="detailsId"
      :aria-label="summaryLabel"
      @click="expanded = !expanded"
    >
      <AirlineMark :codes="option.airlines" />
      <span class="col when">
        <span class="lead num">
          {{ time(option.departs) }} – {{ time(option.arrives)
          }}<sup v-if="arrivalOffset" class="offset" dir="ltr">{{ signed(arrivalOffset) }}</sup>
        </span>
        <span class="sub">{{ airlineNames }}</span>
      </span>
      <span class="col length">
        <span class="lead">{{ duration(option.durationMin) }}</span>
        <span class="sub">{{ first.from }}–{{ last.to }}</span>
      </span>
      <span class="col stops">
        <span class="lead">{{ stopsLabel }}</span>
        <span class="sub">{{ stopsDetail }}</span>
      </span>
      <span class="col emissions">
        <span class="lead num">{{
          t('flights.emissions', { kg: number(option.emissionsKg) })
        }}</span>
        <span v-if="emissionsDelta <= -10" class="sub">
          {{ t('flights.emissionsLower', { pct: -emissionsDelta }) }}
        </span>
        <span v-else-if="emissionsDelta >= 10" class="sub">
          {{ t('flights.emissionsHigher', { pct: emissionsDelta }) }}
        </span>
        <span v-else class="sub">{{ t('flights.emissionsTypical') }}</span>
      </span>
      <span class="col price">
        <span class="lead amount">{{ money(total) }}</span>
        <span class="sub">{{ priceNote }}</span>
      </span>
      <AppIcon class="chevron" name="down" />
    </button>

    <div v-if="expanded" :id="detailsId" class="details">
      <ol class="timeline">
        <template v-for="(segment, index) in option.segments" :key="segment.flightNumber">
          <li class="segment">
            <p class="clock num">
              {{ time(segment.departs) }}
              <sup v-if="dayOffset(segment.departs)" class="offset" dir="ltr">
                {{ signed(dayOffset(segment.departs)) }}
              </sup>
            </p>
            <p>{{ airportName(segment.from) }}</p>
            <p class="muted">{{ duration(segment.durationMin) }}</p>
            <p class="muted">
              {{ findAirline(segment.airline)?.name }} · {{ t(`search.cabin_${cabin}`) }} ·
              {{ segment.aircraft }} ·
              <span class="code" dir="ltr">{{ segment.flightNumber }}</span> ·
              {{ legroom(segment.airline, segment.distanceKm) }}
            </p>
            <p class="clock num">
              {{ time(segment.arrives) }}
              <sup v-if="dayOffset(segment.arrives)" class="offset" dir="ltr">
                {{ signed(dayOffset(segment.arrives)) }}
              </sup>
            </p>
            <p>{{ airportName(segment.to) }}</p>
          </li>
          <li v-if="option.layovers[index]" class="layover">
            {{
              t('flights.layover', {
                duration: duration(option.layovers[index]!.durationMin),
                city: cityName(option.layovers[index]!.airport),
                code: option.layovers[index]!.airport,
              })
            }}
            <span v-if="option.layovers[index]!.overnight" class="acme-badge">
              {{ t('flights.overnight') }}
            </span>
          </li>
        </template>
      </ol>

      <div v-if="actionLabel" class="actions">
        <button
          class="acme-btn acme-btn--secondary select"
          type="button"
          @click="emit('select', option)"
        >
          {{ actionLabel }}
        </button>
      </div>
    </div>
  </li>
</template>

<style scoped>
.flight-row {
  list-style: none;
  /* The row lays itself out by its own width, so it fits a narrow column on a
     wide screen (the booking summary) as well as a phone. */
  container: flight-row / inline-size;
}

.flight-row + .flight-row {
  border-block-start: 1px solid var(--acme-color-border);
}

.summary {
  display: grid;
  grid-template-columns:
    auto minmax(0, 1.8fr) minmax(0, 1fr) minmax(0, 1.1fr) minmax(0, 1.1fr)
    minmax(5rem, auto) auto;
  align-items: center;
  gap: var(--acme-space-4);
  inline-size: 100%;
  padding: var(--acme-space-4) var(--acme-space-5);
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
  text-align: start;
  cursor: pointer;
  transition: background-color var(--acme-duration-fast) var(--acme-ease-out);
}

.summary:hover {
  background: var(--acme-color-surface);
}

.summary:focus-visible {
  outline-offset: -2px;
}

.col {
  display: grid;
  min-width: 0;
}

.lead {
  font-size: var(--acme-text-sm);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.sub {
  font-size: var(--acme-text-xs);
  color: var(--acme-color-text-muted);
}

.offset {
  margin-inline-start: 0.125rem;
  font-size: 0.75em;
  font-weight: 600;
  line-height: 1;
  color: var(--acme-color-text-muted);
}

.price {
  text-align: end;
}

.price .lead {
  font-size: var(--acme-text-md);
}

.chevron {
  color: var(--acme-color-text-subtle);
  transition: rotate var(--acme-duration-base) var(--acme-ease-in-out);
}

.expanded .chevron {
  rotate: 180deg;
}

.details {
  display: grid;
  gap: var(--acme-space-4);
  padding: var(--acme-space-4) var(--acme-space-5) var(--acme-space-5);
  border-block-start: 1px solid var(--acme-color-border);
  background: var(--acme-color-surface);
}

.timeline {
  display: grid;
  gap: var(--acme-space-4);
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: var(--acme-text-sm);
}

/* Times on the left, what happens at each on the right. */
.segment {
  display: grid;
  grid-template-columns: 7rem minmax(0, 1fr);
  gap: var(--acme-space-1) var(--acme-space-4);
}

.segment p {
  margin: 0;
}

.clock {
  font-weight: 600;
}

.code {
  font-family: var(--acme-font-mono);
  font-size: 0.9em;
}

.layover {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--acme-space-2);
  padding-block: var(--acme-space-2);
  border-block: 1px solid var(--acme-color-border);
  color: var(--acme-color-text-muted);
}

.actions {
  display: flex;
  justify-content: flex-end;
}

@container flight-row (max-width: 700px) {
  .summary {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: var(--acme-space-1) var(--acme-space-3);
  }

  .summary > :is(:first-child, .emissions, .chevron) {
    display: none;
  }

  .price {
    grid-area: 1 / 2;
    align-self: start;
  }

  .length,
  .stops {
    grid-column: 1 / -1;
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 var(--acme-space-2);
  }

  :is(.length, .stops) .lead {
    font-weight: 500;
  }

  .segment {
    grid-template-columns: 5.5rem minmax(0, 1fr);
    column-gap: var(--acme-space-3);
  }
}

@container flight-row (max-width: 480px) {
  .summary,
  .details {
    padding-inline: var(--acme-space-4);
  }

  /* No time, duration or stop count breaks in two. */
  .lead {
    white-space: nowrap;
  }

  .select {
    inline-size: 100%;
  }
}
</style>
