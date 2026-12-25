<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import SeasonBadge from '@/components/common/SeasonBadge.vue'
import { useDestinationsStore } from '@/stores/destinations'
import { toQuery } from '@/lib/flightSearch'
import { useI18n } from '@/i18n'
import type { Deal } from '@/lib/deals'

/** A catalog destination with its cheapest round trip from the chosen airport. */
const props = defineProps<{
  deal: Deal
}>()

const store = useDestinationsStore()
const { t, plural, money, date, duration, region } = useI18n()

const stops = computed(() =>
  props.deal.outbound.stops === 0
    ? t('flights.nonstop')
    : plural('flights.stops', props.deal.outbound.stops),
)
const flightsRoute = computed(() => ({ path: '/flights', query: toQuery(props.deal.search) }))
</script>

<template>
  <article class="acme-card deal-card">
    <div class="acme-card__body stack-4">
      <div class="split">
        <div>
          <h3>{{ deal.destination.name }}</h3>
          <p class="small muted">
            {{ deal.destination.country }} · {{ region(deal.destination.region) }}
          </p>
        </div>
        <SeasonBadge v-if="store.inSeason(deal.destination)" />
      </div>

      <div>
        <p class="fare">
          <span class="big-price amount">{{ money(deal.total) }}</span>
          <span class="tiny muted">{{ t('flights.roundTrip') }}</span>
        </p>
        <p class="small muted num">
          {{ date(deal.search.depart, 'day') }} – {{ date(deal.search.return!, 'day') }}
        </p>
        <p class="small muted">{{ stops }} · {{ duration(deal.outbound.durationMin) }}</p>
      </div>
    </div>

    <div class="acme-card__footer actions">
      <RouterLink class="acme-btn acme-btn--secondary acme-btn--sm" :to="flightsRoute">
        {{ t('deals.viewFlights') }}
        <span class="acme-visually-hidden">{{
          t('deals.toPlace', { name: deal.destination.name })
        }}</span>
      </RouterLink>
      <RouterLink class="small" :to="`/destinations/${deal.destination.slug}`">
        {{ t('deals.guide') }}
        <span class="acme-visually-hidden">{{
          t('deals.toPlace', { name: deal.destination.name })
        }}</span>
      </RouterLink>
    </div>
  </article>
</template>

<style scoped>
.fare {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--acme-space-1);
}

.actions {
  justify-content: space-between;
}
</style>
