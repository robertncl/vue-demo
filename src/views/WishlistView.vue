<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useDestinationsStore } from '@/stores/destinations'
import { useI18n } from '@/i18n'
import SeasonBadge from '@/components/common/SeasonBadge.vue'
import type { Destination, MonthKey } from '@/types/travel'

const store = useDestinationsStore()
const { t, money, month, region, tag } = useI18n()

const inSeasonCount = computed(
  () => store.catalog.filter((destination) => store.inSeason(destination)).length,
)

function monthsOf(months: MonthKey[]) {
  return months.map((m) => month(m, true)).join(', ')
}

/** Hands the planner a pre-filled week at this destination. */
function planRoute(destination: Destination) {
  return {
    path: '/trips',
    query: {
      destination: `${destination.name}, ${destination.country}`,
      budget: String(destination.dailyBudget * 7),
    },
  }
}
</script>

<template>
  <main class="page shortlist">
    <div class="stack">
      <h1 id="shortlist-title">{{ t('wishlist.title') }}</h1>
      <p class="lede">{{ t('wishlist.subtitle') }}</p>
    </div>

    <div v-if="store.wishlistDestinations.length" class="framed framed--stack">
      <table class="acme-table" aria-labelledby="shortlist-title">
        <thead>
          <tr>
            <th scope="col">{{ t('destinations.colDestination') }}</th>
            <th scope="col">{{ t('destinations.colVibes') }}</th>
            <th scope="col">{{ t('destinations.colMonths') }}</th>
            <th scope="col" class="acme-table__num">{{ t('destinations.colDay') }}</th>
            <th scope="col" class="acme-table__num">{{ t('destinations.colWeek') }}</th>
            <th scope="col">
              <span class="acme-visually-hidden">{{ t('common.actions') }}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="d in store.wishlistDestinations" :key="d.slug" class="saved-row">
            <th scope="row">
              <RouterLink class="row-name" :to="`/destinations/${d.slug}`">{{ d.name }}</RouterLink>
              <span class="row-sub">{{ d.country }} · {{ region(d.region) }}</span>
            </th>
            <td :data-label="t('destinations.colVibes')">{{ d.tags.map(tag).join(', ') }}</td>
            <td :data-label="t('destinations.colMonths')">
              <SeasonBadge v-if="store.inSeason(d)" />
              <span class="row-sub">{{ monthsOf(d.bestMonths) }}</span>
            </td>
            <td class="acme-table__num row-name" :data-label="t('destinations.colDay')">
              {{ money(d.dailyBudget) }}
            </td>
            <td class="acme-table__num" :data-label="t('destinations.colWeek')">
              {{ money(d.dailyBudget * 7) }}
            </td>
            <td>
              <div class="row-actions">
                <RouterLink class="acme-btn acme-btn--secondary acme-btn--sm" :to="planRoute(d)">
                  {{ t('wishlist.startTrip') }}
                  <span class="acme-visually-hidden">{{
                    t('deals.toPlace', { name: d.name })
                  }}</span>
                </RouterLink>
                <button
                  class="acme-btn acme-btn--ghost acme-btn--sm wish"
                  type="button"
                  :aria-label="t('card.removeAria', { name: d.name })"
                  @click="store.toggleWishlist(d.slug)"
                >
                  {{ t('common.remove') }}
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="acme-card empty-state">
      <h2>{{ t('wishlist.emptyTitle') }}</h2>
      <p class="muted">
        {{ t('wishlist.emptyBody', { count: store.catalog.length, inSeason: inSeasonCount }) }}
      </p>
      <RouterLink class="acme-btn acme-btn--primary" to="/destinations">
        {{ t('wishlist.cta') }}
      </RouterLink>
    </div>
  </main>
</template>
