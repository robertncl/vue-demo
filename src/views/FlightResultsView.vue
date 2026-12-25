<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import FlightSearchForm from '@/components/flights/FlightSearchForm.vue'
import FilterBar from '@/components/flights/FilterBar.vue'
import FlightRow from '@/components/flights/FlightRow.vue'
import DateStrip from '@/components/flights/DateStrip.vue'
import DateGrid from '@/components/flights/DateGrid.vue'
import PriceGraph from '@/components/flights/PriceGraph.vue'
import PriceInsights from '@/components/flights/PriceInsights.vue'
import DepartureBars from '@/components/flights/DepartureBars.vue'
import TabSet from '@/components/common/TabSet.vue'
import ModalDialog from '@/components/flights/ModalDialog.vue'
import { findAirport } from '@/data/airports'
import { useFlightsStore } from '@/stores/flights'
import { useI18n } from '@/i18n'
import { useCompact } from '@/lib/compact'
import { addDays } from '@/lib/dates'
import { applyFilters, defaultFilters } from '@/lib/flightFilters'
import {
  flightsOn,
  medianEmissions,
  nearestCheaperDay,
  priceInsight,
  sortOptions,
  tripLength,
  tripTotal,
} from '@/lib/flights'
import { fromQuery, searchKey, toQuery, travellerCount } from '@/lib/flightSearch'
import type { FlightOption, FlightSearch, SortMode } from '@/types/flights'

const route = useRoute()
const router = useRouter()
const flights = useFlightsStore()
const { t, plural, date } = useI18n()

const hasQuery = computed(() => Object.keys(route.query).length > 0)
const parsed = computed(() => fromQuery(route.query, flights.today))
const search = computed(() => parsed.value.search)

watch(search, (value) => value && flights.remember(value), { immediate: true })

const city = (code: string) => findAirport(code)?.city ?? code

/* Steps: departing, then (for a round trip) returning, then booking ----- */

const outboundOptions = computed(() =>
  search.value
    ? flightsOn(
        search.value.from,
        search.value.to,
        search.value.depart,
        search.value.cabin,
        flights.today,
      )
    : [],
)

const returnOptions = computed(() =>
  search.value?.trip === 'round' && search.value.return
    ? flightsOn(
        search.value.to,
        search.value.from,
        search.value.return,
        search.value.cabin,
        flights.today,
      )
    : [],
)

const selectedOutbound = computed(() => {
  const id = route.query.out
  return typeof id === 'string' ? (outboundOptions.value.find((o) => o.id === id) ?? null) : null
})

const step = computed<'out' | 'return'>(() =>
  search.value?.trip === 'round' && selectedOutbound.value ? 'return' : 'out',
)

const options = computed(() => (step.value === 'out' ? outboundOptions.value : returnOptions.value))

const cheapestReturnFare = computed(() =>
  returnOptions.value.length ? Math.min(...returnOptions.value.map((o) => o.fare)) : null,
)

/** A round trip with nothing flying home can't be priced, so it can't be sold. */
const noReturn = computed(
  () => search.value?.trip === 'round' && step.value === 'out' && cheapestReturnFare.value === null,
)

/**
 * The total shown on each row. Departing round-trip rows are priced with the
 * cheapest return, as the cheapest way to book that outbound.
 */
function priceOf(option: FlightOption): number {
  const current = search.value!
  if (current.trip === 'oneway') return tripTotal([option.fare], current)
  if (step.value === 'out') return tripTotal([option.fare, cheapestReturnFare.value ?? 0], current)
  return tripTotal([selectedOutbound.value!.fare, option.fare], current)
}

const priceNote = computed(() =>
  search.value?.trip === 'oneway' ? t('flights.oneWay') : t('flights.roundTrip'),
)

/* Filters and sorting ---------------------------------------------------- */

const filters = ref(defaultFilters())
const sort = ref<SortMode>('best')
const showAll = ref(false)

watch(
  () => (search.value ? `${searchKey(search.value)}|${step.value}` : ''),
  () => {
    filters.value = defaultFilters()
    showAll.value = false
  },
)

const filtered = computed(() => applyFilters(options.value, filters.value, priceOf))
const sorted = computed(() => sortOptions(filtered.value, sort.value))
const median = computed(() => medianEmissions(options.value))

const TOP_COUNT = 3
const PAGE = 10
const top = computed(() => (sort.value === 'best' ? sorted.value.slice(0, TOP_COUNT) : []))
const others = computed(() =>
  sort.value === 'best' ? sorted.value.slice(TOP_COUNT) : sorted.value,
)
const visibleOthers = computed(() => (showAll.value ? others.value : others.value.slice(0, PAGE)))

const sortModes: SortMode[] = ['best', 'cheapest', 'fastest']
const listId = `flights-${useId()}`
const sortTabs = computed(() => sortModes.map((id) => ({ id, label: t(`flights.sort_${id}`) })))

/** On a phone the filters and the sort order wait behind one button. */
const compact = useCompact()
const showControls = ref(false)
const controlsOpen = computed(() => !compact.value || showControls.value)

/* Navigation -------------------------------------------------------------- */

/** A valid search shows as a heading; the form opens when you ask to change it. */
const editing = ref(false)

function go(next: FlightSearch, extra: Record<string, string> = {}) {
  editing.value = false
  router.push({ path: '/flights', query: { ...toQuery(next), ...extra } })
}

/** A new departure date keeps the trip the same length. */
function pickDepart(depart: string) {
  const current = search.value!
  const ret = current.trip === 'round' ? addDays(depart, tripLength(current)) : undefined
  go({ ...current, depart, return: ret })
  graphDialog.value?.close()
}

function pickDates({ depart, ret }: { depart: string; ret: string }) {
  go({ ...search.value!, depart, return: ret })
  gridDialog.value?.close()
}

function select(option: FlightOption) {
  const current = search.value!
  if (current.trip === 'oneway') {
    router.push({ path: '/flights/booking', query: { ...toQuery(current), out: option.id } })
  } else if (step.value === 'out') {
    go(current, { out: option.id })
  } else {
    router.push({
      path: '/flights/booking',
      query: { ...toQuery(current), out: selectedOutbound.value!.id, ret: option.id },
    })
  }
}

function changeOutbound() {
  go(search.value!)
}

/* Tools ------------------------------------------------------------------- */

const gridDialog = ref<InstanceType<typeof ModalDialog> | null>(null)
const graphDialog = ref<InstanceType<typeof ModalDialog> | null>(null)

const insight = computed(() =>
  search.value && step.value === 'out' && !noReturn.value
    ? priceInsight(search.value, flights.today)
    : null,
)

/** When today's price is high, the closest day that would cost noticeably less. */
const cheaper = computed(() =>
  search.value && insight.value?.level === 'high'
    ? nearestCheaperDay(search.value, flights.today)
    : null,
)

const tracked = computed(() => (search.value ? flights.isTracked(search.value) : false))

const summary = computed(() => {
  const current = search.value!
  const dates =
    current.trip === 'round' && current.return
      ? `${date(current.depart)} – ${date(current.return)}`
      : date(current.depart)
  return [
    dates,
    plural('search.travellers', travellerCount(current)),
    t(`search.cabin_${current.cabin}`),
    t(`search.trip_${current.trip}`),
  ].join(' · ')
})

const listHeading = (kind: 'top' | 'other') =>
  t(`flights.${kind}${step.value === 'out' ? 'Departing' : 'Returning'}`)
</script>

<template>
  <main class="page results">
    <FlightSearchForm
      v-if="!search || editing"
      :initial="hasQuery ? parsed.draft : flights.lastSearch"
      :problems="hasQuery ? parsed.problems : []"
      @search="go"
    />

    <template v-if="search">
      <header class="stack-4">
        <div class="split split--center">
          <div class="stack">
            <h1>{{ t('flights.title', { from: city(search.from), to: city(search.to) }) }}</h1>
            <p class="small muted num">{{ summary }}</p>
          </div>
          <div class="row">
            <label class="acme-switch track">
              <input
                type="checkbox"
                :checked="tracked"
                :disabled="noReturn"
                @change="flights.toggleTracked(search)"
              />
              {{ t('flights.trackPrices') }}
            </label>
            <button
              class="acme-btn acme-btn--secondary"
              type="button"
              :aria-expanded="editing"
              @click="editing = !editing"
            >
              {{ t('flights.changeSearch') }}
            </button>
          </div>
        </div>

        <p v-if="tracked" class="small muted" role="status">
          {{ t('flights.trackingOn') }}
          <RouterLink to="/tracked">{{ t('flights.seeTracked') }}</RouterLink>
        </p>

        <nav v-if="search.trip === 'round'" class="steps" :aria-label="t('flights.stepsLabel')">
          <ol>
            <li :aria-current="step === 'out' ? 'step' : undefined">
              1. {{ t('flights.stepDepart') }}
            </li>
            <li :aria-current="step === 'return' ? 'step' : undefined">
              2. {{ t('flights.stepReturn') }}
            </li>
            <li>3. {{ t('flights.stepBook') }}</li>
          </ol>
        </nav>
      </header>

      <section v-if="step === 'return' && selectedOutbound" class="stack-4">
        <div class="split split--center">
          <h2>{{ t('flights.chosenDeparting', { date: date(search.depart) }) }}</h2>
          <button
            class="acme-btn acme-btn--secondary acme-btn--sm"
            type="button"
            @click="changeOutbound"
          >
            {{ t('flights.changeFlight') }}
          </button>
        </div>
        <ul class="acme-card flight-list">
          <FlightRow
            :option="selectedOutbound"
            :total="tripTotal([selectedOutbound.fare], search)"
            :price-note="t('flights.oneWayFare')"
            :cabin="search.cabin"
            :median-emissions="medianEmissions(outboundOptions)"
          />
        </ul>
      </section>

      <section v-if="step === 'out'" class="stack" :aria-label="t('dates.toolsLabel')">
        <DateStrip :search="search" :observed="flights.today" @pick="pickDepart" />
        <div class="split split--center">
          <p class="tiny muted">
            <template v-if="search.trip === 'round'">{{ t('dates.sameLength') }}</template>
          </p>
          <div class="row tool-buttons">
            <button
              v-if="search.trip === 'round'"
              class="acme-btn acme-btn--ghost acme-btn--sm"
              type="button"
              @click="gridDialog?.open()"
            >
              {{ t('dates.gridTitle') }}
            </button>
            <button
              class="acme-btn acme-btn--ghost acme-btn--sm"
              type="button"
              @click="graphDialog?.open()"
            >
              {{ t('graph.title') }}
            </button>
          </div>
        </div>
      </section>

      <div class="layout" :class="{ cols: insight }">
        <div class="stack-4 list">
          <button
            v-if="compact"
            class="acme-btn acme-btn--secondary acme-btn--sm filter-toggle"
            type="button"
            :aria-expanded="showControls"
            @click="showControls = !showControls"
          >
            {{ t('flights.filterSort') }}
          </button>
          <template v-if="controlsOpen">
            <FilterBar v-model="filters" :options="options" :price-of="priceOf" />
            <TabSet
              v-model="sort"
              class="sort"
              :label="t('flights.sortLabel')"
              :tabs="sortTabs"
              :controls="listId"
            />
          </template>

          <p class="acme-visually-hidden" aria-live="polite">
            {{ plural('flights.resultCount', filtered.length) }}
          </p>

          <div v-if="noReturn" class="acme-card empty-state">
            <h2>{{ t('flights.noReturnTitle') }}</h2>
            <p class="muted">{{ t('flights.noReturnBody', { date: date(search.return!) }) }}</p>
          </div>

          <div v-else-if="options.length === 0" class="acme-card empty-state">
            <h2>{{ t('flights.noFlightsTitle') }}</h2>
            <p class="muted">{{ t('flights.noFlightsBody') }}</p>
          </div>

          <div v-else-if="filtered.length === 0" class="acme-card empty-state">
            <h2>{{ t('flights.noMatchTitle') }}</h2>
            <p class="muted">{{ plural('flights.noMatchBody', options.length) }}</p>
            <button
              class="acme-btn acme-btn--secondary"
              type="button"
              @click="filters = defaultFilters()"
            >
              {{ t('flights.clearFilters') }}
            </button>
          </div>

          <div
            v-else
            :id="listId"
            class="stack-8"
            role="tabpanel"
            :aria-label="t(`flights.sort_${sort}`)"
          >
            <section v-if="top.length" class="stack-4 list-section">
              <div class="stack">
                <div class="split">
                  <h2>{{ listHeading('top') }}</h2>
                  <p class="small muted">{{ plural('flights.resultCount', filtered.length) }}</p>
                </div>
                <p class="small muted">{{ t('flights.bestNote') }}</p>
              </div>
              <ul class="acme-card flight-list">
                <FlightRow
                  v-for="option in top"
                  :key="option.id"
                  :option="option"
                  :total="priceOf(option)"
                  :price-note="priceNote"
                  :cabin="search.cabin"
                  :median-emissions="median"
                  :action-label="t('flights.select')"
                  @select="select"
                />
              </ul>
            </section>

            <section v-if="others.length" class="stack-4 list-section">
              <div class="split">
                <h2>
                  {{ sort === 'best' ? listHeading('other') : t(`flights.sortedBy_${sort}`) }}
                </h2>
                <p v-if="sort !== 'best'" class="small muted">
                  {{ plural('flights.resultCount', filtered.length) }}
                </p>
              </div>
              <ul class="acme-card flight-list">
                <FlightRow
                  v-for="option in visibleOthers"
                  :key="option.id"
                  :option="option"
                  :total="priceOf(option)"
                  :price-note="priceNote"
                  :cabin="search.cabin"
                  :median-emissions="median"
                  :action-label="t('flights.select')"
                  @select="select"
                />
              </ul>
              <button
                v-if="!showAll && others.length > PAGE"
                class="acme-btn acme-btn--secondary show-more"
                type="button"
                @click="showAll = true"
              >
                {{ plural('flights.showMore', others.length - PAGE) }}
              </button>
            </section>

            <p class="tiny muted">{{ plural('flights.priceNote', travellerCount(search)) }}</p>
          </div>
        </div>

        <aside v-if="insight" class="stack-4 rail">
          <PriceInsights :insight="insight" :cheaper="cheaper" @pick="pickDepart" />
          <DepartureBars
            v-if="!compact"
            :search="search"
            :observed="flights.today"
            @open="graphDialog?.open()"
          />
        </aside>
      </div>

      <ModalDialog ref="gridDialog" :title="t('dates.gridTitle')">
        <DateGrid :search="search" :observed="flights.today" @pick="pickDates" />
      </ModalDialog>
      <ModalDialog ref="graphDialog" :title="t('graph.title')">
        <PriceGraph :search="search" :observed="flights.today" @pick="pickDepart" />
      </ModalDialog>
    </template>

    <div v-else-if="!hasQuery" class="acme-card empty-state">
      <h1>{{ t('flights.startTitle') }}</h1>
      <p class="muted">{{ t('flights.startBody') }}</p>
    </div>
  </main>
</template>

<style scoped>
.flight-list {
  margin: 0;
  padding: 0;
}

.show-more {
  justify-self: center;
}

/* Below the two-column width the price verdict comes before the list it judges. */
@media (max-width: 1023.98px) {
  .rail {
    order: -1;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
  }
}

@media (max-width: 639.98px) {
  .filter-toggle {
    justify-self: start;
  }
}
</style>
