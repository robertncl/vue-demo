<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '@/i18n'
import StatusIcon from '@/components/common/StatusIcon.vue'
import { useTravelStore } from '@/stores/travel'
import type { Trip, TripStatus } from '@/types/travel'

const props = defineProps<{
  trips: Trip[]
  selectedTripId: string | null
}>()

const emit = defineEmits<{
  select: [id: string]
}>()

const { t, money, date } = useI18n()
const travel = useTravelStore()

/** Badge variant per status: the word carries the meaning, the hue speeds scanning. */
const BADGE: Record<TripStatus, 'success' | 'warning' | 'info' | null> = {
  over: 'warning',
  underway: 'info',
  onBudget: 'success',
  planning: null,
  finished: null,
}

const statuses = computed(
  () => new Map(props.trips.map((trip) => [trip.id, travel.statusOf(trip)] as const)),
)

function badge(trip: Trip) {
  const status = statuses.value.get(trip.id) ?? travel.statusOf(trip)
  return { variant: BADGE[status], label: t(`trips.status_${status}`) }
}

function spend(trip: Trip) {
  return trip.activities.reduce((sum, activity) => sum + activity.cost, 0)
}
</script>

<template>
  <section class="stack-4">
    <h2>{{ t('trips.yourTrips') }}</h2>

    <p v-if="trips.length === 0" class="small muted">{{ t('trips.noTrips') }}</p>

    <ul v-else class="acme-list acme-list--inset">
      <li
        v-for="trip in trips"
        :key="trip.id"
        class="trip-card"
        :class="{ active: trip.id === selectedTripId }"
      >
        <button
          class="acme-list__row"
          type="button"
          :aria-current="trip.id === selectedTripId ? 'true' : undefined"
          @click="emit('select', trip.id)"
        >
          <span class="acme-list__body">
            <span class="acme-list__title">{{ trip.destination }}</span>
            <span class="acme-list__meta num">
              {{ date(trip.startDate, 'day') }} – {{ date(trip.endDate, 'day') }}
            </span>
            <span class="acme-list__meta num">
              {{
                t('trips.tripMeta', {
                  count: trip.activities.length,
                  spent: money(spend(trip)),
                  budget: money(trip.budget),
                })
              }}
            </span>
            <span
              class="acme-badge status"
              :class="badge(trip).variant && `acme-badge--${badge(trip).variant}`"
            >
              <StatusIcon v-if="badge(trip).variant" :variant="badge(trip).variant!" :size="12" />
              {{ badge(trip).label }}
            </span>
          </span>
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.status {
  justify-self: start;
  margin-block-start: var(--acme-space-1);
}

/* The open trip is a selection: the Blue edge and wash. */
.active .acme-list__row,
.active .acme-list__row:hover {
  background: var(--acme-color-selected-soft);
  box-shadow: inset 2px 0 0 var(--acme-color-selected);
}

.active .acme-list__row:dir(rtl) {
  box-shadow: inset -2px 0 0 var(--acme-color-selected);
}

/* Forced colours drop the shadow and the wash. */
@media (forced-colors: active) {
  .active .acme-list__row {
    border-inline-start: 3px solid Highlight;
  }
}
</style>
