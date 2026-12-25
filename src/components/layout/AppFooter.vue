<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useDestinationsStore } from '@/stores/destinations'
import { useI18n } from '@/i18n'

const destinations = useDestinationsStore()
const { t } = useI18n()
</script>

<template>
  <footer class="site-footer">
    <div class="inner">
      <div>
        <p>{{ t('footer.blurb') }}</p>
        <p>{{ t('settings.rateNote') }} {{ t('footer.demoNote') }}</p>
      </div>
      <nav class="links" :aria-label="t('footer.label')">
        <RouterLink to="/wishlist">
          {{ t('nav.wishlist') }}
          <span v-if="destinations.wishlist.length" class="num"
            >({{ destinations.wishlist.length }})</span
          >
        </RouterLink>
        <RouterLink to="/about">{{ t('nav.about') }}</RouterLink>
      </nav>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  border-block-start: 1px solid var(--acme-color-border);
}

.inner {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--acme-space-4);
  width: 100%;
  max-width: calc(1200px + 2 * var(--acme-gutter));
  margin: 0 auto;
  padding: var(--acme-space-6) var(--acme-gutter);
  font-size: var(--acme-text-sm);
  color: var(--acme-color-text-muted);
}

.inner p {
  margin: 0;
}

.links {
  display: flex;
  gap: var(--acme-space-5);
}

@media (pointer: coarse) {
  .links a {
    padding-block: calc((var(--acme-hit-min) - 1lh) / 2);
  }
}
</style>
