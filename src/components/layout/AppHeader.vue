<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, type RouteLocationRaw } from 'vue-router'
import AppIcon from '@/components/common/AppIcon.vue'
import SettingsMenu from './SettingsMenu.vue'
import { usePrimaryNav } from './nav'
import { useI18n } from '@/i18n'

const route = useRoute()
const links = usePrimaryNav()
const { t } = useI18n()

/** Pages beneath a section get a way back in the phone app bar, in place of the wordmark. */
const parent = computed<{ to: RouteLocationRaw; label: string; title: string } | null>(() => {
  if (route.path === '/flights') {
    return { to: '/', label: t('notFound.home'), title: t('nav.flights') }
  }
  if (route.path === '/flights/booking') {
    // The return flight is chosen again; the outbound one is kept.
    const query = { ...route.query }
    delete query.ret
    if (query.trip === 'oneway') delete query.out
    return {
      to: { path: '/flights', query },
      label: t('booking.results'),
      title: t('booking.title'),
    }
  }
  if (route.path.startsWith('/destinations/')) {
    return { to: '/destinations', label: t('detail.notFoundCta'), title: t('nav.guides') }
  }
  return null
})

/** Between phone and desktop widths the links can scroll sideways; bring the current one into view. */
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
  <header class="acme-topbar site-header">
    <div v-if="parent" class="back">
      <RouterLink
        class="acme-btn acme-btn--ghost acme-btn--icon"
        :to="parent.to"
        :aria-label="parent.label"
      >
        <AppIcon name="back" />
      </RouterLink>
      <span class="acme-topbar__title">{{ parent.title }}</span>
    </div>

    <RouterLink to="/" class="brand" :class="{ 'has-back': parent }">
      <span class="acme-wordmark" dir="ltr">
        <span class="acme-wordmark__mark" aria-hidden="true">A</span>
        ACME
      </span>
      <span class="product">{{ t('brand.name') }}</span>
    </RouterLink>

    <nav ref="nav" class="acme-topbar__nav nav" :aria-label="t('nav.primary')">
      <RouterLink
        v-for="link in links"
        :key="link.to"
        :to="link.to"
        class="acme-topbar__link"
        active-class=""
        exact-active-class=""
        :aria-current="link.current"
      >
        {{ link.label }}
        <span v-if="link.count" class="count num">{{ link.count }}</span>
      </RouterLink>
    </nav>

    <div class="acme-topbar__actions">
      <SettingsMenu />
    </div>
  </header>
</template>

<style scoped>
.site-header {
  position: sticky;
  inset-block-start: 0;
  z-index: 20;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: var(--acme-space-3);
  color: var(--acme-color-text);
  text-decoration: none;
}

.brand .acme-wordmark {
  font-size: var(--acme-text-sm);
}

.product {
  padding-inline-start: var(--acme-space-3);
  border-inline-start: 1px solid var(--acme-color-border-control);
  font-size: var(--acme-text-sm);
  font-weight: 500;
}

.acme-topbar__link {
  white-space: nowrap;
}

.count {
  margin-inline-start: var(--acme-space-1);
  color: var(--acme-color-text-subtle);
}

.back {
  display: none;
  align-items: center;
  gap: var(--acme-space-1);
  margin-inline-start: calc(var(--acme-space-2) * -1);
}

@media (min-width: 640px) and (max-width: 1023.98px) {
  .site-header {
    flex-wrap: wrap;
    gap: 0 var(--acme-space-3);
  }

  /* Five links in the longer languages need a line of their own. */
  .nav {
    order: 1;
    inline-size: 100%;
    overflow-x: auto;
    padding-block-end: var(--acme-space-2);
  }

  .brand,
  .site-header :deep(.settings) {
    min-block-size: 3.5rem;
  }
}

@media (max-width: 639.98px) {
  .back {
    display: flex;
  }

  .brand.has-back {
    display: none;
  }
}
</style>
