<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { useI18n } from '@/i18n'
import StatusIcon from '@/components/common/StatusIcon.vue'
import { addDays } from '@/lib/dates'
import type { ActivityDraft, Trip } from '@/types/travel'

const props = defineProps<{
  trip: Trip
  spentAmount: number
  remainingBudget: number
  durationDays: number
  budgetUsedPercent: number
}>()

const emit = defineEmits<{
  addActivity: [payload: ActivityDraft]
  removeActivity: [id: string]
}>()

const settings = useSettingsStore()
const { t, plural, money, date, time } = useI18n()

const newActivity = reactive({
  day: 1,
  time: '09:00',
  title: '',
})

/** Held in the display currency; converted to USD when emitted. */
const cost = ref(0)

const overBudget = computed(() => props.remainingBudget < 0)

const activitiesByDay = computed(() => {
  const grouped = new Map<number, Trip['activities']>()
  for (const activity of props.trip.activities) {
    const list = grouped.get(activity.day) ?? []
    list.push(activity)
    grouped.set(activity.day, list)
  }
  return [...grouped.entries()].sort(([a], [b]) => a - b)
})

/** An activity's "HH:MM" on the reader's clock; anything else shows as stored. */
function clock(value: string) {
  const [hours, minutes] = value.split(':').map(Number)
  return Number.isInteger(hours) && Number.isInteger(minutes) ? time(hours! * 60 + minutes!) : value
}

function dayTotal(activities: Trip['activities']) {
  return activities.reduce((sum, activity) => sum + activity.cost, 0)
}

// Clear a half-entered cost when the currency changes, so the number never lies.
watch(
  () => settings.currency,
  () => {
    cost.value = 0
  },
)

function submit() {
  if (!newActivity.title) return
  // An emptied number field reads as '', which the store would drop on the next load.
  if (!Number.isInteger(newActivity.day) || newActivity.day < 1) return
  emit('addActivity', {
    day: newActivity.day,
    time: newActivity.time,
    title: newActivity.title,
    cost: settings.toBase(cost.value),
  })
  newActivity.title = ''
  cost.value = 0
}
</script>

<template>
  <section class="itinerary stack-8">
    <div class="stack-4">
      <header class="split split--center">
        <div class="stack">
          <h2 class="title">{{ trip.destination }}</h2>
          <p class="small muted num">
            {{ date(trip.startDate, 'day') }} – {{ date(trip.endDate, 'day') }}
            <template v-if="durationDays > 0">
              · {{ plural('common.dayCount', durationDays) }}
            </template>
          </p>
        </div>
        <div class="row"><slot name="actions" /></div>
      </header>

      <div class="acme-card budget" :class="{ over: overBudget }">
        <div class="acme-card__body stack-4">
          <dl class="facts">
            <div>
              <dt>{{ t('planner.budget') }}</dt>
              <dd>{{ money(trip.budget) }}</dd>
            </div>
            <div>
              <dt>{{ t('planner.spent') }}</dt>
              <dd>{{ money(spentAmount) }}</dd>
            </div>
            <div>
              <dt>{{ overBudget ? t('planner.overBy') : t('planner.remaining') }}</dt>
              <dd :class="{ danger: overBudget }">{{ money(Math.abs(remainingBudget)) }}</dd>
            </div>
          </dl>

          <div
            class="bar"
            role="progressbar"
            :aria-label="t('planner.budget')"
            :aria-valuenow="budgetUsedPercent"
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <span class="leads" :style="{ width: `${budgetUsedPercent}%` }"></span>
          </div>

          <div v-if="overBudget" class="acme-alert acme-alert--danger" role="alert">
            <span class="acme-alert__icon"><StatusIcon variant="danger" /></span>
            <div>
              <p class="acme-alert__title">{{ t('planner.overTitle') }}</p>
              <p>{{ t('planner.overBody', { amount: money(Math.abs(remainingBudget)) }) }}</p>
            </div>
          </div>
          <p v-else class="tiny muted">{{ t('planner.used', { percent: budgetUsedPercent }) }}</p>
        </div>
      </div>
    </div>

    <div class="stack-4">
      <h2 id="planner-title">{{ t('planner.eyebrow') }}</h2>

      <form class="activity-form" @submit.prevent="submit">
        <div class="acme-field what">
          <label class="acme-label" for="a-title">{{ t('planner.activityTitle') }}</label>
          <input
            id="a-title"
            v-model="newActivity.title"
            class="acme-input"
            type="text"
            :placeholder="t('planner.activityPlaceholder')"
            required
          />
        </div>
        <div class="acme-field">
          <label class="acme-label" for="a-day">{{ t('planner.day') }}</label>
          <input
            id="a-day"
            v-model.number="newActivity.day"
            class="acme-input"
            type="number"
            min="1"
            required
          />
        </div>
        <div class="acme-field">
          <label class="acme-label" for="a-time">{{ t('planner.time') }}</label>
          <input id="a-time" v-model="newActivity.time" class="acme-input" type="time" />
        </div>
        <div class="acme-field">
          <label class="acme-label" for="a-cost">{{ t('planner.cost') }}</label>
          <input
            id="a-cost"
            v-model.number="cost"
            class="acme-input"
            type="number"
            min="0"
            step="1"
          />
        </div>
        <button class="acme-btn acme-btn--primary" type="submit">{{ t('planner.add') }}</button>
      </form>

      <p v-if="trip.activities.length === 0" class="small muted">{{ t('planner.empty') }}</p>

      <div v-else class="framed framed--stack">
        <table class="acme-table" aria-labelledby="planner-title">
          <thead>
            <tr>
              <th scope="col">{{ t('planner.day') }}</th>
              <th scope="col">{{ t('planner.time') }}</th>
              <th scope="col">{{ t('planner.activityTitle') }}</th>
              <th scope="col" class="acme-table__num">{{ t('planner.cost') }}</th>
              <th scope="col">
                <span class="acme-visually-hidden">{{ t('common.actions') }}</span>
              </th>
            </tr>
          </thead>
          <tbody v-for="[day, activities] in activitiesByDay" :key="day" class="day-group">
            <tr v-for="(activity, index) in activities" :key="activity.id">
              <th v-if="index === 0" class="day-head" scope="rowgroup" :rowspan="activities.length">
                <span class="row-name">{{ t('planner.dayLabel', { n: day }) }}</span>
                <span class="row-sub num">
                  {{ date(addDays(trip.startDate, day - 1)) }} · {{ money(dayTotal(activities)) }}
                </span>
              </th>
              <td class="time num">{{ clock(activity.time) }}</td>
              <td>{{ activity.title }}</td>
              <td class="acme-table__num">{{ money(activity.cost) }}</td>
              <td>
                <div class="row-actions">
                  <button
                    class="acme-btn acme-btn--ghost acme-btn--sm remove"
                    type="button"
                    :aria-label="t('planner.removeActivity', { name: activity.title })"
                    @click="emit('removeActivity', activity.id)"
                  >
                    {{ t('common.remove') }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>

<style scoped>
.page .title {
  font-size: var(--acme-text-2xl);
}

.danger {
  color: var(--acme-color-danger);
}

.budget.over .bar .leads {
  background: var(--acme-color-danger);
}

.activity-form {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: end;
  gap: var(--acme-space-3);
}

.what,
.activity-form .acme-btn {
  grid-column: 1 / -1;
}

.activity-form .acme-btn {
  justify-self: start;
}

.day-head {
  inline-size: 24%;
}

.time {
  white-space: nowrap;
}

/* In a narrow column an activity is two lines: its time and cost, then what it
   is and the way to remove it. */
@container (max-width: 599.98px) {
  .day-group tr {
    display: grid !important;
    grid-template-columns: minmax(0, 1fr) auto;
    column-gap: var(--acme-space-3);
    align-items: center;
  }

  .day-head {
    grid-column: 1 / -1;
  }

  .day-group td:nth-last-child(3) {
    grid-area: auto / 1;
    order: 3;
  }

  .day-group td:nth-last-child(1) {
    order: 4;
  }

  .day-group td:nth-last-child(2) {
    font-weight: 600;
    justify-self: end;
  }
}

@media (min-width: 768px) {
  .activity-form {
    grid-template-columns: minmax(0, 1fr) 5rem 8rem 6rem auto;
  }

  .what,
  .activity-form .acme-btn {
    grid-column: auto;
  }
}
</style>
