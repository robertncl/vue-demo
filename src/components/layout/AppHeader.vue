<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useTravelStore } from '@/stores/travel'
import { useFlightsStore } from '@/stores/flights'
import { useI18n } from '@/i18n'
import SettingsMenu from './SettingsMenu.vue'

const route = useRoute()
const travel = useTravelStore()
const flights = useFlightsStore()
const { t } = useI18n()

/** Counts ride along on the two links that hold saved work. */
const links = computed(() => [
  { to: '/', label: t('nav.flights'), count: 0, also: ['/flights'] },
  { to: '/explore', label: t('nav.explore'), count: 0, also: [] },
  { to: '/tracked', label: t('nav.tracked'), count: flights.tracked.length, also: [] },
  { to: '/trips', label: t('nav.trips'), count: travel.trips.length, also: [] },
  { to: '/destinations', label: t('nav.guides'), count: 0, also: [] },
])

/**
 * The design marks only the page you are on, so a destination guide leaves the
 * whole bar unmarked — the breadcrumbs carry the orientation there instead.
 * Flight results are the one exception: they are the Flights page, searched.
 */
function current(link: { to: string; also: string[] }) {
  return route.path === link.to || link.also.includes(route.path) ? 'page' : undefined
}

/** On a phone the links scroll sideways; bring the current one into view. */
const nav = ref<HTMLElement | null>(null)
watch(
  [() => route.path, nav],
  () => {
    const bar = nav.value
    const link = bar?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!bar || !link) return
    // Measured from the box centres, so it works in right-to-left pages too.
    const at = link.getBoundingClientRect()
    const box = bar.getBoundingClientRect()
    bar.scrollLeft += at.left + at.width / 2 - (box.left + box.width / 2)
  },
  { flush: 'post' },
)
</script>

<template>
  <header class="mod-topbar site-header">
    <RouterLink to="/" class="mod-wordmark brand">{{ t('brand.name') }}</RouterLink>

    <nav ref="nav" class="mod-topbar__nav nav" :aria-label="t('nav.primary')">
      <RouterLink
        v-for="link in links"
        :key="link.to"
        :to="link.to"
        class="mod-topbar__link"
        active-class=""
        exact-active-class=""
        :aria-current="current(link)"
      >
        {{ link.label }}
        <span v-if="link.count" class="count num">{{ link.count }}</span>
      </RouterLink>
    </nav>

    <div class="mod-topbar__actions">
      <SettingsMenu />
    </div>
  </header>
</template>

<style scoped>
/* Modernist top bar: an 8px ink bar, the product name in Archivo 800, the
   pages beside it, then the actions slot pushed to the end. */
.site-header {
  position: sticky;
  top: 0;
  z-index: 20;
}

.mod-topbar__link {
  white-space: nowrap;
}

.count {
  padding: 2px 6px;
  border: 1px solid currentColor;
  font-size: var(--mod-size-label);
  font-weight: 700;
  line-height: 1.2;
}

@media (max-width: 900px) {
  .nav {
    order: 3;
    width: 100%;
    overflow-x: auto;
    flex-wrap: nowrap;
  }
}

/* Phones: the name and the pickers share one line, which gives a row of the
   sticky bar back to the page. */
@media (max-width: 600px) {
  .site-header {
    column-gap: var(--mod-space-2);
    padding-block-start: var(--mod-space-2);
  }

  .mod-topbar__actions {
    flex: 1 1 10rem;
    justify-content: flex-end;
    min-width: 0;
  }

  .mod-topbar__link {
    padding-inline: var(--mod-space-2);
  }

  /* Lines the first link's text up with the page's edge. */
  .nav {
    margin-inline-start: calc(-1 * var(--mod-space-2));
  }
}
</style>
