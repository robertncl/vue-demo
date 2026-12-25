<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import StatusIcon, { type Status } from '@/components/common/StatusIcon.vue'
import PriceHistoryChart from '@/components/flights/PriceHistoryChart.vue'
import { findAirport } from '@/data/airports'
import { useFlightsStore } from '@/stores/flights'
import { useI18n } from '@/i18n'
import { cheapestTotal, priceHistory } from '@/lib/flights'
import { toQuery, travellerCount } from '@/lib/flightSearch'

const flights = useFlightsStore()
const { t, plural, money, date } = useI18n()

const city = (code: string) => findAirport(code)?.city ?? code

/** How today's fare compares with the day tracking began: cheaper is the good news. */
function changeBadge(change: number): { variant: Status | null; label: string } {
  if (change < 0)
    return { variant: 'success', label: t('tracked.down', { amount: money(-change) }) }
  if (change > 0) return { variant: 'warning', label: t('tracked.up', { amount: money(change) }) }
  return { variant: null, label: t('tracked.same') }
}

const cards = computed(() =>
  flights.trackedByDeparture.map((entry) => {
    const { search } = entry
    const departed = search.depart < flights.today
    const current = departed ? null : cheapestTotal(search, flights.today)
    const history = departed ? [] : priceHistory(search, flights.today)
    const totals = history
      .map((point) => point.total)
      .filter((total): total is number => total !== null)
    return {
      entry,
      departed,
      current,
      change: changeBadge(current === null ? 0 : current - entry.priceAtTrack),
      lowest: totals.length ? Math.min(...totals) : null,
      history,
      route: { path: '/flights', query: toQuery(search) },
      title: t('flights.title', { from: city(search.from), to: city(search.to) }),
      dates:
        search.trip === 'round' && search.return
          ? `${date(search.depart, 'day')} – ${date(search.return, 'day')}`
          : date(search.depart, 'day'),
      trip: t(`search.trip_${search.trip}`),
      party: `${plural('search.travellers', travellerCount(search))} · ${t(`search.cabin_${search.cabin}`)}`,
    }
  }),
)
</script>

<template>
  <main class="page tracked">
    <div class="stack">
      <h1>{{ t('tracked.title') }}</h1>
      <p class="lede">{{ t('tracked.subtitle') }}</p>
    </div>

    <ul v-if="cards.length" class="list">
      <li v-for="card in cards" :key="card.entry.id" class="acme-card tracked-card">
        <div class="acme-card__body body">
          <div class="stack-4">
            <div class="stack">
              <h2>{{ card.title }}</h2>
              <p class="small muted num">{{ card.dates }}</p>
              <p class="small muted">{{ card.trip }} · {{ card.party }}</p>
            </div>

            <div v-if="!card.departed && card.current !== null" class="stack">
              <p class="small muted">{{ t('tracked.now') }}</p>
              <div class="row">
                <span class="big-price hero">{{ money(card.current) }}</span>
                <span
                  class="acme-badge"
                  :class="card.change.variant && `acme-badge--${card.change.variant}`"
                >
                  <StatusIcon
                    v-if="card.change.variant"
                    :variant="card.change.variant"
                    :size="12"
                  />
                  {{ card.change.label }}
                </span>
              </div>
              <p class="small muted num">
                {{ t('tracked.since', { date: date(card.entry.trackedOn, 'day') })
                }}<template v-if="card.lowest !== null">
                  · {{ t('tracked.lowest') }} {{ money(card.lowest) }}</template
                >
              </p>
            </div>
            <p v-else class="acme-badge gone">
              {{ card.departed ? t('tracked.departed') : t('tracked.soldOut') }}
            </p>
          </div>

          <PriceHistoryChart
            v-if="card.history.length"
            :points="card.history"
            :label="t('tracked.historyLabel', { route: card.title })"
          />
        </div>

        <div class="acme-card__footer">
          <RouterLink
            v-if="!card.departed"
            class="acme-btn acme-btn--secondary acme-btn--sm"
            :to="card.route"
          >
            {{ t('deals.viewFlights') }}
            <span class="acme-visually-hidden">{{ card.title }}</span>
          </RouterLink>
          <button
            class="acme-btn acme-btn--ghost acme-btn--sm"
            type="button"
            :aria-label="t('tracked.stopNamed', { route: card.title })"
            @click="flights.untrack(card.entry.id)"
          >
            {{ t('tracked.stop') }}
          </button>
        </div>
      </li>
    </ul>

    <div v-else class="acme-card empty-state">
      <h2>{{ t('tracked.emptyTitle') }}</h2>
      <p class="muted">{{ t('tracked.emptyBody') }}</p>
      <RouterLink class="acme-btn acme-btn--primary" to="/">{{ t('tracked.emptyCta') }}</RouterLink>
    </div>
  </main>
</template>

<style scoped>
.list {
  display: grid;
  gap: var(--acme-space-6);
  margin: 0;
  padding: 0;
  list-style: none;
}

.body {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--acme-space-6);
}

.gone {
  justify-self: start;
}

@media (min-width: 1024px) {
  .body {
    grid-template-columns: 300px minmax(0, 1fr);
    gap: var(--acme-space-8);
  }
}
</style>
