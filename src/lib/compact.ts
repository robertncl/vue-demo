import { onBeforeUnmount, readonly, ref } from 'vue'

/** ACME's compact window class: phones, where the tab bar replaces the top bar's links. */
const QUERY = '(max-width: 639.98px)'

/**
 * Whether the window is compact, kept current while the component is mounted.
 * For the few places that render different markup on a phone (a list in place
 * of cards or a table); anything that only looks different belongs in CSS.
 */
export function useCompact() {
  const media = typeof window.matchMedia === 'function' ? window.matchMedia(QUERY) : null
  const compact = ref(media?.matches ?? false)
  const update = (event: MediaQueryListEvent) => {
    compact.value = event.matches
  }
  media?.addEventListener('change', update)
  onBeforeUnmount(() => media?.removeEventListener('change', update))
  return readonly(compact)
}
