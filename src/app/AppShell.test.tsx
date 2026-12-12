// @vitest-environment jsdom

import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { createMemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getArticlesByTopic, getArticleTitleList } from '../data/articles'
import { AppShell, routerBasename, routes } from './AppShell'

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
  vi.restoreAllMocks()
})

describe('AppShell', () => {
  it('renders the homepage card grid through the shared route table', async () => {
    const router = createMemoryRouter(routes, {
      basename: routerBasename(),
      initialEntries: ['/'],
    })
    await act(async () => {
      root.render(<AppShell router={router} />)
    })
    expect(container.querySelector('.skip-link')).not.toBeNull()
    // The background is a static CSS grid; no animation canvas renders behind the page.
    expect(container.querySelector('canvas.ambient-particles')).toBeNull()
    expect(container.querySelectorAll('.project-card').length).toBe(
      getArticleTitleList().length,
    )
  })

  it('scrolls to the top when navigating to an article', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    const router = createMemoryRouter(routes, {
      basename: routerBasename(),
      initialEntries: ['/'],
    })
    await act(async () => {
      root.render(<AppShell router={router} />)
    })
    scrollTo.mockClear()

    const first = getArticleTitleList()[0]!
    // Prime the lazy ArticlePage chunk, then let the transition commit.
    await act(async () => {
      await import('../pages/ArticlePage')
    })
    await act(async () => {
      await router.navigate(`/blog/${first.slug}`)
    })
    for (let i = 0; i < 40 && !container.querySelector('.page--article'); i++) {
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50))
      })
    }
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'auto' })
    expect(container.querySelector('.page--article')).not.toBeNull()
  })

  async function renderAt(path: string) {
    const router = createMemoryRouter(routes, {
      basename: routerBasename(),
      initialEntries: [path],
    })
    await act(async () => {
      root.render(<AppShell router={router} />)
    })
    for (let i = 0; i < 40 && !container.querySelector('h1'); i++) {
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50))
      })
    }
    return router
  }

  it('renders a topic hub with only that topic\'s cards', async () => {
    await renderAt('/topics/aviation/')
    expect(container.querySelector('h1')?.textContent).toBe('Aviation & Hobbies')
    expect(container.querySelectorAll('.project-card').length).toBe(
      getArticlesByTopic('aviation').length,
    )
  })

  it('redirects an unknown topic to the homepage', async () => {
    const router = await renderAt('/topics/nope/')
    expect(router.state.location.pathname).toBe('/')
  })

  it('offers topic filters on the homepage', async () => {
    await renderAt('/')
    const topics = container.querySelector('nav[aria-label="Topics"]')
    expect(topics?.querySelector('a[href="/?view=aviation"]')?.textContent).toBe('Aviation')
    expect(topics?.querySelector('[aria-current="page"]')?.textContent).toBe('All')
  })

  it('shows the About bio and contact link without a portrait', async () => {
    await renderAt('/about/')
    expect(container.querySelector('h1')?.textContent).toContain('Ron Picard')
    expect(container.querySelector('main img')).toBeNull()
    expect(container.querySelector('main a[href*="linkedin.com"]')).not.toBeNull()
    expect(container.querySelector('footer a[href$="/feed.xml"]')).not.toBeNull()
  })
})
