<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useI18n } from '@/i18n'

const { t } = useI18n()
</script>

<template>
  <main class="page not-found">
    <div class="acme-card empty-state">
      <h1>{{ t('notFound.title') }}</h1>
      <p class="muted">{{ t('notFound.body') }}</p>
      <div class="row actions">
        <RouterLink class="acme-btn acme-btn--primary" to="/">{{ t('notFound.home') }}</RouterLink>
        <RouterLink class="acme-btn acme-btn--secondary" to="/destinations">
          {{ t('notFound.browse') }}
        </RouterLink>
      </div>
    </div>
  </main>
</template>

<style scoped>
.actions {
  justify-content: center;
}
</style>
