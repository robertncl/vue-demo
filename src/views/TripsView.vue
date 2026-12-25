<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useDestinationsStore } from '@/stores/destinations'
import { useTravelStore } from '@/stores/travel'
import { useI18n } from '@/i18n'
import TripForm from '@/components/travel/TripForm.vue'
import TripList from '@/components/travel/TripList.vue'
import ItineraryPlanner from '@/components/travel/ItineraryPlanner.vue'
import ModalDialog from '@/components/flights/ModalDialog.vue'
import StatusIcon from '@/components/common/StatusIcon.vue'
import type { Trip, TripDraft } from '@/types/travel'

const route = useRoute()
const travel = useTravelStore()
const destinations = useDestinationsStore()
const { t, plural, money } = useI18n()

/** Destination pages link here with the trip details pre-filled. Budget is in USD. */
const prefill = computed<Partial<TripDraft> | null>(() => {
  const destination = route.query.destination
  if (typeof destination !== 'string') return null
  const budget = Number(route.query.budget)
  return { destination, budget: Number.isFinite(budget) && budget > 0 ? budget : undefined }
})

/**
 * Warns about every unfinished trip whose activities cost more than its
 * budget. One trip gets the figures and a way to open it; several get a list.
 */
const overBudget = computed(() => {
  const trips = travel.overBudgetTrips
  const only = trips.length === 1 ? trips[0]! : null
  if (!trips.length) return null
  if (!only) {
    return {
      trip: null,
      title: plural('trips.overManyTitle', trips.length),
      body: t('trips.overManyBody', { names: trips.map((trip) => trip.destination).join(', ') }),
    }
  }
  const spent = travel.spentOn(only)
  return {
    trip: only,
    title: t('trips.overOneTitle', { name: only.destination }),
    body: t('trips.overOneBody', {
      spent: money(spent),
      over: money(spent - only.budget),
      budget: money(only.budget),
    }),
  }
})

/** The guide for the open trip, when its destination is one the catalog covers. */
const guide = computed(() => {
  const place = travel.selectedTrip?.destination.split(',')[0]!.trim().toLowerCase()
  return destinations.catalog.find((d) => d.name.toLowerCase() === place) ?? null
})

/** Deleting is permanent, so it asks first (ACME: destructive actions confirm). */
const confirmDialog = ref<InstanceType<typeof ModalDialog> | null>(null)
const pending = ref<Trip | null>(null)

function askToDelete(trip: Trip) {
  pending.value = trip
  confirmDialog.value?.open()
}

function confirmDelete(close: () => void) {
  if (pending.value) travel.removeTrip(pending.value.id)
  close()
}
</script>

<template>
  <main class="page trips">
    <div class="stack">
      <h1>{{ t('trips.title') }}</h1>
      <p class="lede">{{ t('trips.subtitle') }}</p>
    </div>

    <div v-if="overBudget" class="acme-alert acme-alert--warning over-alert" role="status">
      <span class="acme-alert__icon"><StatusIcon variant="warning" /></span>
      <div class="over-text">
        <p class="acme-alert__title">{{ overBudget.title }}</p>
        <p>{{ overBudget.body }}</p>
      </div>
      <button
        v-if="overBudget.trip && overBudget.trip.id !== travel.selectedTripId"
        class="acme-btn acme-btn--secondary acme-btn--sm over-open"
        type="button"
        @click="travel.selectTrip(overBudget.trip.id)"
      >
        {{ t('trips.openTrip', { name: overBudget.trip.destination }) }}
      </button>
    </div>

    <div class="layout">
      <TripList
        class="list"
        :trips="travel.trips"
        :selected-trip-id="travel.selectedTripId"
        @select="travel.selectTrip"
      />

      <ItineraryPlanner
        v-if="travel.selectedTrip"
        class="planner"
        :trip="travel.selectedTrip"
        :spent-amount="travel.spentAmount"
        :remaining-budget="travel.remainingBudget"
        :duration-days="travel.tripDurationDays"
        :budget-used-percent="travel.budgetUsedPercent"
        @add-activity="travel.addActivity"
        @remove-activity="travel.removeActivity"
      >
        <template #actions>
          <RouterLink
            v-if="guide"
            class="acme-btn acme-btn--secondary acme-btn--sm"
            :to="`/destinations/${guide.slug}`"
          >
            {{ t('card.readGuide') }}
          </RouterLink>
          <button
            class="acme-btn acme-btn--ghost acme-btn--sm delete-trip"
            type="button"
            :aria-label="t('trips.removeTrip', { name: travel.selectedTrip.destination })"
            @click="askToDelete(travel.selectedTrip)"
          >
            {{ t('common.delete') }}
          </button>
        </template>
      </ItineraryPlanner>

      <div v-else class="acme-card empty-state planner">
        <h2>{{ t('trips.nothingSelected') }}</h2>
        <p class="muted">{{ t('trips.selectPrompt') }}</p>
        <RouterLink class="acme-btn acme-btn--secondary" to="/destinations">
          {{ t('trips.findDestination') }}
        </RouterLink>
      </div>

      <TripForm
        class="form"
        :prefill="prefill"
        :quiet="Boolean(travel.selectedTrip)"
        @create="travel.addTrip"
      />
    </div>

    <ModalDialog
      ref="confirmDialog"
      size="sm"
      :title="t('trips.removeTrip', { name: pending?.destination ?? '' })"
      @close="pending = null"
    >
      <p>{{ t('trips.deleteWarning') }}</p>
      <template #footer="{ close }">
        <button class="acme-btn acme-btn--secondary" type="button" @click="close">
          {{ t('common.cancel') }}
        </button>
        <button class="acme-btn acme-btn--danger" type="button" @click="confirmDelete(close)">
          {{ t('trips.removeTrip', { name: pending?.destination ?? '' }) }}
        </button>
      </template>
    </ModalDialog>
  </main>
</template>

<style scoped>
.over-text {
  flex: 1;
  min-width: 0;
}

.over-open {
  flex: none;
  align-self: center;
}

.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--acme-space-8);
  align-items: start;
}

/* The list and the form share a rail; the open trip fills the rest. */
@media (min-width: 1024px) {
  .layout {
    grid-template: auto 1fr / 320px minmax(0, 1fr);
  }

  .planner {
    grid-area: 1 / 2 / span 2;
  }

  .form {
    grid-area: 2 / 1;
  }
}
</style>
