<script setup lang="ts">
import { RouterView, useRoute } from 'vue-router'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppFooter from '@/components/layout/AppFooter.vue'

const route = useRoute()
</script>

<template>
  <AppHeader />

  <RouterView v-slot="{ Component }">
    <Transition name="fade" mode="out-in">
      <component :is="Component" />
    </Transition>
  </RouterView>

  <!-- On a first load the page is still downloading: without it the footer would sit
       under the header, then jump down the screen when the page arrives. -->
  <AppFooter v-if="route.matched.length" />
</template>

<style scoped>
/* Page change: opacity and a 6px translate only, ease-out, nothing overshoots. */
.fade-enter-active,
.fade-leave-active {
  transition:
    opacity var(--mod-duration-slow) var(--mod-ease-out),
    transform var(--mod-duration-slow) var(--mod-ease-out);
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(6px);
}
</style>
