<script setup lang="ts">
import { computed, useId } from 'vue'
import { useI18n } from '@/i18n'
import type { PriceInsight } from '@/types/flights'

/**
 * Where today's cheapest price sits against the typical range, and the nearest
 * day that costs less when today's is high. A meter, not a chart: a neutral
 * track split into low / typical / high, and one Blue marker for the current
 * price, labelled directly.
 */
const props = defineProps<{
  insight: PriceInsight
  /** The nearest departure worth moving to, if there is one. */
  cheaper?: { date: string; total: number; saving: number } | null
}>()

const emit = defineEmits<{
  pick: [depart: string]
}>()

const { t, money, date } = useI18n()
const titleId = `insights-${useId()}`

const scale = computed(() => {
  const { low, high, current } = props.insight
  const min = Math.min(low * 0.85, current * 0.95)
  const max = Math.max(high * 1.15, current * 1.05)
  return { min, max }
})

function position(value: number) {
  const { min, max } = scale.value
  return ((value - min) / (max - min)) * 100
}

const zones = computed(() => {
  const low = position(props.insight.low)
  const high = position(props.insight.high)
  return `${low}fr ${high - low}fr ${100 - high}fr`
})
const marker = computed(() => position(props.insight.current))

/** The label is centred on the marker but never leaves the track. */
const labelAlign = computed(() =>
  marker.value < 15 ? 'start' : marker.value > 85 ? 'end' : 'center',
)

const verdict = computed(() => {
  const { level, low, high, current } = props.insight
  if (level === 'low') return t('insights.cheaperBy', { amount: money(low - current) })
  if (level === 'high') return t('insights.dearerBy', { amount: money(current - high) })
  return t('insights.typicalNote')
})
</script>

<template>
  <section class="acme-card price-insights" :aria-labelledby="titleId">
    <div class="acme-card__body stack-4">
      <div class="stack">
        <h2 :id="titleId">{{ t(`insights.title_${insight.level}`) }}</h2>
        <p class="small muted">
          {{ t('insights.range', { low: money(insight.low), high: money(insight.high) }) }}
          {{ verdict }}
        </p>
      </div>

      <div
        class="meter"
        role="img"
        :aria-label="
          t('insights.meterLabel', {
            current: money(insight.current),
            low: money(insight.low),
            high: money(insight.high),
          })
        "
      >
        <span class="marker" :style="{ insetInlineStart: `${marker}%` }">
          <span class="marker-label num" :class="labelAlign">{{ money(insight.current) }}</span>
        </span>
        <div class="track" :style="{ gridTemplateColumns: zones }">
          <span class="zone"></span>
          <span class="zone typical"></span>
          <span class="zone"></span>
          <span class="name">{{ t('insights.low') }}</span>
          <span class="name">{{ t('insights.typical') }}</span>
          <span class="name">{{ t('insights.high') }}</span>
        </div>
      </div>

      <div v-if="cheaper" class="rule stack cheaper">
        <p class="small">
          {{
            t('insights.cheaperDay', {
              date: date(cheaper.date),
              price: money(cheaper.total),
              amount: money(cheaper.saving),
            })
          }}
        </p>
        <button
          class="acme-btn acme-btn--secondary acme-btn--sm"
          type="button"
          @click="emit('pick', cheaper.date)"
        >
          {{ t('insights.switchTo', { date: date(cheaper.date, 'day') }) }}
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.meter {
  position: relative;
  padding-block-start: 1.75rem;
}

.track {
  display: grid;
  gap: var(--acme-space-1) 2px;
}

.zone {
  block-size: 8px;
  background: var(--acme-color-border);
}

.zone.typical {
  background: var(--acme-color-data);
}

.zone:first-child {
  border-start-start-radius: var(--acme-radius-sm);
  border-end-start-radius: var(--acme-radius-sm);
}

.zone:nth-child(3) {
  border-start-end-radius: var(--acme-radius-sm);
  border-end-end-radius: var(--acme-radius-sm);
}

.name {
  min-inline-size: 0;
  overflow: hidden;
  font-size: var(--acme-text-xs);
  color: var(--acme-color-text-muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* A 2px line with a surface ring, so it stays legible over the track. */
.marker {
  position: absolute;
  inset-block-start: 1.375rem;
  z-index: 1;
  inline-size: 2px;
  block-size: 20px;
  background: var(--acme-color-data-highlight);
  box-shadow: 0 0 0 2px var(--acme-color-surface-raised);
}

.marker-label {
  position: absolute;
  inset-block-end: 100%;
  font-size: var(--acme-text-xs);
  font-weight: 600;
  white-space: nowrap;
}

.marker-label.start {
  inset-inline-start: 0;
}

.marker-label.end {
  inset-inline-end: 0;
}

.marker-label.center {
  inset-inline-start: 50%;
  translate: -50% 0;
}

/* Centred on its inline-start offset, which runs from the right in RTL. */
.marker-label.center:dir(rtl) {
  translate: 50% 0;
}

.cheaper {
  justify-items: start;
}
</style>
