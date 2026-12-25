<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useDestinationsStore } from '@/stores/destinations'
import { useI18n } from '@/i18n'
import DestinationCard from '@/components/destinations/DestinationCard.vue'
import SeasonBadge from '@/components/common/SeasonBadge.vue'
import TabSet from '@/components/common/TabSet.vue'
import type { MonthKey } from '@/types/travel'

const store = useDestinationsStore()
const { t, money, month, region, tag } = useI18n()

/** Cards or the side-by-side compare table. View state only — nothing persists. */
const layout = ref<'cards' | 'table'>('cards')
const layouts = computed(() => [
  { id: 'cards' as const, label: t('destinations.cards') },
  { id: 'table' as const, label: t('destinations.compare') },
])

function monthsOf(months: MonthKey[]) {
  return months.map((m) => month(m, true)).join(', ')
}
</script>

<template>
  <main class="page catalog">
    <section class="stack-4">
      <div class="split split--center">
        <div class="stack">
          <h1>{{ t('destinations.title') }}</h1>
          <p class="lede" aria-live="polite">
            {{
              t('destinations.resultCount', {
                count: store.filtered.length,
                total: store.catalog.length,
              })
            }}. {{ t('destinations.sortNote') }}
          </p>
        </div>
        <RouterLink class="acme-btn acme-btn--secondary" to="/wishlist">
          {{ t('nav.wishlist') }}
        </RouterLink>
      </div>

      <form class="filters" :aria-label="t('destinations.filtersLabel')" @submit.prevent>
        <div class="acme-field">
          <label class="acme-label" for="f-query">{{ t('destinations.search') }}</label>
          <input
            id="f-query"
            v-model="store.query"
            class="acme-input"
            type="search"
            :placeholder="t('destinations.searchPlaceholder')"
          />
        </div>

        <div class="acme-field">
          <label class="acme-label" for="f-region">{{ t('destinations.region') }}</label>
          <select id="f-region" v-model="store.region" class="acme-input">
            <option value="all">{{ t('destinations.allRegions') }}</option>
            <option v-for="item in store.regions" :key="item" :value="item">
              {{ region(item) }}
            </option>
          </select>
        </div>

        <div class="acme-field">
          <label class="acme-label" for="f-tag">{{ t('destinations.vibe') }}</label>
          <select id="f-tag" v-model="store.tag" class="acme-input">
            <option value="all">{{ t('destinations.anyVibe') }}</option>
            <option v-for="item in store.allTags" :key="item" :value="item">{{ tag(item) }}</option>
          </select>
        </div>

        <div class="acme-field">
          <label class="acme-label" for="f-budget">
            {{ t('destinations.maxBudget', { amount: money(store.maxDailyBudget) }) }}
          </label>
          <input
            id="f-budget"
            v-model.number="store.maxDailyBudget"
            class="range"
            type="range"
            min="50"
            max="250"
            step="5"
          />
        </div>

        <label class="acme-switch season-switch">
          <input v-model="store.inSeasonOnly" type="checkbox" />
          {{ t('destinations.inSeasonOnly') }}
        </label>
      </form>
    </section>

    <section class="stack-4">
      <div class="split split--center">
        <TabSet
          v-model="layout"
          class="layouts"
          :label="t('destinations.layoutLabel')"
          :tabs="layouts"
          controls="catalog-panel"
        />
        <button
          v-if="store.hasActiveFilters && store.filtered.length"
          class="acme-btn acme-btn--ghost acme-btn--sm"
          type="button"
          @click="store.resetFilters()"
        >
          {{ t('common.reset') }}
        </button>
      </div>

      <div
        id="catalog-panel"
        role="tabpanel"
        :aria-label="t(layout === 'cards' ? 'destinations.cards' : 'destinations.compare')"
      >
        <div v-if="store.filtered.length && layout === 'cards'" class="card-grid">
          <DestinationCard
            v-for="destination in store.filtered"
            :key="destination.slug"
            :destination="destination"
            :wishlisted="store.isWishlisted(destination.slug)"
            :in-season="store.inSeason(destination)"
            @toggle-wishlist="store.toggleWishlist"
          />
        </div>

        <div v-else-if="store.filtered.length" class="framed framed--stack">
          <table class="acme-table compare" :aria-label="t('destinations.title')">
            <thead>
              <tr>
                <th scope="col">{{ t('destinations.colDestination') }}</th>
                <th scope="col">{{ t('destinations.region') }}</th>
                <th scope="col">{{ t('destinations.colVibes') }}</th>
                <th scope="col">{{ t('destinations.colMonths') }}</th>
                <th scope="col" class="acme-table__num" aria-sort="ascending">
                  {{ t('destinations.colDay') }}
                </th>
                <th scope="col" class="acme-table__num">{{ t('destinations.colWeek') }}</th>
                <th scope="col">
                  <span class="acme-visually-hidden">{{ t('destinations.colSaved') }}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="d in store.filtered" :key="d.slug">
                <th scope="row" class="place">
                  <RouterLink class="row-name" :to="`/destinations/${d.slug}`">
                    {{ d.name }}
                  </RouterLink>
                  <span class="row-sub">{{ d.country }} · {{ d.tagline }}</span>
                </th>
                <td :data-label="t('destinations.region')">{{ region(d.region) }}</td>
                <td :data-label="t('destinations.colVibes')">{{ d.tags.map(tag).join(', ') }}</td>
                <td :data-label="t('destinations.colMonths')">
                  <SeasonBadge v-if="store.inSeason(d)" />
                  <span class="row-sub">{{ monthsOf(d.bestMonths) }}</span>
                </td>
                <td class="acme-table__num row-name price" :data-label="t('destinations.colDay')">
                  {{ money(d.dailyBudget) }}
                </td>
                <td class="acme-table__num" :data-label="t('destinations.colWeek')">
                  {{ money(d.dailyBudget * 7) }}
                </td>
                <td>
                  <div class="row-actions">
                    <button
                      class="acme-btn acme-btn--ghost acme-btn--sm wish"
                      type="button"
                      :aria-pressed="store.isWishlisted(d.slug)"
                      :aria-label="
                        store.isWishlisted(d.slug)
                          ? t('card.removeAria', { name: d.name })
                          : t('card.saveAria', { name: d.name })
                      "
                      @click="store.toggleWishlist(d.slug)"
                    >
                      {{ store.isWishlisted(d.slug) ? t('card.saved') : t('card.save') }}
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-else class="acme-card empty-state">
          <h2>{{ t('destinations.emptyTitle') }}</h2>
          <p class="muted">
            {{ t('destinations.emptyBody', { count: store.catalog.length }) }}
          </p>
          <button class="acme-btn acme-btn--primary" type="button" @click="store.resetFilters()">
            {{ t('destinations.resetFilters') }}
          </button>
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
.filters {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
  align-items: end;
  gap: var(--acme-space-4);
}

.range,
.season-switch {
  min-block-size: var(--acme-control-md);
}

.layouts {
  flex: 1;
}

.place {
  inline-size: 32%;
}
</style>
