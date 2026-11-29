// @vitest-environment jsdom

import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SOCIAL } from '../config/site'
import { SiteTopBar } from './SiteTopBar'

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  ;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean })
    .IS_REACT_ACT_ENVIRONMENT = true
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  act(() => {
    root.render(
      <MemoryRouter>
        <SiteTopBar />
      </MemoryRouter>,
    )
  })
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

describe('SiteTopBar', () => {
  it('shows the rp monogram before the name in the home link', () => {
    const brand = container.querySelector<HTMLAnchorElement>('a.site-top-bar__brand')
    expect(brand?.getAttribute('href')).toBe('/')
    expect(brand?.textContent).toBe('Ron Picard')
    expect(brand?.getAttribute('aria-label')).toBe('Ron Picard')
    const mark = brand?.firstElementChild
    expect(mark?.tagName.toLowerCase()).toBe('svg')
    expect(mark?.getAttribute('aria-hidden')).toBe('true')
  })

  it('types the name out on the first mount only', async () => {
    vi.resetModules()
    const { SiteTopBar: FreshTopBar } = await import('./SiteTopBar')
    const host = document.createElement('div')
    const freshRoot = createRoot(host)
    const mount = () =>
      act(() => {
        freshRoot.render(
          <MemoryRouter>
            <FreshTopBar key={Math.random()} />
          </MemoryRouter>,
        )
      })
    const brandClass = () => host.querySelector('a.site-top-bar__brand')?.className

    mount()
    expect(brandClass()).toContain('site-top-bar__brand--typing')
    expect(host.querySelectorAll('.site-top-bar__char')).toHaveLength('Ron Picard'.length)

    mount()
    expect(brandClass()).not.toContain('site-top-bar__brand--typing')
    act(() => freshRoot.unmount())
  })

  it.each([
    ['LinkedIn', SOCIAL.linkedin],
    ['GitHub', SOCIAL.github],
    ['Wyvern Systems', SOCIAL.wyvern],
    ['Wyvern Systems on GitHub', 'https://github.com/wyvernsystems'],
    ['Bot Legger', SOCIAL.botlegger],
  ])('links the %s icon to its site in a new, isolated tab', (label, href) => {
    const link = container.querySelector<HTMLAnchorElement>(`a[aria-label="${label}"]`)
    expect(link).not.toBeNull()
    expect(link?.getAttribute('href')).toBe(href)
    expect(link?.getAttribute('target')).toBe('_blank')
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer')
  })

  it('draws the Wyvern Systems icon from the company logo image', () => {
    const logo = container.querySelector<HTMLImageElement>(
      'a[aria-label="Wyvern Systems"] img.site-top-bar__wyvern',
    )
    expect(logo).not.toBeNull()
    expect(logo?.getAttribute('src')).toMatch(/\/wyvern-systems-logo\.png$/)
    expect(logo?.getAttribute('alt')).toBe('')
  })

  it('draws the Bot Legger icon from its robot mark image', () => {
    const logo = container.querySelector<HTMLImageElement>(
      'a[aria-label="Bot Legger"] img.site-top-bar__botlegger',
    )
    expect(logo?.getAttribute('src')).toMatch(/\/botlegger-logo\.png$/)
    expect(logo?.getAttribute('alt')).toBe('')
  })

  it("shows LinkedIn's white [in] bug, and its blue one on the light scheme", () => {
    const icon = container.querySelector('a[aria-label="LinkedIn"] img')
    expect(icon?.getAttribute('src')).toMatch(/\/social\/linkedin-in-bug-white\.png$/)
    expect(icon?.getAttribute('alt')).toBe('')
    const light = container.querySelector('a[aria-label="LinkedIn"] picture source')
    expect(light?.getAttribute('media')).toBe('(prefers-color-scheme: light)')
    expect(light?.getAttribute('srcset')).toMatch(/\/social\/linkedin-in-bug-blue\.png$/)
  })

  it("shows GitHub's white Invertocat, and its dark mark on the light scheme", () => {
    const icon = container.querySelector('a[aria-label="GitHub"] img')
    expect(icon?.getAttribute('src')).toMatch(/\/social\/github-invertocat-white\.svg$/)
    expect(icon?.getAttribute('alt')).toBe('')
    const light = container.querySelector('a[aria-label="GitHub"] picture source')
    expect(light?.getAttribute('media')).toBe('(prefers-color-scheme: light)')
    expect(light?.getAttribute('srcset')).toMatch(/\/social\/github-invertocat-black\.svg$/)
  })

  it("shows GitHub's Invertocat for the Wyvern Systems organization too", () => {
    const icon = container.querySelector('a[aria-label="Wyvern Systems on GitHub"] img')
    expect(icon?.getAttribute('src')).toMatch(/\/social\/github-invertocat-white\.svg$/)
    expect(icon?.getAttribute('alt')).toBe('')
  })

  it('shows the icons after the search control, with the Wyvern Systems GitHub between Wyvern Systems and Bot Legger', () => {
    const labels = Array.from(
      container.querySelectorAll('.site-top-bar__social > *'),
    ).map((el) => el.getAttribute('aria-label'))
    expect(labels.slice(-5)).toEqual([
      'LinkedIn',
      'GitHub',
      'Wyvern Systems',
      'Wyvern Systems on GitHub',
      'Bot Legger',
    ])
  })
})
