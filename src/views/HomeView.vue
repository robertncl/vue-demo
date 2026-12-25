<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import FlightSearchForm from '@/components/flights/FlightSearchForm.vue'
import DealCard from '@/components/flights/DealCard.vue'
import DealList from '@/components/flights/DealList.vue'
import TopPick from '@/components/destinations/TopPick.vue'
import { findAirport } from '@/data/airports'
import { useFlightsStore } from '@/stores/flights'
import { useI18n } from '@/i18n'
import { useCompact } from '@/lib/compact'
import { addDays } from '@/lib/dates'
import { dealsFrom, departureWindow } from '@/lib/deals'
import { toQuery } from '@/lib/flightSearch'
import type { FlightSearch } from '@/types/flights'

const router = useRouter()
const flights = useFlightsStore()
const { t } = useI18n()
const compact = useCompact()

const initial = computed(() => flights.lastSearch ?? { from: flights.homeAirport })

function go(search: FlightSearch) {
  router.push({ path: '/flights', query: toQuery(search) })
}

/** A week away, leaving some time in the next two to eight weeks. */
const deals = computed(() =>
  dealsFrom(
    flights.homeAirport,
    departureWindow(addDays(flights.today, 14), 42, 4),
    7,
    flights.today,
  ).slice(0, 6),
)

const homeCity = computed(() => findAirport(flights.homeAirport)?.city ?? flights.homeAirport)

const tools = ['grid', 'graph', 'track'] as const
</script>

<template>
  <main class="page home">
    <section class="stack-4">
      <div class="stack">
        <h1>{{ t('home.title') }}</h1>
        <p class="lede">{{ t('home.lede') }}</p>
      </div>
      <FlightSearchForm :initial="initial" @search="go" />
    </section>

    <section class="stack-4">
      <div class="stack">
        <div class="split">
          <h2>{{ t('home.dealsTitle', { city: homeCity }) }}</h2>
          <RouterLink class="small" to="/explore">{{ t('home.exploreAll') }}</RouterLink>
        </div>
        <p class="small muted">{{ t('home.dealsNote') }}</p>
      </div>
      <DealList v-if="compact" :deals="deals" />
      <div v-else class="card-grid card-grid--wide">
        <DealCard v-for="deal in deals" :key="deal.destination.slug" :deal="deal" />
      </div>
    </section>

    <TopPick />

    <section class="stack-4">
      <h2>{{ t('home.toolsTitle') }}</h2>
      <ul class="card-grid card-grid--wide tools">
        <li v-for="tool in tools" :key="tool" class="rule stack">
          <h3>{{ t(`home.tool_${tool}Title`) }}</h3>
          <p class="small muted">{{ t(`home.tool_${tool}Body`) }}</p>
        </li>
      </ul>
    </section>
  </main>
</template>

<style scoped>
.tools {
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
