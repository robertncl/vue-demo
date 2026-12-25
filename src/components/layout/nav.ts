import { computed } from 'vue'
import { useRoute } from 'vue-router'
import type { IconName } from '@/components/common/AppIcon.vue'
import { useFlightsStore } from '@/stores/flights'
import { useTravelStore } from '@/stores/travel'
import { useI18n } from '@/i18n'

interface NavLink {
  to: string
  label: string
  icon: IconName
  /** Rides along on the two links that hold saved work. */
  count: number
  /** For aria-current: the section you are in, including the pages beneath it. */
  current: 'page' | undefined
}

/** The five destinations, shared by the top bar and the phone tab bar. */
export function usePrimaryNav() {
  const route = useRoute()
  const travel = useTravelStore()
  const flights = useFlightsStore()
  const { t } = useI18n()

  return computed<NavLink[]>(() => {
    const link = (to: string, key: string, icon: IconName, count = 0, section = to): NavLink => ({
      to,
      label: t(`nav.${key}`),
      icon,
      count,
      current:
        route.path === to || route.path === section || route.path.startsWith(`${section}/`)
          ? 'page'
          : undefined,
    })
    return [
      link('/', 'flights', 'plane', 0, '/flights'),
      link('/explore', 'explore', 'compass'),
      link('/tracked', 'tracked', 'bell', flights.tracked.length),
      link('/trips', 'trips', 'briefcase', travel.trips.length),
      link('/destinations', 'guides', 'book'),
    ]
  })
}
