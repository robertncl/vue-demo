<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { addDays } from '@/lib/dates'
import { priceCalendar } from '@/lib/flights'
import StatusIcon from '@/components/common/StatusIcon.vue'
import { useI18n } from '@/i18n'
import type { FlightSearch } from '@/types/flights'

/** The cheapest total for each departure three days either side of the one searched. */
const props = defineProps<{
  search: FlightSearch
  observed: string
}>()

const emit = defineEmits<{
  pick: [depart: string]
}>()

const { t, money, date } = useI18n()

const days = computed(() => {
  const dates = Array.from({ length: 7 }, (_, i) => addDays(props.search.depart, i - 3)).filter(
    (day) => day >= props.observed,
  )
  return priceCalendar(props.search, dates, props.observed)
})

const lowest = computed(() => {
  const totals = days.value
    .map((day) => day.total)
    .filter((total): total is number => total !== null)
  return totals.length ? Math.min(...totals) : null
})

/** On a phone the week is wider than the screen; keep the searched day in the middle of it. */
const strip = ref<HTMLElement | null>(null)

function centreCurrent() {
  const day = strip.value?.querySelector('[aria-current="date"]')
  if (!strip.value || !day) return
  const box = strip.value.getBoundingClientRect()
  const { left, width } = day.getBoundingClientRect()
  strip.value.scrollLeft += left + width / 2 - (box.left + box.width / 2)
}

onMounted(centreCurrent)
watch(() => props.search.depart, centreCurrent, { flush: 'post' })
</script>

<template>
  <ol ref="strip" class="date-strip" :aria-label="t('dates.stripLabel')">
    <li v-for="day in days" :key="day.date">
      <button
        class="day"
        :class="{ current: day.date === search.depart }"
        type="button"
        :aria-current="day.date === search.depart ? 'date' : undefined"
        :disabled="day.total === null"
        @click="emit('pick', day.date)"
      >
        <span class="when">{{ date(day.date) }}</span>
        <span class="amount num">
          {{ day.total === null ? t('dates.noFlights') : money(day.total) }}
        </span>
        <span
          v-if="day.total !== null && day.total === lowest"
          class="acme-badge acme-badge--success"
        >
          <StatusIcon variant="success" :size="12" />
          {{ t('dates.lowest') }}
        </span>
      </button>
    </li>
  </ol>
</template>

<style scoped>
.date-strip {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(6.75rem, 1fr);
  margin: 0;
  padding: 0;
  overflow-x: auto;
  list-style: none;
  border: 1px solid var(--acme-color-border);
  border-radius: var(--acme-radius-lg);
  background: var(--acme-color-surface-raised);
}

.date-strip li + li {
  border-inline-start: 1px solid var(--acme-color-border);
}

.day {
  display: grid;
  align-content: start;
  justify-items: start;
  gap: var(--acme-space-1);
  inline-size: 100%;
  block-size: 100%;
  min-block-size: 5.5rem;
  padding: var(--acme-space-3);
  border: 0;
  background: none;
  font: 400 var(--acme-text-xs) / var(--acme-leading-normal) var(--acme-font-sans);
  color: var(--acme-color-text-muted);
  text-align: start;
  cursor: pointer;
}

.day:hover:not(:disabled) {
  background: var(--acme-color-surface);
}

.day:disabled {
  cursor: default;
  color: var(--acme-color-text-subtle);
}

.day:focus-visible {
  outline-offset: -2px;
}

/* The searched date is a selection: the Blue underline and wash. */
.day.current,
.day.current:hover {
  background: var(--acme-color-selected-soft);
  box-shadow: inset 0 -2px 0 var(--acme-color-selected);
}

/* Forced colours drop the shadow and the wash. */
@media (forced-colors: active) {
  .day.current {
    border-block-end: 2px solid Highlight;
  }
}

.amount {
  font-size: var(--acme-text-sm);
  font-weight: 600;
}

.day:not(:disabled) .amount {
  color: var(--acme-color-text);
}
</style>
