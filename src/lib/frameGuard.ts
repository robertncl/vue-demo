/**
 * Clickjacking defence. `frame-ancestors` only works as a response header,
 * which a static build can't set for itself, so the app applies the same rule
 * as `frame-ancestors 'self'`: it doesn't start inside another site's page.
 */
export function framedByAnotherSite(win: Window = window): boolean {
  try {
    // Unframed, `top` is the window itself. Reading a cross-origin one throws.
    return win.top?.location.origin !== win.location.origin
  } catch {
    return true
  }
}

/** Shown in place of the app: a link that opens the page on its own. */
export function showOpenLink(root: Element, doc: Document = document) {
  const link = doc.createElement('a')
  link.href = doc.location.href
  link.target = '_blank'
  link.rel = 'noopener'
  link.textContent = 'Wanderlog'
  root.replaceChildren(link)
}
