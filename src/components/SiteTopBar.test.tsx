// @vitest-environment jsdom

import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SOCIAL } from '../config/site'
import { SiteTopBar } from './SiteTopBar'

let container: HTMLDivElement
let root: Root
let colorPreference: EventTarget & { matches: boolean }

beforeEach(() => {
  ;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean })
    .IS_REACT_ACT_ENVIRONMENT = true
  colorPreference = Object.assign(new EventTarget(), { matches: false })
  vi.stubGlobal('matchMedia', () => colorPreference)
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
  delete document.documentElement.dataset.theme
  vi.unstubAllGlobals()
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
    ['Wyvern Systems on GitHub', SOCIAL.wyvernGithub],
    ['Bot Legger', SOCIAL.botlegger],
  ])('links the %s icon to its site in a new, isolated tab', (label, href) => {
    const link = container.querySelector<HTMLAnchorElement>(`a[aria-label="${label}"]`)
    expect(link?.title).toBe(label)
    expect(link?.querySelector(label === 'Wyvern Systems' ? 'svg[data-brand="wyvern"]' : 'img')).not.toBeNull()
    expect(link?.getAttribute('href')).toBe(href)
    expect(link?.getAttribute('target')).toBe('_blank')
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer')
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

  it('shows navigation, search, social links, and the theme control in order', () => {
    const nav = container.querySelector('.site-top-bar__nav')
    const links = Array.from(nav!.querySelectorAll('.site-nav-links a'))
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Projects', '/?view=projects'],
      ['Articles', '/?view=articles'],
      ['About', '/about/'],
    ])
    expect(Array.from(nav!.children, (child) => child.className)).toEqual([
      'site-nav-links',
      'site-search',
      'site-nav-social',
      'theme-toggle',
    ])
    expect(Array.from(nav!.querySelectorAll('.site-nav-social a'), (link) =>
      link.getAttribute('aria-label'),
    )).toEqual(['GitHub', 'LinkedIn', 'Wyvern Systems', 'Wyvern Systems on GitHub', 'Bot Legger'])
  })

  it('opens the mobile menu and closes it when a page link is selected', () => {
    const toggle = container.querySelector<HTMLButtonElement>('.site-menu-toggle')!
    const nav = container.querySelector<HTMLElement>('.site-top-bar__nav')!
    expect(toggle.getAttribute('aria-controls')).toBe(nav.id)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')

    act(() => toggle.click())
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(nav.dataset.open).toBe('true')

    act(() => nav.querySelector<HTMLAnchorElement>('.site-nav-links a')!.click())
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(nav.dataset.open).toBe('false')
  })

  it('closes the mobile menu on Escape and focuses its toggle', () => {
    const toggle = container.querySelector<HTMLButtonElement>('.site-menu-toggle')!
    const link = container.querySelector<HTMLAnchorElement>('.site-nav-links a')!
    act(() => toggle.click())
    act(() => {
      link.focus()
      link.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(toggle)
  })

  it('follows the system preference until the visitor chooses a theme', () => {
    const meta = document.createElement('meta')
    meta.name = 'theme-color'
    container.append(meta)
    const toggle = container.querySelector<HTMLButtonElement>('.theme-toggle')!
    const page = document.documentElement
    expect(toggle.getAttribute('aria-label')).toBe('Switch to dark theme')

    act(() => {
      colorPreference.matches = true
      colorPreference.dispatchEvent(new Event('change'))
    })
    expect(toggle.getAttribute('aria-label')).toBe('Switch to light theme')
    expect(page.dataset.theme).toBeUndefined()

    act(() => toggle.click())
    expect(page.dataset.theme).toBe('light')
    expect(toggle.getAttribute('aria-label')).toBe('Switch to dark theme')

    act(() => toggle.click())
    expect(page.dataset.theme).toBe('dark')
    expect(meta.content).toBe('#000000')
    expect(toggle.getAttribute('aria-label')).toBe('Switch to light theme')
    act(() => {
      colorPreference.matches = false
      colorPreference.dispatchEvent(new Event('change'))
    })
    expect(toggle.getAttribute('aria-label')).toBe('Switch to light theme')
  })
})
