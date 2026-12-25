<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useDestinationsStore } from '@/stores/destinations'
import { useTravelStore } from '@/stores/travel'
import { useFlightsStore } from '@/stores/flights'
import { useI18n } from '@/i18n'
import DestinationMedia from '@/components/destinations/DestinationMedia.vue'
import SeasonBadge from '@/components/common/SeasonBadge.vue'
import StatusIcon from '@/components/common/StatusIcon.vue'
import { findAirport } from '@/data/airports'
import { addDays } from '@/lib/dates'
import { cheapestTrip, departureWindow } from '@/lib/deals'
import { toQuery } from '@/lib/flightSearch'
import type { Destination } from '@/types/travel'

const route = useRoute()
const store = useDestinationsStore()
const travel = useTravelStore()
const flights = useFlightsStore()
const { t, money, month, region, date } = useI18n()

const destination = computed(() => store.bySlug(String(route.params.slug)))

/** The cheapest week here from your airport, leaving in the next two to eight weeks. */
const flightDeal = computed(() =>
  destination.value
    ? cheapestTrip(
        destination.value,
        flights.homeAirport,
        departureWindow(addDays(flights.today, 14), 42, 4),
        7,
        flights.today,
      )
    : null,
)
const homeCity = computed(() => findAirport(flights.homeAirport)?.city ?? flights.homeAirport)

/** A sensible one-week budget to pre-fill the planner with. */
const weekBudget = computed(() => (destination.value ? destination.value.dailyBudget * 7 : 0))

/**
 * Where a day's money goes. Bars are scaled against the largest line, and only
 * that line takes the Blue highlight — the rest stay neutral data marks.
 */
const breakdown = computed(() => {
  const d = destination.value
  if (!d) return []
  const parts = [
    { key: 'stay', label: t('detail.stay'), value: d.budgetBreakdown.stay },
    { key: 'food', label: t('detail.food'), value: d.budgetBreakdown.food },
    { key: 'transport', label: t('detail.transport'), value: d.budgetBreakdown.transport },
    { key: 'activities', label: t('detail.activitiesCost'), value: d.budgetBreakdown.activities },
  ]
  const max = Math.max(...parts.map((part) => part.value)) || 1
  return parts.map((part) => ({
    ...part,
    percent: Math.round((part.value / max) * 100),
    leads: part.value === max,
  }))
})

const practical = computed(() => {
  const d = destination.value
  if (!d) return []
  return [
    { label: t('detail.language'), value: d.practical.language },
    { label: t('detail.localCurrency'), value: d.practical.currency },
    { label: t('detail.timeZone'), value: d.practical.timeZone },
    { label: t('detail.plug'), value: d.practical.plug },
    { label: t('detail.visa'), value: d.practical.visa },
    { label: t('detail.gettingAround'), value: d.practical.gettingAround },
    { label: t('detail.safety'), value: d.practical.safety },
  ]
})

const related = computed(() =>
  destination.value
    ? store.catalog
        .filter(
          (d: Destination) =>
            d.slug !== destination.value!.slug && d.region === destination.value!.region,
        )
        .slice(0, 3)
    : [],
)

const alreadyPlanned = computed(
  () =>
    !!destination.value &&
    travel.trips.some((trip) => trip.destination.includes(destination.value!.name)),
)

/** Hands the planner a pre-filled week at this destination. */
const planRoute = computed(() => ({
  path: '/trips',
  query: {
    destination: destination.value ? `${destination.value.name}, ${destination.value.country}` : '',
    budget: String(weekBudget.value),
  },
}))
</script>

<template>
  <main class="page guide">
    <template v-if="destination">
      <header class="stack-4">
        <nav class="acme-breadcrumbs" :aria-label="t('detail.breadcrumbs')">
          <RouterLink to="/destinations">{{ t('nav.guides') }}</RouterLink>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{{ destination.name }}</span>
        </nav>
        <div class="stack">
          <div class="row">
            <h1>{{ destination.name }}</h1>
            <SeasonBadge v-if="store.inSeason(destination)" class="season-flag" />
          </div>
          <p class="muted">{{ destination.country }} · {{ destination.tagline }}</p>
        </div>
      </header>

      <div class="cols">
        <article class="stack-8">
          <div class="framed">
            <DestinationMedia :label="t('media.photoOf', { name: destination.name })" />
          </div>

          <section class="stack-4 prose">
            <p class="summary">{{ destination.summary }}</p>
            <p v-for="(para, index) in destination.overview" :key="index">{{ para }}</p>
          </section>

          <section class="stack-4">
            <h2>{{ t('detail.dontMiss') }}</h2>
            <ul class="bullets">
              <li v-for="item in destination.highlights" :key="item">{{ item }}</li>
            </ul>
          </section>

          <section class="stack-4">
            <h2>{{ t('detail.neighbourhoods') }}</h2>
            <div class="areas">
              <div v-for="area in destination.neighbourhoods" :key="area.name" class="acme-card">
                <div class="acme-card__body stack area">
                  <h3>{{ area.name }}</h3>
                  <p class="tiny muted">{{ t('detail.bestFor', { what: area.bestFor }) }}</p>
                  <p class="small">{{ area.description }}</p>
                </div>
              </div>
            </div>
          </section>

          <section class="stack-4">
            <h2 id="guide-plan">{{ t('detail.itinerary') }}</h2>
            <div class="framed framed--stack">
              <table class="acme-table" aria-labelledby="guide-plan">
                <thead>
                  <tr>
                    <th scope="col">{{ t('planner.day') }}</th>
                    <th scope="col">{{ t('detail.morning') }}</th>
                    <th scope="col">{{ t('detail.afternoon') }}</th>
                    <th scope="col">{{ t('detail.evening') }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="plan in destination.sampleItinerary" :key="plan.day" class="plan">
                    <th scope="row" class="lead-col">
                      <span class="row-name">{{ t('planner.dayLabel', { n: plan.day }) }}</span>
                      <span class="row-sub">{{ plan.title }}</span>
                    </th>
                    <td :data-label="t('detail.morning')">{{ plan.morning }}</td>
                    <td :data-label="t('detail.afternoon')">{{ plan.afternoon }}</td>
                    <td :data-label="t('detail.evening')">{{ plan.evening }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section class="lists">
            <div class="stack-4">
              <h2>{{ t('detail.foodPicks') }}</h2>
              <ul class="bullets">
                <li v-for="item in destination.foodPicks" :key="item">{{ item }}</li>
              </ul>
            </div>
            <div class="stack-4">
              <h2>{{ t('detail.dayTrips') }}</h2>
              <ul class="bullets">
                <li v-for="item in destination.dayTrips" :key="item">{{ item }}</li>
              </ul>
            </div>
          </section>

          <section class="stack-4">
            <h2 id="guide-seasons">{{ t('detail.seasons') }}</h2>
            <div class="framed framed--stack">
              <table class="acme-table" aria-labelledby="guide-seasons">
                <tbody>
                  <tr v-for="item in destination.seasons" :key="item.label" class="season">
                    <th scope="row" class="lead-col">
                      <span class="row-name">{{ item.label }}</span>
                      <span class="row-sub">
                        {{ item.months.map((m) => month(m, true)).join(', ') }}
                      </span>
                    </th>
                    <td>{{ item.note }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section class="stack-4">
            <h2 id="guide-practical">{{ t('detail.practical') }}</h2>
            <div class="framed framed--stack practical">
              <table class="acme-table" aria-labelledby="guide-practical">
                <tbody>
                  <tr v-for="row in practical" :key="row.label">
                    <th scope="row" class="lead-col row-name">{{ row.label }}</th>
                    <td>{{ row.value }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section v-if="related.length" class="stack-4">
            <h2>{{ t('detail.moreIn', { region: region(destination.region) }) }}</h2>
            <div class="related">
              <RouterLink
                v-for="item in related"
                :key="item.slug"
                class="acme-card acme-card--interactive related-item"
                :to="`/destinations/${item.slug}`"
              >
                <span class="acme-card__body split">
                  <span class="row-name">{{ item.name }}</span>
                  <span class="small muted num">
                    {{ money(item.dailyBudget) }}{{ t('common.aDay') }}
                  </span>
                </span>
              </RouterLink>
            </div>
          </section>
        </article>

        <aside class="stack-4">
          <section class="acme-card panel">
            <div class="acme-card__body stack-4">
              <div class="figures">
                <h2 class="figure-label">{{ t('detail.dailyBudget') }}</h2>
                <p class="big-price">{{ money(destination.dailyBudget) }}</p>
                <p class="tiny muted">{{ t('detail.weekNote', { amount: money(weekBudget) }) }}</p>
              </div>

              <div class="rule stack-4 costs">
                <h3>{{ t('detail.breakdown') }}</h3>
                <div v-for="part in breakdown" :key="part.key" class="legend">
                  <div class="split small">
                    <span>{{ part.label }}</span>
                    <span class="num">{{ money(part.value) }}</span>
                  </div>
                  <div class="bar">
                    <span
                      class="seg"
                      :class="{ leads: part.leads }"
                      :style="{ width: `${part.percent}%` }"
                    ></span>
                  </div>
                </div>
              </div>

              <div v-if="flightDeal" class="rule stack flights">
                <h3 class="figure-label">{{ t('detail.flightsFrom', { city: homeCity }) }}</h3>
                <p class="big-price">{{ money(flightDeal.total) }}</p>
                <p class="tiny muted">
                  {{
                    t('detail.flightsNote', {
                      dates: `${date(flightDeal.search.depart, 'day')} – ${date(flightDeal.search.return!, 'day')}`,
                    })
                  }}
                </p>
                <RouterLink
                  class="acme-btn acme-btn--secondary acme-btn--sm view-flights"
                  :to="{ path: '/flights', query: toQuery(flightDeal.search) }"
                >
                  {{ t('deals.viewFlights') }}
                </RouterLink>
              </div>

              <div class="rule stack actions">
                <RouterLink class="acme-btn acme-btn--primary acme-btn--block" :to="planRoute">
                  {{ t('detail.planTrip') }}
                </RouterLink>
                <button
                  class="acme-btn acme-btn--secondary acme-btn--block"
                  type="button"
                  :aria-pressed="store.isWishlisted(destination.slug)"
                  @click="store.toggleWishlist(destination.slug)"
                >
                  {{ store.isWishlisted(destination.slug) ? t('detail.saved') : t('detail.save') }}
                </button>
              </div>
            </div>
          </section>

          <div v-if="alreadyPlanned" class="acme-alert" role="status">
            <span class="acme-alert__icon"><StatusIcon variant="info" /></span>
            <p>{{ t('detail.alreadyPlanned') }}</p>
          </div>
        </aside>
      </div>
    </template>

    <div v-else class="acme-card empty-state">
      <h1>{{ t('detail.notFoundTitle') }}</h1>
      <p class="muted">{{ t('detail.notFoundBody', { slug: String(route.params.slug) }) }}</p>
      <RouterLink class="acme-btn acme-btn--primary" to="/destinations">
        {{ t('detail.notFoundCta') }}
      </RouterLink>
    </div>
  </main>
</template>

<style scoped>
.prose {
  max-width: 65ch;
}

.summary {
  font-size: var(--acme-text-lg);
  font-weight: 500;
}

.bullets {
  display: grid;
  gap: var(--acme-space-2);
  margin: 0;
  padding-inline-start: var(--acme-space-5);
  font-size: var(--acme-text-sm);
}

.areas {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
  gap: var(--acme-space-4);
}

.lists {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
  gap: var(--acme-space-8);
}

.lead-col {
  inline-size: 24%;
}

.practical .lead-col {
  font-weight: 600;
}

.related {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
  gap: var(--acme-space-4);
}

.related-item {
  color: var(--acme-color-text);
  text-decoration: none;
}

/* Names the figure under it, so it reads as a label rather than a title. */
.page .figure-label {
  font-size: var(--acme-text-sm);
  font-weight: 400;
  letter-spacing: 0;
  color: var(--acme-color-text-muted);
}

.costs {
  gap: var(--acme-space-3);
}

.legend {
  display: grid;
  gap: var(--acme-space-1);
}

.view-flights {
  justify-self: start;
}
</style>
