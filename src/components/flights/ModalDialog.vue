<script setup lang="ts">
import { nextTick, ref, useId } from 'vue'
import AppIcon from '@/components/common/AppIcon.vue'
import { useI18n } from '@/i18n'

/**
 * A native modal <dialog>: the browser traps focus, closes on Escape and hands
 * focus back to the opener. Content renders only while open, so expensive
 * slots (the date grid, the price graph) cost nothing until asked for.
 */
withDefaults(
  defineProps<{
    title: string
    /** `sm` confirms (a bottom sheet on phones); `md` (820px) holds pickers and charts. */
    size?: 'sm' | 'md'
  }>(),
  { size: 'md' },
)

const emit = defineEmits<{
  close: []
}>()

const { t } = useI18n()
const dialog = ref<HTMLDialogElement | null>(null)
const isOpen = ref(false)
const titleId = `dialog-${useId()}`

async function open() {
  isOpen.value = true
  await nextTick()
  const el = dialog.value
  if (!el || el.open) return
  if (typeof el.showModal === 'function') el.showModal()
  else el.setAttribute('open', '')
}

function close() {
  const el = dialog.value
  if (el && typeof el.close === 'function' && el.open) el.close()
  else onClosed()
}

function onClosed() {
  dialog.value?.removeAttribute('open')
  isOpen.value = false
  emit('close')
}

/** The dialog box has no padding of its own, so a click on it is a click on the backdrop. */
function onClick(event: MouseEvent) {
  if (event.target === dialog.value) close()
}

defineExpose({ open, close })
</script>

<template>
  <dialog
    ref="dialog"
    :class="size === 'sm' ? 'acme-sheet' : 'acme-modal wide'"
    :aria-labelledby="titleId"
    @close="onClosed"
    @click="onClick"
  >
    <template v-if="isOpen">
      <template v-if="size === 'sm'">
        <div class="acme-sheet__handle" aria-hidden="true"></div>
        <h2 :id="titleId" class="acme-sheet__title">{{ title }}</h2>
        <div class="acme-sheet__body"><slot :close="close" /></div>
        <div class="acme-sheet__footer"><slot name="footer" :close="close" /></div>
      </template>
      <template v-else>
        <header class="acme-modal__header">
          <h2 :id="titleId" class="acme-modal__title">{{ title }}</h2>
          <button
            class="acme-btn acme-btn--ghost acme-btn--icon acme-btn--sm close"
            type="button"
            :aria-label="t('common.close')"
            @click="close"
          >
            <AppIcon name="close" :size="16" />
          </button>
        </header>
        <div class="content"><slot :close="close" /></div>
      </template>
    </template>
  </dialog>
</template>

<style scoped>
/* ACME's modal is 28rem; the date grid and the price graph need the room. */
.wide {
  inline-size: min(820px, calc(100vw - 2 * var(--acme-space-4)));
}

.content {
  padding: var(--acme-space-4) var(--acme-space-6) var(--acme-space-6);
}

@media (max-width: 639.98px) {
  .acme-modal__header {
    padding-inline: var(--acme-space-4);
  }

  .content {
    padding: var(--acme-space-4);
  }
}
</style>
