<script setup lang="ts" generic="Id extends string">
import { ref } from 'vue'

/**
 * ACME tabs that switch one view between forms (a sort order, a layout). The
 * tablist is one tab stop; arrow keys, Home and End move the selection.
 */
const props = defineProps<{
  label: string
  tabs: { id: Id; label: string }[]
  /** The id of the element the tabs control. */
  controls: string
}>()

const model = defineModel<Id>({ required: true })
const list = ref<HTMLElement | null>(null)

function onKey(event: KeyboardEvent) {
  const index = props.tabs.findIndex((tab) => tab.id === model.value)
  const last = props.tabs.length - 1
  const rtl = list.value ? getComputedStyle(list.value).direction === 'rtl' : false
  let next: number
  if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = last
  else if (event.key === 'ArrowRight') next = index + (rtl ? -1 : 1)
  else if (event.key === 'ArrowLeft') next = index + (rtl ? 1 : -1)
  else return
  event.preventDefault()
  next = (next + props.tabs.length) % props.tabs.length
  model.value = props.tabs[next]!.id
  list.value?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus()
}
</script>

<template>
  <div ref="list" class="acme-tabs" role="tablist" :aria-label="label" @keydown="onKey">
    <button
      v-for="tab in tabs"
      :key="tab.id"
      class="acme-tab"
      type="button"
      role="tab"
      :data-tab="tab.id"
      :aria-selected="tab.id === model"
      :aria-controls="controls"
      :tabindex="tab.id === model ? 0 : -1"
      @click="model = tab.id"
    >
      {{ tab.label }}
    </button>
  </div>
</template>
