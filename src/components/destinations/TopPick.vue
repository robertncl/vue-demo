<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useDestinationsStore } from '@/stores/destinations'
import { useTravelStore } from '@/stores/travel'
import { useI18n } from '@/i18n'
import DestinationMedia from './DestinationMedia.vue'
import AppIcon from '@/components/common/AppIcon.vue'
import SeasonBadge from '@/components/common/SeasonBadge.vue'

const store = useDestinationsStore()
const travel = useTravelStore()
const { t, plural, money, month, region, date } = useI18n()

const pick = computed(() => store.topPick)
const monthName = computed(() => month(store.currentMonth))
const weekBudget = computed(() => (pick.value ? pick.value.dailyBudget * 7 : 0))

/** Hands the planner a pre-filled week at this destination. */
const planRoute = computed(() => ({
  path: '/trips',
  query: {
    destination: pick.value ? `${pick.value.name}, ${pick.value.country}` : '',
    budget: String(weekBudget.value),
  },
}))
</script>

<template>
  <section v-if="pick" class="stack-4 top-pick">
    <h2>{{ t('topPick.eyebrow', { month: monthName }) }}</h2>

    <div class="layout">
      <article class="acme-card">
        <DestinationMedia :label="t('media.photoOf', { name: pick.name })" ratio="21 / 9" />

        <div class="acme-card__body stack-4 detail">
          <div class="split">
            <div>
              <h3 class="name">{{ pick.name }}</h3>
              <p class="small muted">{{ pick.country }} · {{ region(pick.region) }}</p>
            </div>
            <SeasonBadge v-if="store.inSeason(pick)" class="season-flag" />
          </div>

          <p class="why">{{ store.noteForMonth(pick) }}</p>

          <dl class="facts figures">
            <div>
              <dt>{{ t('topPick.aDay') }}</dt>
              <dd>{{ money(pick.dailyBudget) }}</dd>
            </div>
            <div>
              <dt>{{ t('topPick.aWeek') }}</dt>
              <dd>{{ money(weekBudget) }}</dd>
            </div>
          </dl>
        </div>

        <div class="acme-card__footer actions">
          <RouterLink class="acme-btn acme-btn--secondary" :to="`/destinations/${pick.slug}`">
            {{ t('topPick.readGuideNamed', { name: pick.name }) }}
          </RouterLink>
          <RouterLink class="acme-btn acme-btn--ghost" :to="planRoute">
            {{ t('topPick.startTrip') }}
          </RouterLink>
        </div>
      </article>

      <div class="stack-8">
        <div v-if="store.topPickRunnersUp.length" class="stack-4">
          <h3>{{ t('topPick.runnersUp', { month: monthName }) }}</h3>
          <ul class="acme-list acme-list--inset">
            <li v-for="item in store.topPickRunnersUp" :key="item.slug" class="runner">
              <RouterLink class="acme-list__row" :to="`/destinations/${item.slug}`">
                <span class="acme-list__body">
                  <span class="acme-list__title">{{ item.name }}</span>
                  <span class="acme-list__meta">{{ store.noteForMonth(item) }}</span>
                </span>
                <span class="acme-list__value">
                  {{ money(item.dailyBudget)
                  }}<span class="tiny muted">{{ t('common.aDay') }}</span>
                </span>
                <AppIcon class="acme-list__chevron" name="next" />
              </RouterLink>
            </li>
          </ul>
        </div>

        <div v-if="travel.nextTrip" class="stack-4 next-trip">
          <h3>{{ t('home.nextDeparture') }}</h3>
          <div class="acme-card">
            <div class="acme-card__body stack">
              <h4>{{ travel.nextTrip.destination }}</h4>
              <p class="small muted num">
                {{ date(travel.nextTrip.startDate, 'day') }} –
                {{ date(travel.nextTrip.endDate, 'day') }} ·
                {{ plural('common.dayCount', travel.durationOf(travel.nextTrip)) }} ·
                {{ money(travel.nextTrip.budget) }}
              </p>
              <RouterLink
                class="acme-btn acme-btn--secondary acme-btn--sm open-planner"
                to="/trips"
              >
                {{ t('home.openPlanner') }}
              </RouterLink>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--acme-space-8);
  align-items: start;
}

.page .name {
  font-size: var(--acme-text-xl);
}

.why {
  max-width: 60ch;
}

.actions {
  flex-wrap: wrap;
}

.runner .acme-list__value {
  font-size: var(--acme-text-sm);
  font-weight: 600;
  white-space: nowrap;
}

.runner .acme-list__value .muted {
  font-weight: 400;
}

.next-trip h4 {
  margin: 0;
  font-size: var(--acme-text-md);
}

.open-planner {
  justify-self: start;
  margin-block-start: var(--acme-space-2);
}

@media (min-width: 1024px) {
  .layout {
    grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr);
  }
}
</style>
