import { describe, it, expect } from 'vitest'
import { framedByAnotherSite, showOpenLink } from '../frameGuard'

const origin = 'https://app.example'
const windowWith = (top: unknown) => ({ location: { origin }, top }) as unknown as Window

describe('framedByAnotherSite', () => {
  it('is false when the page is not framed', () => {
    expect(framedByAnotherSite(window)).toBe(false)
  })

  it('is false inside a page from the same origin', () => {
    expect(framedByAnotherSite(windowWith({ location: { origin } }))).toBe(false)
  })

  it('is true when the outer page is off limits, as another site is', () => {
    const top = {
      get location(): never {
        throw new DOMException('Blocked a frame', 'SecurityError')
      },
    }
    expect(framedByAnotherSite(windowWith(top))).toBe(true)
  })
})

describe('showOpenLink', () => {
  it('replaces the page with a link that opens it in a new tab', () => {
    const root = document.createElement('div')
    root.innerHTML = '<button>Delete</button>'
    showOpenLink(root)

    expect(root.children).toHaveLength(1)
    const link = root.querySelector('a')!
    expect(link.href).toBe(document.location.href)
    expect(link.target).toBe('_blank')
  })
})
