<script setup lang="ts">
import StatusIcon from './StatusIcon.vue'
import { useI18n } from '@/i18n'

/** "In season now": the one status a destination carries. */
const { t } = useI18n()
</script>

<template>
  <span class="acme-badge acme-badge--success">
    <StatusIcon variant="success" :size="12" />
    {{ t('common.inSeasonNow') }}
  </span>
</template>
