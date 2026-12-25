<script setup lang="ts">
import AppIcon from '@/components/common/AppIcon.vue'
import PopoverPanel from '@/components/flights/PopoverPanel.vue'
import SettingsFields from './SettingsFields.vue'
import { useCompact } from '@/lib/compact'
import { useI18n } from '@/i18n'

/** Language and currency: two pickers in the top bar, folded into one button on phones. */
const compact = useCompact()
const { t } = useI18n()
</script>

<template>
  <PopoverPanel v-if="compact" :label="t('settings.label')" icon-only>
    <template #trigger><AppIcon name="globe" /></template>
    <SettingsFields labelled />
  </PopoverPanel>
  <SettingsFields v-else />
</template>
