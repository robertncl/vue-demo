<script setup lang="ts">
import { computed } from 'vue'
import { addDays } from '@/lib/dates'
import { priceCalendar } from '@/lib/flights'
import { useI18n } from '@/i18n'
import type { FlightSearch } from '@/types/flights'

/**
 * The price graph at a glance, for the rail beside the results: five weeks of
 * departures as neutral bars, the searched day in Blue and named underneath.
 * The full graph, with its axis and table, opens from the button below it.
 */
const props = defineProps<{
  search: FlightSearch
  observed: string
}>()

const emit = defineEmits<{
  open: []
}>()

const { t, money, date, dir } = useI18n()

const DAYS = 36
const HEIGHT = 96
const STEP = 8

const days = computed(() => {
  const first = addDays(props.search.depart, -18)
  const start = first < props.observed ? props.observed : first
  return priceCalendar(
    props.search,
    Array.from({ length: DAYS }, (_, i) => addDays(start, i)),
    props.observed,
  )
})

const priced = computed(() =>
  days.value
    .map((day, index) => ({ ...day, index }))
    .filter((day): day is { date: string; total: number; index: number } => day.total !== null),
)

const bars = computed(() => {
  const max = Math.max(...priced.value.map((day) => day.total))
  return priced.value.map((day) => {
    const height = Math.max(2, Math.round((day.total / max) * HEIGHT))
    return {
      ...day,
      x: day.index * STEP,
      y: HEIGHT - height,
      height,
      current: day.date === props.search.depart,
    }
  })
})

const lowest = computed(() =>
  priced.value.reduce((best, day) => (day.total < best.total ? day : best), priced.value[0]!),
)
const current = computed(() => priced.value.find((day) => day.date === props.search.depart))
const lowestNote = computed(() =>
  t('graph.lowestOn', { price: money(lowest.value.total), date: date(lowest.value.date, 'day') }),
)
const currentNote = computed(() =>
  current.value ? `${date(current.value.date, 'day')}: ${money(current.value.total)}` : '',
)
</script>

<template>
  <section v-if="priced.length" class="acme-card departure-bars">
    <div class="acme-card__body stack-4">
      <div class="stack">
        <h3>{{ t('graph.miniTitle') }}</h3>
        <p class="small muted">{{ lowestNote }}</p>
      </div>
      <!-- Time runs left to right in every language, as in the full graph. -->
      <figure dir="ltr">
        <svg
          :viewBox="`0 0 ${DAYS * STEP - 2} ${HEIGHT}`"
          role="img"
          :aria-label="`${t('graph.miniTitle')}. ${currentNote}. ${lowestNote}`"
        >
          <rect
            v-for="bar in bars"
            :key="bar.date"
            :x="bar.x"
            :y="bar.y"
            width="6"
            :height="bar.height"
            rx="1"
            :class="{ current: bar.current }"
          >
            <title>{{ date(bar.date) }}: {{ money(bar.total) }}</title>
          </rect>
        </svg>
        <figcaption class="tiny muted num" aria-hidden="true">
          <span :dir="dir">{{ date(days[0]!.date, 'day') }}</span>
          <span v-if="current" class="now" :dir="dir">{{ currentNote }}</span>
          <span :dir="dir">{{ date(days[DAYS - 1]!.date, 'day') }}</span>
        </figcaption>
      </figure>
      <button
        class="acme-btn acme-btn--secondary acme-btn--sm open"
        type="button"
        @click="emit('open')"
      >
        {{ t('graph.title') }}
      </button>
    </div>
  </section>
</template>

<style scoped>
figure {
  display: grid;
  gap: var(--acme-space-2);
  margin: 0;
}

svg {
  display: block;
  inline-size: 100%;
}

rect {
  fill: var(--acme-color-data);
}

rect:hover {
  fill: var(--acme-color-text-muted);
}

rect.current {
  fill: var(--acme-color-data-highlight);
}

figcaption {
  display: flex;
  justify-content: space-between;
  gap: var(--acme-space-2);
}

.now {
  font-weight: 600;
  color: var(--acme-color-text);
}

.open {
  justify-self: start;
}
</style>
