<script setup lang="ts">
import { useId } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { loadLocale, useI18n } from '@/i18n'
import type { CurrencyCode, LocaleCode } from '@/types/travel'

defineProps<{
  /** Shows the labels, for the phone panel; the top bar has no room and hides them. */
  labelled?: boolean
}>()

const settings = useSettingsStore()
const { t } = useI18n()
const uid = useId()

/** Switch once the language's messages have arrived, so the page never flashes English. */
async function onLocale(event: Event) {
  const code = (event.target as HTMLSelectElement).value as LocaleCode
  await loadLocale(code).catch(() => {
    /* switch anyway; English fills in for missing strings */
  })
  settings.setLocale(code)
}

function onCurrency(event: Event) {
  settings.setCurrency((event.target as HTMLSelectElement).value as CurrencyCode)
}
</script>

<template>
  <div class="settings" :class="{ labelled }">
    <div class="acme-field">
      <label :class="labelled ? 'acme-label' : 'acme-visually-hidden'" :for="`${uid}-language`">
        {{ t('settings.language') }}
      </label>
      <select
        :id="`${uid}-language`"
        class="acme-input"
        :value="settings.locale"
        @change="onLocale"
      >
        <option v-for="option in settings.locales" :key="option.code" :value="option.code">
          {{ option.label }}
        </option>
      </select>
    </div>
    <div class="acme-field">
      <label :class="labelled ? 'acme-label' : 'acme-visually-hidden'" :for="`${uid}-currency`">
        {{ t('settings.currency') }}
      </label>
      <select
        :id="`${uid}-currency`"
        class="acme-input"
        :value="settings.currency"
        @change="onCurrency"
      >
        <option v-for="option in settings.currencies" :key="option.code" :value="option.code">
          {{ option.symbol }} {{ option.code }}
        </option>
      </select>
    </div>
  </div>
</template>

<style scoped>
.settings {
  display: flex;
  align-items: center;
  gap: var(--acme-space-2);
}

.settings:not(.labelled) .acme-input {
  min-height: var(--acme-control-sm);
}

.settings.labelled {
  display: grid;
  gap: var(--acme-space-4);
  inline-size: 15rem;
}
</style>
