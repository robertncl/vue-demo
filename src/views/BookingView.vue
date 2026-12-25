<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import FlightRow from '@/components/flights/FlightRow.vue'
import StatusIcon from '@/components/common/StatusIcon.vue'
import { findAirport } from '@/data/airports'
import { findDestination } from '@/data/destinations'
import { useFlightsStore } from '@/stores/flights'
import { useTravelStore } from '@/stores/travel'
import { useI18n } from '@/i18n'
import { daysBetween, wallClock } from '@/lib/dates'
import { fareBreakdown, findFlight } from '@/lib/flights'
import { fromQuery, toQuery, travellerCount } from '@/lib/flightSearch'
import type { FlightOption } from '@/types/flights'

const route = useRoute()
const router = useRouter()
const flights = useFlightsStore()
const travel = useTravelStore()
const { t, plural, money, date } = useI18n()

const search = computed(() => fromQuery(route.query, flights.today).search)

function pick(from: string, to: string, day: string | undefined, id: unknown): FlightOption | null {
  if (!search.value || !day || typeof id !== 'string') return null
  return findFlight(from, to, day, search.value.cabin, flights.today, id) ?? null
}

const outbound = computed(() =>
  search.value
    ? pick(search.value.from, search.value.to, search.value.depart, route.query.out)
    : null,
)
const inbound = computed(() =>
  search.value?.trip === 'round'
    ? pick(search.value.to, search.value.from, search.value.return, route.query.ret)
    : null,
)

/** Everything the link promised could be found again. */
const ready = computed(() =>
  Boolean(search.value && outbound.value && (search.value.trip === 'oneway' || inbound.value)),
)

const fares = computed(() =>
  [outbound.value, inbound.value].filter((o): o is FlightOption => o !== null).map((o) => o.fare),
)
const breakdown = computed(() => fareBreakdown(fares.value, search.value!))

const origin = computed(() => findAirport(search.value!.from)!)
const destinationAirport = computed(() => findAirport(search.value!.to)!)
const guide = computed(() =>
  destinationAirport.value.destination
    ? findDestination(destinationAirport.value.destination)
    : undefined,
)

/**
 * Each flight at its own price, then what booking both together takes off, so
 * the receipt adds up to the total.
 */
const lines = computed(() => {
  const current = search.value!
  const rows = [{ key: 'out', label: t('flights.stepDepart'), amount: legTotal(outbound.value!) }]
  if (inbound.value) {
    rows.push({ key: 'ret', label: t('flights.stepReturn'), amount: legTotal(inbound.value) })
    const apart = rows.reduce((sum, row) => sum + row.amount, 0)
    const saving = apart - breakdown.value.total
    if (current.trip === 'round' && saving !== 0) {
      rows.push({ key: 'discount', label: t('booking.discount'), amount: -saving })
    }
  }
  return rows
})

/** What one flight costs the whole party, booked on its own. */
function legTotal(option: FlightOption) {
  return fareBreakdown([option.fare], search.value!).total
}

/** Who the total covers, and what each kind of traveller pays towards it. */
const party = computed(() => {
  const { adults, children, infants } = search.value!
  return [
    { key: 'adults', count: adults, amount: breakdown.value.adults },
    { key: 'children', count: children, amount: breakdown.value.children },
    { key: 'infants', count: infants, amount: breakdown.value.infants },
  ].filter((line) => line.count > 0)
})

const backToResults = computed(() => ({
  path: '/flights',
  query:
    search.value?.trip === 'round'
      ? { ...toQuery(search.value), out: String(route.query.out) }
      : toQuery(search.value!),
}))

/** Changing the departing flight starts the choice over, on the same search. */
const changeOutbound = computed(() => ({ path: '/flights', query: toQuery(search.value!) }))

const tracked = computed(() => (search.value ? flights.isTracked(search.value) : false))

/**
 * Turns the booking into a trip: dated, budgeted for the flights plus the
 * guide's daily budget for each traveller who pays, with the flights on the
 * itinerary as its first and last entries.
 */
function addToTrips() {
  const current = search.value!
  const out = outbound.value!
  const back = inbound.value
  const endDate = current.trip === 'round' && current.return ? current.return : current.depart
  const days = daysBetween(current.depart, endDate) + 1
  const payers = current.adults + current.children
  const stay = guide.value ? guide.value.dailyBudget * Math.max(1, days - 1) * payers : 0
  const total = breakdown.value.total
  const outCost = back ? Math.round((total * out.fare) / (out.fare + back.fare)) : total

  const place = guide.value
    ? `${guide.value.name}, ${guide.value.country}`
    : `${destinationAirport.value.city}, ${destinationAirport.value.country}`
  travel.addTrip({
    destination: place,
    startDate: current.depart,
    endDate,
    budget: total + stay,
  })

  const flightTitle = (option: FlightOption, from: string, to: string) =>
    t('booking.flightActivity', {
      numbers: option.segments.map((segment) => segment.flightNumber).join(' + '),
      from,
      to,
    })
  travel.addActivity({
    day: 1,
    time: wallClock(out.departs),
    title: flightTitle(out, current.from, current.to),
    cost: outCost,
  })
  if (back) {
    travel.addActivity({
      day: days,
      time: wallClock(back.departs),
      title: flightTitle(back, current.to, current.from),
      cost: total - outCost,
    })
  }
  router.push('/trips')
}
</script>

<template>
  <main class="page booking">
    <template v-if="ready && search">
      <header class="stack-4">
        <nav class="acme-breadcrumbs" :aria-label="t('detail.breadcrumbs')">
          <RouterLink to="/">{{ t('nav.flights') }}</RouterLink>
          <span aria-hidden="true">/</span>
          <RouterLink :to="backToResults">{{ t('booking.results') }}</RouterLink>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{{ t('booking.title') }}</span>
        </nav>
        <div class="stack">
          <h1>{{ t('flights.title', { from: origin.city, to: destinationAirport.city }) }}</h1>
          <p class="small muted">
            {{ plural('search.travellers', travellerCount(search)) }} ·
            {{ t(`search.cabin_${search.cabin}`) }} · {{ t(`search.trip_${search.trip}`) }}
          </p>
        </div>
        <nav v-if="search.trip === 'round'" class="steps" :aria-label="t('flights.stepsLabel')">
          <ol>
            <li>1. {{ t('flights.stepDepart') }}</li>
            <li>2. {{ t('flights.stepReturn') }}</li>
            <li aria-current="step">3. {{ t('flights.stepBook') }}</li>
          </ol>
        </nav>
      </header>

      <div class="cols">
        <div class="stack-8">
          <section class="stack-4">
            <div class="split">
              <h2>{{ t('booking.departing', { date: date(search.depart, 'long') }) }}</h2>
              <RouterLink class="small" :to="changeOutbound">{{
                t('flights.changeFlight')
              }}</RouterLink>
            </div>
            <ul class="acme-card flight-list">
              <FlightRow
                :option="outbound!"
                :total="legTotal(outbound!)"
                :price-note="t('flights.oneWayFare')"
                :cabin="search.cabin"
                open
              />
            </ul>
          </section>
          <section v-if="inbound" class="stack-4">
            <div class="split">
              <h2>{{ t('booking.returning', { date: date(search.return!, 'long') }) }}</h2>
              <RouterLink class="small" :to="backToResults">{{
                t('flights.changeFlight')
              }}</RouterLink>
            </div>
            <ul class="acme-card flight-list">
              <FlightRow
                :option="inbound"
                :total="legTotal(inbound)"
                :price-note="t('flights.oneWayFare')"
                :cabin="search.cabin"
                open
              />
            </ul>
          </section>
        </div>

        <aside class="stack-4">
          <section class="acme-card">
            <div class="acme-card__body stack-4">
              <h2>{{ t('booking.priceTitle') }}</h2>
              <table class="acme-table fares">
                <tbody>
                  <tr v-for="line in lines" :key="line.key">
                    <th scope="row">{{ line.label }}</th>
                    <td class="acme-table__num">{{ money(line.amount) }}</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row">
                      <span class="row-name">{{ t('booking.total') }}</span>
                      <span v-if="party.length === 1" class="row-sub">
                        {{ plural(`booking.${party[0]!.key}`, party[0]!.count) }}
                      </span>
                    </th>
                    <td class="acme-table__num big-price total">{{ money(breakdown.total) }}</td>
                  </tr>
                </tfoot>
              </table>
              <ul v-if="party.length > 1" class="party small muted">
                <li v-for="line in party" :key="line.key" class="split">
                  <span>{{ plural(`booking.${line.key}`, line.count) }}</span>
                  <span class="num">{{ money(line.amount) }}</span>
                </li>
              </ul>
              <p class="tiny muted">{{ t('booking.fareNote') }}</p>
              <div class="stack-4 actions">
                <button
                  class="acme-btn acme-btn--primary acme-btn--lg acme-btn--block"
                  type="button"
                  @click="addToTrips"
                >
                  {{ t('booking.addToTrips') }}
                </button>
                <label class="acme-switch">
                  <input
                    type="checkbox"
                    :checked="tracked"
                    @change="flights.toggleTracked(search)"
                  />
                  {{ t('flights.trackPrices') }}
                </label>
              </div>
            </div>
          </section>

          <div class="acme-alert">
            <span class="acme-alert__icon"><StatusIcon variant="info" /></span>
            <p>{{ t('booking.demoNote') }}</p>
          </div>

          <RouterLink v-if="guide" class="small" :to="`/destinations/${guide.slug}`">
            {{ t('topPick.readGuideNamed', { name: guide.name }) }}
          </RouterLink>
        </aside>
      </div>
    </template>

    <div v-else class="acme-card empty-state">
      <h1>{{ t('booking.missingTitle') }}</h1>
      <p class="muted">{{ t('booking.missingBody') }}</p>
      <RouterLink
        class="acme-btn acme-btn--primary"
        :to="search ? { path: '/flights', query: toQuery(search) } : '/'"
      >
        {{ t('booking.searchAgain') }}
      </RouterLink>
    </div>
  </main>
</template>

<style scoped>
.flight-list {
  margin: 0;
  padding: 0;
}

/* The receipt sits flush with the card's own padding. */
.fares :is(th, td) {
  padding-inline: 0;
}

.fares tbody tr:hover {
  background: none;
}

.fares tfoot :is(th, td) {
  padding-block: var(--acme-space-3) 0;
  border: 0;
  background: none;
  font-size: var(--acme-text-sm);
  color: var(--acme-color-text);
}

.fares .total {
  font-size: var(--acme-text-2xl);
}

.party {
  display: grid;
  gap: var(--acme-space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
