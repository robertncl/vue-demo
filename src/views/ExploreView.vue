<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import AirportInput from '@/components/flights/AirportInput.vue'
import { RouterLink } from 'vue-router'
import DealList from '@/components/flights/DealList.vue'
import SeasonBadge from '@/components/common/SeasonBadge.vue'
import { findAirport } from '@/data/airports'
import { regions } from '@/data/destinations'
import { useDestinationsStore } from '@/stores/destinations'
import { useFlightsStore } from '@/stores/flights'
import { useI18n } from '@/i18n'
import {
  NIGHTS,
  dealsFrom,
  departuresInMonth,
  tripLengths,
  upcomingMonths,
  type Deal,
  type TripLength,
} from '@/lib/deals'
import { useCompact } from '@/lib/compact'
import { toQuery } from '@/lib/flightSearch'
import type { Destination, Region } from '@/types/travel'

const flights = useFlightsStore()
const store = useDestinationsStore()
const compact = useCompact()
const { t, plural, money, date, duration, month: monthName, region: regionName } = useI18n()
const uid = useId()

const origin = ref(flights.homeAirport)
const months = computed(() => upcomingMonths(flights.today))
const month = ref(months.value[1]!)
const length = ref<TripLength>('week')
const region = ref<Region | 'all'>('all')
const nonstopOnly = ref(false)

/** The last airport that resolved, so a half-typed one doesn't empty the page. */
const from = ref(origin.value)
watch(origin, (code) => {
  if (findAirport(code)) from.value = code
})

const deals = computed(() =>
  dealsFrom(
    from.value,
    departuresInMonth(month.value, length.value),
    NIGHTS[length.value],
    flights.today,
  ),
)

const shown = computed(() =>
  deals.value.filter(
    (deal) =>
      (region.value === 'all' || deal.destination.region === region.value) &&
      (!nonstopOnly.value || deal.outbound.stops === 0),
  ),
)

const fromCity = computed(() => findAirport(from.value)?.city ?? from.value)

function stopsOf(deal: Deal) {
  return deal.outbound.stops === 0
    ? t('flights.nonstop')
    : plural('flights.stops', deal.outbound.stops)
}

function monthsOf(destination: Destination) {
  return destination.bestMonths.map((m) => monthName(m, true)).join(', ')
}
</script>

<template>
  <main class="page explore">
    <section class="stack-4">
      <div class="stack">
        <h1>{{ t('explore.title', { city: fromCity }) }}</h1>
        <p class="lede">{{ t('explore.subtitle') }}</p>
      </div>

      <form class="acme-card controls" :aria-label="t('explore.controlsLabel')" @submit.prevent>
        <div class="acme-card__body stack-4">
          <div class="fields">
            <AirportInput
              :id="`${uid}-from`"
              v-model="origin"
              name="from"
              :label="t('search.from')"
            />

            <div class="acme-field">
              <label class="acme-label" :for="`${uid}-month`">{{ t('explore.when') }}</label>
              <select :id="`${uid}-month`" v-model="month" class="acme-input" name="month">
                <option v-for="option in months" :key="option" :value="option">
                  {{ date(option, 'month') }}
                </option>
              </select>
            </div>

            <div class="acme-field">
              <label class="acme-label" :for="`${uid}-length`">{{ t('explore.length') }}</label>
              <select :id="`${uid}-length`" v-model="length" class="acme-input" name="length">
                <option v-for="option in tripLengths" :key="option" :value="option">
                  {{ t(`explore.length_${option}`) }}
                </option>
              </select>
            </div>

            <div class="acme-field">
              <label class="acme-label" :for="`${uid}-region`">{{
                t('destinations.region')
              }}</label>
              <select :id="`${uid}-region`" v-model="region" class="acme-input" name="region">
                <option value="all">{{ t('destinations.allRegions') }}</option>
                <option v-for="option in regions" :key="option" :value="option">
                  {{ regionName(option) }}
                </option>
              </select>
            </div>
          </div>

          <label class="acme-switch">
            <input v-model="nonstopOnly" type="checkbox" name="nonstop" />
            {{ t('explore.nonstopOnly') }}
          </label>
        </div>
      </form>
    </section>

    <section class="stack-4">
      <div class="split">
        <h2 :id="`${uid}-count`" aria-live="polite">
          {{ plural('explore.count', shown.length) }}
        </h2>
        <p class="small muted">{{ t('explore.priceNote') }}</p>
      </div>

      <DealList v-if="shown.length && compact" :deals="shown" />

      <div
        v-else-if="shown.length"
        class="framed framed--scroll"
        tabindex="0"
        role="region"
        :aria-labelledby="`${uid}-count`"
      >
        <table class="acme-table deals" :aria-labelledby="`${uid}-count`">
          <thead>
            <tr>
              <th scope="col">{{ t('destinations.colDestination') }}</th>
              <th scope="col">{{ t('explore.colDates') }}</th>
              <th scope="col">{{ t('explore.colFlight') }}</th>
              <th scope="col">{{ t('destinations.colMonths') }}</th>
              <th scope="col" class="acme-table__num" aria-sort="ascending">
                {{ t('search.trip_round') }}
              </th>
              <th scope="col">
                <span class="acme-visually-hidden">{{ t('common.actions') }}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="deal in shown" :key="deal.destination.slug" class="deal-row">
              <th scope="row">
                <RouterLink class="row-name" :to="`/destinations/${deal.destination.slug}`">
                  {{ deal.destination.name }}
                </RouterLink>
                <span class="row-sub">
                  {{ deal.destination.country }} · {{ regionName(deal.destination.region) }}
                </span>
              </th>
              <td class="num">
                {{ date(deal.search.depart, 'day') }} – {{ date(deal.search.return!, 'day') }}
              </td>
              <td>
                {{ stopsOf(deal) }}
                <span class="row-sub">{{ duration(deal.outbound.durationMin) }}</span>
              </td>
              <td>
                <SeasonBadge v-if="store.inSeason(deal.destination)" />
                <span class="row-sub">{{ monthsOf(deal.destination) }}</span>
              </td>
              <td class="acme-table__num row-name amount">{{ money(deal.total) }}</td>
              <td>
                <div class="row-actions">
                  <RouterLink
                    class="acme-btn acme-btn--secondary acme-btn--sm"
                    :to="{ path: '/flights', query: toQuery(deal.search) }"
                  >
                    {{ t('deals.viewFlights') }}
                    <span class="acme-visually-hidden">{{
                      t('deals.toPlace', { name: deal.destination.name })
                    }}</span>
                  </RouterLink>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="acme-card empty-state">
        <h3>{{ t('explore.emptyTitle') }}</h3>
        <p class="muted">{{ t('explore.emptyBody') }}</p>
      </div>
    </section>
  </main>
</template>

<style scoped>
/* The airport field's suggestions hang below the card. */
.controls {
  overflow: visible;
}

.fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr));
  gap: var(--acme-space-4);
}

.deals {
  min-inline-size: 860px;
}
</style>
