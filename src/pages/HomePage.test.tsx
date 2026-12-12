// @vitest-environment jsdom

import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { articles } from '../data/articles'
import HomePage from './HomePage'

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  ;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean })
    .IS_REACT_ACT_ENVIRONMENT = true
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

function SearchProbe() {
  const location = useLocation()
  return <output data-testid="search">{location.search}</output>
}

function renderHome(initialPath = '/') {
  act(() => {
    root.render(
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route
            path="/"
            element={
              <>
                <HomePage />
                <SearchProbe />
              </>
            }
          />
        </Routes>
      </MemoryRouter>,
    )
  })
}

function filterInput(): HTMLInputElement {
  const input = container.querySelector<HTMLInputElement>('.site-search__input')
  if (!input) throw new Error('header search input not rendered')
  return input
}

function typeInto(input: HTMLInputElement, value: string) {
  act(() => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
    setter?.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

const cardCount = () => container.querySelectorAll('.project-list__item').length
const status = () => container.querySelector('.post-filter__status')?.textContent ?? ''
const search = () => container.querySelector('[data-testid="search"]')?.textContent ?? ''
const cardSlugs = () => [...container.querySelectorAll('.project-card')].map((card) => card.getAttribute('data-project'))

describe('HomePage intro', () => {
  it('introduces Ron as Bot Legger founder, linking Bot Legger in a new tab', () => {
    renderHome()
    const intro = container.querySelector('.home-intro')
    expect(intro?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      "I'm Ron Picard, founder of Bot Legger. I share the projects I build, the engineering lessons I learn, and my adventures in aviation.",
    )
    const link = intro?.querySelector('a')
    expect(link?.textContent).toBe('Bot Legger')
    expect(link?.getAttribute('href')).toBe('https://botlegger.com/')
    expect(link?.getAttribute('target')).toBe('_blank')
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer')
    expect(container.querySelector('.intro h1')?.textContent).toBe('I build software, AI systems, and things that fly.')
    expect([...container.querySelectorAll('.intro-actions a')].map((action) => action.getAttribute('href')))
      .toEqual(['/?view=projects', '/?view=articles', '/about/'])
  })
})

describe('HomePage pinned posts', () => {
  const pinned = articles.filter((a) => a.pinned)

  it('leads the catalog with a coming-soon feature linking only to the article', () => {
    expect(pinned.map((a) => a.sourceSlug)).toEqual(['botlegger'])
    renderHome()
    const first = container.querySelector('.project-list__item')
    expect(first?.classList.contains('project-list__item--pinned')).toBe(true)
    expect(first?.querySelector('.project-card--featured')).not.toBeNull()
    expect(first?.textContent).toContain('Bot Legger')
    expect(first?.querySelector('.feature-summary')?.textContent).toContain('Run a team of AI agents on your own computer.')
    expect(first?.querySelector('small')?.textContent).toBe('macOS · Windows · Linux')
    expect(first?.textContent).toContain('coming soon')
    expect(first?.querySelectorAll('.feature-actions a')).toHaveLength(1)
    const learnMore = first?.querySelector('.feature-actions a')
    expect(learnMore?.textContent).toBe('Learn more →')
    expect(learnMore?.getAttribute('href')).toBe(`/blog/${pinned[0]!.slug}/`)
    expect(container.querySelectorAll('.project-list__item--pinned')).toHaveLength(1)
  })

  it('heads a pinned card with a Featured label and its pinned title', () => {
    renderHome()
    const head = container.querySelector('.project-list__item--pinned .pinned-feature__head')
    expect(head?.querySelector('.pinned-feature__eyebrow')?.textContent).toBe('Featured project')
    expect(head?.querySelector('h2')?.textContent).toBe(pinned[0]!.pinnedTitle)
    expect(container.querySelectorAll('.pinned-feature__head')).toHaveLength(1)
  })

  it("opens a pinned heading with the logo of the post's lead link", () => {
    renderHome()
    const title = container.querySelector('.project-list__item--pinned .pinned-feature__title')
    const logo = title?.querySelector('img.pinned-feature__logo')
    expect(logo?.getAttribute('src')).toMatch(/\/botlegger-logo\.png$/)
    expect(logo?.getAttribute('alt')).toBe('')
    expect(title?.firstElementChild).toBe(logo)
  })

  it('shows search results as a uniform grid, pinned posts included', () => {
    renderHome('/?q=botlegger')
    expect(container.querySelector('.project-list__item')?.textContent).toContain('Bot Legger')
    expect(container.querySelector('.project-list__item--pinned')).toBeNull()
    expect(container.querySelector('.project-card--featured')).toBeNull()
    expect(container.querySelector('.pinned-feature__head')).toBeNull()
  })
})

describe('HomePage catalog views', () => {
  it('links to the six topics and filters the grid when a topic is selected', () => {
    renderHome()
    const topics = container.querySelector('nav[aria-label="Topics"]')
    expect([...topics?.querySelectorAll('a') ?? []].map((link) => link.textContent)).toEqual([
      'All', 'Apps & games', 'Software', 'Lessons', 'AI & ML', 'Research', 'Aviation',
    ])
    expect(topics?.querySelector('[aria-current="page"]')?.textContent).toBe('All')
    const aviation = topics?.querySelector<HTMLAnchorElement>('a[href="/?view=aviation"]')
    act(() => aviation?.click())
    expect(topics?.querySelector('[aria-current="page"]')?.textContent).toBe('Aviation')
    expect(container.querySelector('h1')?.textContent).toBe('Aviation')
    expect(container.querySelector('.intro')).toBeNull()
    expect(cardSlugs()).toEqual(articles.filter((article) => article.topic === 'aviation').map((article) => article.slug))
  })

  it.each([
    ['projects', 'Projects', articles.filter(({ pinned, kind }) => pinned || kind === 'app' || kind === 'software')],
    ['articles', 'Latest articles', articles.filter(({ pinned, kind }) => !pinned && kind === 'post')],
    ['software-engineering-lessons', 'Engineering lessons', articles.filter(({ topic }) => topic === 'software-engineering-lessons')],
  ] as const)('shows the matching cards in the %s view', (view, title, matching) => {
    renderHome(`/?view=${view}`)
    expect(container.querySelector('h1')?.textContent).toBe(title)
    expect(container.querySelector('.catalog-views [aria-current="page"]')?.textContent).toBe(title)
    expect(container.querySelector('.project-card--featured')).toBeNull()
    expect(cardSlugs()).toEqual(matching.map((article) => article.slug))
  })

  it('shows the default homepage for an unknown view', () => {
    renderHome('/?view=unknown')
    expect(container.querySelector('.intro')).not.toBeNull()
    expect(container.querySelector('.catalog-bar h2')?.textContent).toBe('Latest work')
    expect(cardCount()).toBe(articles.length)
  })

  it('searches all posts from a topic view and restores that topic when cleared', () => {
    renderHome('/?view=aviation')
    const initialCards = cardSlugs()
    const input = filterInput()
    typeInto(input, 'formal methods 101: induction')
    expect(container.querySelector('h1')?.textContent).toBe('Search results')
    expect(cardCount()).toBe(1)
    expect(container.querySelector('.project-list__item')?.textContent).toContain('Induction')
    expect(container.querySelector('nav[aria-label="Topics"] [aria-current]')).toBeNull()
    typeInto(input, '')
    expect(container.querySelector('h1')?.textContent).toBe('Aviation')
    expect(cardSlugs()).toEqual(initialCards)
  })
})

describe('HomePage live search', () => {
  it('shows every post, no count, and no big filter box before anything is typed', () => {
    renderHome()
    expect(cardCount()).toBe(articles.length)
    expect(status()).toBe('')
    expect(container.querySelector('.post-filter__input')).toBeNull()
    expect(filterInput().closest('.site-top-bar')).not.toBeNull()
  })

  it('narrows the cards live as the visitor types in the header box', () => {
    renderHome()
    const input = filterInput()

    typeInto(input, 'formal')
    const afterOneWord = cardCount()
    expect(afterOneWord).toBeGreaterThan(0)
    expect(afterOneWord).toBeLessThan(articles.length)

    typeInto(input, 'formal methods 101: induction')
    expect(cardCount()).toBe(1)
    expect(container.querySelector('.project-list__item')?.textContent).toContain('Induction')
    expect(status()).toBe(`1 of ${articles.length} posts match “formal methods 101: induction”`)
  })

  it('matches case-insensitively against full summaries, like the dropdown', () => {
    const long = articles.find((a) => (a.summary ?? '').length > 400)
    if (!long?.summary) throw new Error('expected a post with a long summary')
    // A phrase past the 160-character cut the card summaries use.
    const phrase = long.summary.slice(300, 340).trim().toUpperCase()
    renderHome()
    typeInto(filterInput(), phrase)
    const titles = [...container.querySelectorAll('.project-list__item')].map((li) => li.textContent)
    expect(titles.some((t) => t?.includes(long.title))).toBe(true)
  })

  it('offers a way back when nothing matches, clearing the header box too', () => {
    renderHome('/?view=aviation')
    typeInto(filterInput(), 'zzzz no such post zzzz')
    expect(cardCount()).toBe(0)

    const clear = container.querySelector<HTMLButtonElement>('.post-filter__clear')
    expect(clear?.textContent).toBe('Show all posts')
    act(() => clear?.click())
    expect(filterInput().value).toBe('')
    expect(cardCount()).toBe(articles.length)
    expect(search()).toBe('')
  })

  it('clears the filter on Escape', () => {
    renderHome()
    const input = filterInput()
    typeInto(input, 'chess')
    expect(cardCount()).toBeLessThan(articles.length)
    act(() => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    })
    expect(filterInput().value).toBe('')
    expect(cardCount()).toBe(articles.length)
  })

  it('follows a URL change made elsewhere, such as the Home link', () => {
    renderHome()
    typeInto(filterInput(), 'chess')
    const home = container.querySelector<HTMLAnchorElement>('.site-top-bar a[href="/"]')
    if (!home) throw new Error('home link not rendered')
    act(() => home.click())
    expect(search()).toBe('')
    expect(filterInput().value).toBe('')
    expect(cardCount()).toBe(articles.length)
  })

  it('restores the filter from the URL', () => {
    renderHome('/?q=chess')
    expect(filterInput().value).toBe('chess')
    expect(cardCount()).toBeLessThan(articles.length)
    expect(cardCount()).toBeGreaterThan(0)
  })
})
