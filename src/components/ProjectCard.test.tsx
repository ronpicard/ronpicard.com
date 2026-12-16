// @vitest-environment jsdom

import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ProjectCard, type ProjectListItem } from './ProjectCard'
import { SiteTopBar } from './SiteTopBar'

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

function item(overrides: Partial<ProjectListItem> = {}): ProjectListItem {
  return {
    slug: 'demo',
    title: 'Demo',
    date: '2026-01-01',
    kind: 'app',
    summary: null,
    imageUrl: 'resources/card.png',
    showDemo: false,
    showCode: false,
    demoUrl: null,
    repoUrl: null,
    releasesUrl: null,
    videoUrl: null,
    extraLinks: [],
    ...overrides,
  }
}

function renderCard(props: { item: ProjectListItem; priority?: boolean; featured?: boolean }) {
  act(() => {
    root.render(
      <MemoryRouter>
        <ProjectCard {...props} />
      </MemoryRouter>,
    )
  })
  return container.querySelector('img')
}

it('offers a featured download only for a validated release', () => {
  const releasesUrl = 'https://github.com/ronpicard/clamav-antivirus-ui/releases/latest'
  renderCard({ item: item({ releasesUrl }), featured: true })
  const download = container.querySelector('.feature-actions a')
  expect(download?.textContent?.trim()).toBe('Download free')
  expect(download?.getAttribute('href')).toBe(releasesUrl)
  expect(download?.getAttribute('rel')).toBe('noopener noreferrer')
  renderCard({ item: item({ releasesUrl: 'https://example.org/' }), featured: true })
  expect(container.querySelector('.feature-actions')?.textContent).toBe('Learn more →')
})

describe('ProjectCard image loading', () => {
  it('loads the generated thumbnail lazily by default', () => {
    const img = renderCard({ item: item() })
    expect(img?.getAttribute('src')).toMatch(/\/resources\/thumbs\/card\.webp$/)
    expect(img?.getAttribute('loading')).toBe('lazy')
    expect(img?.getAttribute('fetchpriority')).toBeNull()
  })

  it('shows the full-size image and the featured layout on a pinned card', () => {
    const img = renderCard({ item: item(), featured: true })
    expect(img?.getAttribute('src')).toMatch(/\/resources\/card\.png$/)
    expect(container.querySelector('article')?.className).toBe('project-card project-card--featured')
    renderCard({ item: item() })
    expect(container.querySelector('article')?.className).toBe('project-card')
  })

  it('loads priority cards eagerly with high fetch priority', () => {
    const img = renderCard({ item: item(), priority: true })
    expect(img?.getAttribute('loading')).toBe('eager')
    expect(img?.getAttribute('fetchpriority')).toBe('high')
  })

  it('falls back to the original image when the thumbnail fails to load', () => {
    const img = renderCard({ item: item() })
    act(() => {
      img?.dispatchEvent(new Event('error'))
    })
    const fallback = container.querySelector('img')
    expect(fallback?.getAttribute('src')).toMatch(/\/resources\/card\.png$/)
  })

  it('uses external thumbnails as-is', () => {
    const url = 'https://img.youtube.com/vi/Glhr3OIjwsI/maxresdefault.jpg'
    const img = renderCard({ item: item({ imageUrl: url }) })
    expect(img?.getAttribute('src')).toBe(url)
  })

  it('renders no image element when there is no title image', () => {
    const img = renderCard({ item: item({ imageUrl: null }) })
    expect(img).toBeNull()
  })
})

describe('ProjectCard actions', () => {
  function links() {
    return Array.from(container.querySelectorAll('a.project-card__btn')).map((a) => ({
      text: a.textContent?.trim(),
      href: a.getAttribute('href'),
    }))
  }

  it('renders a Releases button after Code that points at the latest release', () => {
    renderCard({
      item: item({
        showCode: true,
        repoUrl: 'https://github.com/ronpicard/clamav-antivirus-ui',
        releasesUrl: 'https://github.com/ronpicard/clamav-antivirus-ui/releases/latest',
      }),
    })
    expect(links()).toEqual([
      { text: 'Code', href: 'https://github.com/ronpicard/clamav-antivirus-ui' },
      {
        text: 'Releases',
        href: 'https://github.com/ronpicard/clamav-antivirus-ui/releases/latest',
      },
    ])
  })

  it('renders card links after Releases', () => {
    renderCard({
      item: item({
        showCode: true,
        repoUrl: 'https://github.com/wyvernsystems/x',
        releasesUrl: 'https://github.com/wyvernsystems/x/releases/latest',
        extraLinks: [
          { label: 'VS Code Marketplace', href: 'https://marketplace.visualstudio.com/items?itemName=A.x', articleStyle: false },
          { label: 'Open VSX Registry', href: 'https://open-vsx.org/extension/A/x', articleStyle: false },
        ],
      }),
    })
    expect(links().map((l) => l.text)).toEqual([
      'Code',
      'Releases',
      'VS Code Marketplace',
      'Open VSX Registry',
    ])
  })

  it('puts a lead link (the product site) before every other button', () => {
    renderCard({
      item: item({
        showCode: true,
        repoUrl: 'https://github.com/wyvernsystems/x',
        releasesUrl: 'https://github.com/wyvernsystems/x/releases/latest',
        extraLinks: [
          { label: 'Wyvern Systems', href: 'https://wyvernsystems.com/', articleStyle: false },
          { label: 'Bot Legger', href: 'https://botlegger.com/', articleStyle: false, lead: true },
        ],
      }),
    })
    expect(links().map((l) => l.text)).toEqual(['Bot Legger', 'Code', 'Releases', 'Wyvern Systems'])
    const logo = container.querySelector('.project-card__actions a')?.firstElementChild
    expect(logo?.getAttribute('src')).toMatch(/botlegger-logo\.png$/)
  })

  function expectWyvernCrest(icon: Element | null) {
    expect(icon?.matches('svg[data-brand="wyvern"]')).toBe(true)
    const path = icon?.querySelector('path')
    expect(path?.getAttribute('fill')).toBe('currentColor')
    expect(path?.getAttribute('fill-rule')).toBe('evenodd')
    expect(path?.getAttribute('d')).toBe(
      'M39 7L77 20L93 57L112 34L131 57L147 20L185 7L145 85L112 105L79 85ZM91 76L112 90L133 76L112 63Z',
    )
  }

  it('uses the same Wyvern crest in the top bar', () => {
    act(() => {
      root.render(
        <MemoryRouter>
          <SiteTopBar />
        </MemoryRouter>,
      )
    })
    expectWyvernCrest(container.querySelector('.site-top-bar a[aria-label="Wyvern Systems"] svg'))
  })

  it('puts the destination brand logo in front of the button label', () => {
    renderCard({
      item: item({
        showDemo: true,
        demoUrl: 'https://ronpicard.github.io/x/',
        showCode: true,
        repoUrl: 'https://github.com/wyvernsystems/x',
        releasesUrl: 'https://github.com/wyvernsystems/x/releases/latest',
        videoUrl: 'https://www.youtube.com/watch?v=abc',
        extraLinks: [
          { label: 'VS Code Marketplace', href: 'https://marketplace.visualstudio.com/items?itemName=A.x', articleStyle: false },
          { label: 'Open VSX Registry', href: 'https://open-vsx.org/extension/A/x', articleStyle: false },
          { label: 'Wyvern Systems', href: 'https://wyvernsystems.com/', articleStyle: false },
          { label: 'Paper', href: 'resources/e55c259979a696.pdf', articleStyle: false },
          { label: 'Play on WebSim.AI', href: 'https://websim.ai/@ronpicard/x', articleStyle: false },
        ],
      }),
    })
    const logoFor = (text: string) => {
      const a = Array.from(container.querySelectorAll('.project-card__actions a')).find(
        (el) => el.textContent === text,
      )
      return a?.firstElementChild ?? null
    }
    const fills = (el: Element | null) =>
      Array.from(el?.querySelectorAll('path') ?? []).map((p) => p.getAttribute('fill'))

    for (const name of ['Demo', 'Code', 'Releases']) {
      expect(logoFor(name)?.querySelector('img')?.getAttribute('src')).toMatch(
        /\/social\/github-invertocat-white\.svg$/,
      )
      expect(logoFor(name)?.querySelector('source')?.getAttribute('srcset')).toMatch(
        /\/social\/github-invertocat-black\.svg$/,
      )
    }
    expect(fills(logoFor('VS Code Marketplace'))).toContain('#007ACC')
    expect(fills(logoFor('Open VSX Registry'))).toEqual(['#c160ef', '#a60ee5'])
    expectWyvernCrest(logoFor('Wyvern Systems'))
    expect(fills(logoFor('YouTube')?.querySelector('svg') ?? null)).toEqual(['#ff0000', '#fff'])
    expect(fills(logoFor('Paper'))[0]).toBe('#e2231a')
    expect(logoFor('Play on WebSim.AI')).toBeNull()
  })

  it('omits the Releases button when releasesUrl is missing or not a GitHub releases page', () => {
    renderCard({ item: item({ showCode: true, repoUrl: 'https://github.com/ronpicard/x' }) })
    expect(links().map((l) => l.text)).toEqual(['Code'])

    renderCard({ item: item({ releasesUrl: 'https://example.com/releases/latest' }) })
    expect(links()).toEqual([])
  })
})

describe('ProjectCard indexable text', () => {
  it('renders the summary under the title when present', () => {
    renderCard({ item: item({ summary: 'A short plain-text excerpt.' }) })
    const summary = container.querySelector('.project-card__summary')
    expect(summary?.tagName).toBe('P')
    expect(summary?.textContent).toBe('A short plain-text excerpt.')
    expect(summary?.previousElementSibling?.className).toBe('project-card__title')
  })

  it('omits the summary element when there is none', () => {
    renderCard({ item: item({ summary: null }) })
    expect(container.querySelector('.project-card__summary')).toBeNull()
  })

  it('uses the title as the thumbnail alt text', () => {
    renderCard({ item: item({ title: 'Flight Simulator' }) })
    expect(container.querySelector('img')?.getAttribute('alt')).toBe('Flight Simulator')
  })
})

describe('ProjectCard link', () => {
  it('points the overlay link at the trailing-slash post URL', () => {
    renderCard({ item: item({ slug: 'demo' }) })
    const link = container.querySelector('.project-card__overlay-link')
    expect(link?.getAttribute('href')).toBe('/blog/demo/')
  })
})

describe('ProjectCard background video', () => {
  const tour = { src: 'https://botlegger.com/video/hero_dark.mp4', poster: 'resources/tour.webp', label: 'A tour' }

  it('plays the post video behind the card in place of its picture', () => {
    const img = renderCard({ item: item({ backgroundVideo: tour }), featured: true })
    expect(img).toBeNull()
    const video = container.querySelector('.project-card__media video')
    expect(video?.getAttribute('poster')).toMatch(/\/resources\/tour\.webp$/)
    expect(video?.getAttribute('aria-label')).toBe('A tour')
    expect(video?.querySelector('source')?.getAttribute('src')).toBe(tour.src)
  })

  it('falls back to the picture when the video URL is not allowed', () => {
    const img = renderCard({ item: item({ backgroundVideo: { ...tour, src: 'https://evil.example/x.mp4' } }) })
    expect(container.querySelector('video')).toBeNull()
    expect(img?.getAttribute('src')).toMatch(/card\.webp$/)
  })
})
