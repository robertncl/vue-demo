<script setup lang="ts">
import { RouterLink } from 'vue-router'
import AppIcon from '@/components/common/AppIcon.vue'
import { toQuery } from '@/lib/flightSearch'
import { useI18n } from '@/i18n'
import type { Deal } from '@/lib/deals'

/** Deals on a phone: ACME's list, one row per destination and the whole row a link. */
defineProps<{
  deals: Deal[]
}>()

const { t, plural, money, date } = useI18n()

function meta({ search, outbound }: Deal) {
  const stops =
    outbound.stops === 0 ? t('flights.nonstop') : plural('flights.stops', outbound.stops)
  return `${date(search.depart, 'day')} – ${date(search.return!, 'day')} · ${stops}`
}
</script>

<template>
  <ul class="acme-list bleed deal-list">
    <li v-for="deal in deals" :key="deal.destination.slug" class="deal-row">
      <RouterLink class="acme-list__row" :to="{ path: '/flights', query: toQuery(deal.search) }">
        <span class="acme-list__body">
          <span class="acme-list__title">{{ deal.destination.name }}</span>
          <span class="acme-list__meta num">{{ meta(deal) }}</span>
        </span>
        <span class="acme-list__value">{{ money(deal.total) }}</span>
        <AppIcon class="acme-list__chevron" name="next" />
      </RouterLink>
    </li>
  </ul>
</template>

<style scoped>
.deal-list {
  border-block-start: 1px solid var(--acme-color-border);
}
</style>
