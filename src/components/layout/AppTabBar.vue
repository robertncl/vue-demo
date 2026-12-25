<script setup lang="ts">
import { RouterLink } from 'vue-router'
import AppIcon from '@/components/common/AppIcon.vue'
import { usePrimaryNav } from './nav'
import { useI18n } from '@/i18n'

/** Primary navigation on phones, where ACME moves the top bar's links to the thumb. */
const links = usePrimaryNav()
const { t } = useI18n()
</script>

<template>
  <nav class="acme-tabbar" :aria-label="t('nav.primary')">
    <RouterLink
      v-for="link in links"
      :key="link.to"
      :to="link.to"
      class="acme-tabbar__item"
      active-class=""
      exact-active-class=""
      :aria-current="link.current"
    >
      <AppIcon :name="link.icon" :size="24" />
      <span class="label">{{ link.label }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.acme-tabbar {
  z-index: 20;
}

.label {
  max-inline-size: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
