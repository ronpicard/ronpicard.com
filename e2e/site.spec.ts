import { expect, test, type Locator } from '@playwright/test'

test.describe('home', () => {
  test('loads project list and opens an article card', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: /I build software, AI systems, and things that fly/i })).toBeVisible()
    const list = page.locator('.project-list').first()
    await expect(list.locator('.project-card').first()).toBeVisible()

    await page.getByRole('link', { name: /Open Periodic Table Element Visualizer/i }).click()
    await expect(page).toHaveURL(/\/blog\/periodic-table-element-visualizer\/?$/)
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Periodic Table/i)
  })

  test('starts articles at the top and restores the prior home position', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.goto('/')
    const cardLink = page.getByRole('link', { name: /Open Convolutional Neural Networks/i })
    await cardLink.scrollIntoViewIfNeeded()
    const previousScrollY = await page.evaluate(() => window.scrollY)
    expect(previousScrollY).toBeGreaterThan(0)

    await cardLink.click()
    await expect(page).toHaveURL(/\/blog\/convolutional-neural-networks\/?$/)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)

    await page.goBack()
    await expect(page).toHaveURL(/\/$/)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
    await expect(cardLink).toBeInViewport()

    const scrollBehavior = await page.evaluate(
      () => window.getComputedStyle(document.documentElement).scrollBehavior,
    )
    expect(scrollBehavior).toBe('auto')
  })

  test('offers a keyboard skip link on home and article pages', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: /I build software, AI systems, and things that fly/i })).toBeVisible()
    await page.keyboard.press('Tab')
    const skipLink = page.getByRole('link', { name: 'Skip to main content' })
    await expect(skipLink).toBeFocused()
    await skipLink.press('Enter')
    await expect(page.locator('#main-content')).toBeFocused()

    await page.goto('/blog/periodic-table-element-visualizer')
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Periodic Table/i)
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused()
    await page.getByRole('link', { name: 'Skip to main content' }).press('Enter')
    await expect(page.locator('#main-content')).toBeFocused()
  })

  test('links home, topic hubs, and related posts with trailing-slash URLs', async ({ page }) => {
    await page.goto('/')
    const topics = page.getByRole('navigation', { name: 'Topics' })
    await expect(topics).toBeVisible()
    await expect(topics.getByRole('link', { name: 'Aviation' })).toHaveAttribute('href', '/?view=aviation')
    await page.locator('.project-card').filter({ hasText: 'Officially a Private Pilot!' }).locator('.project-card__overlay-link').click()
    await page.locator('.article-header__topic').click()
    await expect(page).toHaveURL(/\/topics\/aviation\/$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Aviation & Hobbies' })).toBeVisible()
    await expect(page).toHaveTitle('Aviation & Hobbies | Ron Picard')
    await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://ronpicard.com/topics/aviation/',
    )

    await page.locator('.project-card').filter({ hasText: 'Officially a Private Pilot!' }).locator('.project-card__overlay-link').click()
    await expect(page).toHaveURL(/\/blog\/officially-a-private-pilot\/$/)
    const related = page.getByRole('region', { name: 'More in Aviation & Hobbies' })
    await expect(related.getByRole('link')).toHaveCount(4)
    for (const href of await related.getByRole('link').evaluateAll((els) => els.map((el) => el.getAttribute('href')))) {
      expect(href).toMatch(/^\/(blog|topics)\/[a-z0-9-]+\/$/)
    }
    await expect(page.getByRole('link', { name: 'Aviation & Hobbies', exact: true })).toHaveAttribute(
      'href',
      '/topics/aviation/',
    )
  })

  test('shows AI Chess demo and code actions on its card and article', async ({ page }) => {
    await page.goto('/')
    const card = page.locator('.project-card').filter({ hasText: 'AI Chess Web App V2' })
    await expect(card.getByRole('link', { name: 'Demo' })).toBeVisible()
    await expect(card.getByRole('link', { name: 'Code' })).toBeVisible()

    await card.locator('.project-card__overlay-link').click()
    const actions = page.locator('.article-actions--primary')
    await expect(actions.getByRole('link', { name: 'Demo' })).toHaveAttribute(
      'href',
      'https://ronpicard.github.io/chess-web-app/',
    )
    await expect(actions.getByRole('link', { name: 'Code' })).toBeVisible()
    await expect(actions.getByRole('link', { name: /Try on github/i })).toHaveCount(0)
  })

  test('shows a Releases action next to Code for posts whose repo publishes releases', async ({
    page,
  }) => {
    await page.goto('/')
    const releases = 'https://github.com/ronpicard/clamav-antivirus-ui/releases/latest'
    const card = page.locator('.project-card').filter({ hasText: 'ClamAV Control' })
    await expect(card.getByRole('link', { name: 'Code' })).toBeVisible()
    await expect(card.getByRole('link', { name: 'Releases' })).toHaveAttribute('href', releases)

    const chess = page.locator('.project-card').filter({ hasText: 'AI Chess Web App V2' })
    await expect(chess.getByRole('link', { name: 'Releases' })).toHaveCount(0)

    await card.locator('.project-card__overlay-link').click()
    const actions = page.locator('.article-actions--primary')
    await expect(actions.getByRole('link', { name: 'Releases' })).toHaveAttribute('href', releases)
  })

  test('shows the upcoming Bot Legger tour without download links', async ({ page }) => {
    await page.goto('/')
    const card = page.locator('.project-card--featured')
    await expect(page.locator('.project-list__item').first()).toHaveClass(/project-list__item--pinned/)
    await expect(card.getByRole('heading', { level: 2 })).toHaveText('Bot Legger™: AI agents that work for you 24/7, coming soon')
    const featureActions = card.locator('.feature-actions')
    await expect(featureActions.getByRole('link')).toHaveCount(1)
    await expect(card.locator('a[href*="botlegger-releases"]')).toHaveCount(0)
    const learnMore = featureActions.getByRole('link', { name: 'Learn more →' })
    await expect(learnMore).toHaveAttribute('href', '/blog/bot-legger-your-own-team-of-ai-bots/')
    await expect(card.locator('video.background-video source')).toHaveAttribute('src', 'https://botlegger.com/video/hero_dark.mp4')
    await expect(card.locator('.project-card__media img')).toHaveCount(0)
    await expect(card.getByRole('button', { name: 'Pause the background video' })).toBeVisible()
    await learnMore.click()
    const actions = page.locator('.article-actions--primary a')
    await expect(actions.first()).toHaveText('Bot Legger')
    await expect(actions.first()).toHaveAttribute('href', 'https://botlegger.com/')
    // Coming soon: no Releases button and no download link until Bot Legger launches.
    await expect(actions.nth(1)).toHaveText('Wyvern Systems')
    await expect(page.locator('a[href*="botlegger-releases"]')).toHaveCount(0)
    const header = page.locator('.article-header--video')
    await expect(header.locator('.article-header__title')).toContainText('Bot Legger™: Your Own Team of AI Bots')
    const video = header.locator('video.background-video')
    await expect(video).toHaveAttribute('poster', /botlegger-tour-2026-11-20\.webp$/)
    await expect(video.locator('source')).toHaveAttribute('src', 'https://botlegger.com/video/hero_dark.mp4')
    await expect(page.locator('.article-picture')).toHaveCount(0)
    const toggle = header.getByRole('button', { name: 'Pause the background video' })
    await toggle.click()
    await expect(header.getByRole('button', { name: 'Play the background video' })).toHaveAttribute('aria-pressed', 'true')
  })

  test('opens About and offers theme and RSS controls', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/')
    const menu = page.getByRole('button', { name: 'Open navigation' })
    if ((page.viewportSize()?.width ?? 0) <= 896) await menu.click()
    const nav = page.getByRole('navigation', { name: 'Site and social' })
    const crest = nav.getByRole('link', { name: 'Wyvern Systems', exact: true }).locator('svg[data-brand="wyvern"]')
    await expect(crest).toBeVisible()
    await expect(crest.locator('path')).toHaveAttribute('fill', 'currentColor')
    await expect.poll(() => crest.locator('path').evaluate((path: SVGPathElement) => path.getTotalLength())).toBeGreaterThan(0)
    for (const name of ['Wyvern Systems on GitHub', 'Bot Legger']) {
      const icon = nav.getByRole('link', { name, exact: true }).locator('img')
      await expect(icon).toBeVisible()
      await expect.poll(() => icon.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
    }
    await nav.getByRole('link', { name: 'About', exact: true }).click()
    await expect(page).toHaveURL(/\/about\/$/)
    await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toContainText('Ron Picard')
    await expect(page.locator('main img')).toHaveCount(0)
    await expect(page.getByRole('contentinfo').getByRole('link', { name: 'RSS' })).toHaveAttribute(
      'href',
      /\/feed\.xml$/,
    )

    const lightTheme = page.getByRole('button', { name: 'Switch to dark theme' })
    if (!(await lightTheme.isVisible())) await menu.click()
    await lightTheme.click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)')
    await page.getByRole('button', { name: 'Switch to light theme' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  })

  test('shows only the Bot Legger tour poster under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/blog/botlegger/')
    const header = page.locator('.article-header--video')
    await expect(header.locator('video.background-video')).toHaveAttribute('poster', /botlegger-tour-2026-11-20\.webp$/)
    await expect(header.getByRole('button')).toHaveCount(0)
  })
})

/** WCAG relative luminance of a computed `rgb(...)` / `rgba(...)` colour. */
function luminance(css: string): number {
  const [r, g, b] = (css.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => {
    const c = Number(v) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** An element's text colour and the first opaque background behind it. */
function textAndBackground(locator: Locator) {
  return locator.evaluate((el) => {
    let node: Element | null = el
    let background = ''
    while (node && !background) {
      const bg = getComputedStyle(node).backgroundColor
      const alpha = bg.startsWith('rgba') ? Number(bg.split(',')[3].replace(')', '')) : 1
      if (alpha === 1) background = bg
      node = node.parentElement
    }
    return { text: getComputedStyle(el).color, background }
  })
}

test.describe('colour scheme: light', () => {
  test.use({ colorScheme: 'light' })

  test('switches the page to light surfaces with a readable teal accent', async ({ page }) => {
    await page.goto('/')
    const body = page.locator('body')
    await expect(body).toHaveCSS('background-color', 'rgb(255, 255, 255)')
    await expect(body).toHaveCSS('color', 'rgb(23, 23, 23)')

    const intro = await textAndBackground(page.locator('.home-intro__link').first())
    expect(contrast(intro.text, intro.background)).toBeGreaterThanOrEqual(4.5)
    const readMore = await textAndBackground(
      page.locator('.project-card:not(.project-card--featured) .project-card__link').first(),
    )
    expect(contrast(readMore.text, readMore.background)).toBeGreaterThanOrEqual(4.5)

    const github = page.locator('.site-top-bar a[aria-label="GitHub"] img')
    await expect.poll(() => github.evaluate((img: HTMLImageElement) => img.currentSrc)).toMatch(
      /github-invertocat-black\.svg$/,
    )
  })

  test('keeps featured and article text readable beside the media', async ({ page }) => {
    await page.goto('/')
    for (const selector of ['.pinned-feature__title', '.feature-summary']) {
      const { text, background } = await textAndBackground(page.locator(selector))
      expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5)
    }

    await page.goto('/blog/botlegger/')
    for (const selector of ['.article-header__title', '.article-back']) {
      const { text, background } = await textAndBackground(page.locator('.article-header--video').locator(selector))
      expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5)
    }
  })

  test('shows uncropped videos in 16:9 frames separate from their text', async ({ page }) => {
    async function mediaBox(media: Locator) {
      await expect(media.locator('video')).toHaveCSS('object-fit', 'contain')
      const box = (await media.boundingBox())!
      expect(box.width / box.height).toBeCloseTo(16 / 9, 1)
      return box
    }

    for (const width of [1280, 375]) {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/')
      const featured = page.locator('.project-card--featured')
      const featureMedia = await mediaBox(featured.locator('.project-card__media'))
      const copy = (await featured.locator('.feature-copy').boundingBox())!
      if (width > 896) {
        expect(copy.x + copy.width).toBeLessThanOrEqual(featureMedia.x + 1)
      } else {
        expect(copy.y + copy.height).toBeLessThanOrEqual(featureMedia.y + 1)
      }

      await page.goto('/blog/botlegger/')
      const header = page.locator('.article-header--video')
      const articleMedia = await mediaBox(header.locator('.article-header__media'))
      const text = (await header.locator('.article-header__text').boundingBox())!
      expect(text.y + text.height).toBeLessThanOrEqual(articleMedia.y + 1)
    }
  })
})

test.describe('colour scheme: dark', () => {
  test.use({ colorScheme: 'dark' })

  test('keeps the black page, light text, bright teal and white GitHub mark', async ({ page }) => {
    await page.goto('/')
    const body = page.locator('body')
    await expect(body).toHaveCSS('background-color', 'rgb(0, 0, 0)')
    await expect(body).toHaveCSS('color', 'rgb(250, 250, 250)')
    await expect(page.locator('.home-intro__link').first()).toHaveCSS('color', 'rgb(0, 255, 200)')
    const github = page.locator('.site-top-bar a[aria-label="GitHub"] img')
    await expect.poll(() => github.evaluate((img: HTMLImageElement) => img.currentSrc)).toMatch(
      /github-invertocat-white\.svg$/,
    )
  })
})

test.describe('seo head', () => {
  const countHead = (page: import('@playwright/test').Page) =>
    page.evaluate(() => {
      const count = (selector: string) => document.head.querySelectorAll(selector).length
      return {
        title: count('title'),
        description: count('meta[name="description"]'),
        canonical: count('link[rel="canonical"]'),
        ogTitle: count('meta[property="og:title"]'),
        jsonLd: count('script[type="application/ld+json"]'),
        h1: document.querySelectorAll('h1').length,
      }
    })
  const once = { title: 1, description: 1, canonical: 1, ogTitle: 1, jsonLd: 1, h1: 1 }

  test('keeps one set of SEO tags and one h1 across client navigation', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/^Ron Picard/)
    expect(await countHead(page)).toEqual(once)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://ronpicard.com/')

    await page.getByRole('link', { name: /Open Periodic Table Element Visualizer/i }).click()
    await expect(page).toHaveTitle('Interactive Periodic Table with 3D Atom Models | Ron Picard')
    expect(await countHead(page)).toEqual(once)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://ronpicard.com/blog/periodic-table-element-visualizer/',
    )
    const jsonLd = await page.locator('script[type="application/ld+json"]').textContent()
    expect(jsonLd).toContain('"BlogPosting"')
    await expect(page.locator('main article h1')).toBeVisible()
  })
})

test.describe('search', () => {
  test('lists matches in a dropdown off the home page, with arrow selection and Enter', async ({
    page,
  }) => {
    await page.goto('/topics/software-and-tools/')
    const input = page.getByRole('combobox', { name: 'Search articles' })
    // Phones show the box only after tapping the search icon.
    const toggle = page.getByRole('button', { name: 'Search posts' })
    if (await toggle.isVisible()) await toggle.click()
    else await input.click()
    await expect(input).toBeFocused()
    await expect(input).toHaveAttribute('placeholder', 'Search')
    // Under 16px, iOS Safari zooms the page when the input gains focus.
    const fontSize = await input.evaluate((element) => {
      return Number.parseFloat(window.getComputedStyle(element).fontSize)
    })
    expect(fontSize).toBeGreaterThanOrEqual(16)
    await input.fill('ClamAV')
    const option = page.getByRole('option', { name: /ClamAV Control/i })
    await expect(option).toBeVisible()
    await page.keyboard.press('ArrowDown')
    await expect(option).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/blog\/clamav-control\/?$/)
    await expect(page.getByRole('listbox', { name: 'Matching posts' })).toHaveCount(0)
  })

  test('on the home page, the header box filters the post grid live', async ({ page }) => {
    await page.goto('/')
    const cards = page.locator('.project-list__item')
    const total = await cards.count()
    const input = page.getByRole('searchbox', { name: 'Search posts' })
    const toggle = page.getByRole('button', { name: 'Search posts' })
    if (await toggle.isVisible()) await toggle.click()
    else await input.click()
    await expect(input).toBeFocused()
    await page.keyboard.type('ClamAV')
    await expect(cards).toHaveCount(1)
    await expect(page.getByRole('status')).toHaveText(`1 of ${total} posts match “ClamAV”`)
    await expect(page).toHaveURL(/\?q=ClamAV$/)
    await expect(page.getByRole('listbox')).toHaveCount(0)
    // The phone layout must still fit without sideways scrolling.
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    )
    expect(overflow).toBe(false)
    await page.keyboard.press('Escape')
    await expect(cards).toHaveCount(total)
  })
})

test.describe('article routes', () => {
  test('starts the Pool Rooms demo through its form inside the embed', async ({ page }) => {
    // Match the game's form-based start handler without depending on its live build.
    await page.route('https://ronpicard.github.io/pool-rooms-game-web-app/', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html><body>
          <form id="start"><button type="submit">Start Exploring</button></form>
          <p id="playing" hidden>Game started</p>
          <script>
            document.querySelector('#start').addEventListener('submit', (event) => {
              event.preventDefault();
              document.querySelector('#start').hidden = true;
              document.querySelector('#playing').hidden = false;
            });
          </script>
        </body></html>`,
      }),
    )
    await page.goto('/blog/pool-rooms/')
    const guard = page.getByRole('button', { name: 'Tap to interact' })
    if (await guard.isVisible()) await guard.click()
    const demo = page.frameLocator('iframe[title="Pool Rooms demo"]')
    await demo.getByRole('button', { name: 'Start Exploring' }).click()
    await expect(demo.getByText('Game started')).toBeVisible()
  })

  test('expands article pages across most of the viewport', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/blog/periodic-table-element-visualizer')
    const width = await page.locator('.page--article').evaluate((element) => {
      return element.getBoundingClientRect().width
    })
    expect(width).toBeGreaterThan(1440 * 0.9)
    expect(width).toBeLessThan(1440)
    await expect(page.locator('.article-prose')).toBeVisible()
    expect((await page.locator('.article-prose').boundingBox())!.width).toBeLessThanOrEqual(736)
  })

  test('keeps the home catalog and demo embeds usable on a phone viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: /I build software, AI systems, and things that fly/i })).toBeVisible()
    const homeOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth - window.innerWidth
    })
    expect(homeOverflow).toBeLessThanOrEqual(1)

    await page.goto('/blog/periodic-table-element-visualizer')
    const frame = page.locator('.embed-frame--demo').first()
    await expect(frame).toBeVisible()
    await expect(frame.locator('iframe')).toHaveAttribute(
      'src',
      /ronpicard\.github\.io\/periodic-table-element-visualizor/,
    )

    const metrics = await frame.evaluate((element) => {
      const box = element.getBoundingClientRect()
      return {
        height: box.height,
        width: box.width,
        viewportHeight: window.innerHeight,
        pageOverflow: document.documentElement.scrollWidth - window.innerWidth,
      }
    })
    expect(metrics.width).toBeGreaterThan(300)
    expect(metrics.height).toBeGreaterThanOrEqual(metrics.viewportHeight * 0.55)
    expect(metrics.height).toBeLessThanOrEqual(metrics.viewportHeight * 0.92)
    expect(metrics.pageOverflow).toBeLessThanOrEqual(1)

    // Touch devices get a tap-to-interact guard so the iframe can't swallow
    // scroll gestures; fine pointers interact with the iframe directly.
    const touchGuard = frame.locator('.embed-frame__touch-guard')
    const isTouchOnly = await page.evaluate(() => window.matchMedia('(hover: none)').matches)
    if (isTouchOnly) {
      await expect(touchGuard).toBeVisible()
      await touchGuard.click()
      await expect(touchGuard).toBeHidden()
    } else {
      await expect(touchGuard).toBeHidden()
    }

    await page.getByRole('button', { name: /full view/i }).click()
    await expect(page.locator('.embed-frame--expanded')).toBeVisible()
    const expandedHeight = await page.locator('.embed-frame--expanded').evaluate((element) => {
      return element.getBoundingClientRect().height
    })
    expect(expandedHeight).toBeGreaterThanOrEqual(800)
    await page.getByRole('button', { name: /exit full view/i }).click()
    await expect(page.locator('.embed-frame--expanded')).toHaveCount(0)
  })

  test('renders HTML article prose', async ({ page }) => {
    await page.goto(
      '/blog/software-lessons-session-25-cursor-and-claude-agentic-coding-workflow',
    )
    const prose = page.locator('.article-prose')
    await expect(prose).toBeVisible({ timeout: 15_000 })
    await expect(prose).toContainText('Agentic programming with AI coding assistants')
    await expect(prose).toContainText('Practical patterns for LLM-assisted development')
    await expect(prose.locator('script')).toHaveCount(0)
  })

  test('redirects unknown and unsafe slugs to home', async ({ page }) => {
    await page.goto('/blog/not-a-real-slug-xyz')
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByRole('heading', { level: 1, name: /I build software, AI systems, and things that fly/i })).toBeVisible()

    await page.goto('/blog/not_a_safe_slug')
    await expect(page).toHaveURL(/\/$/)
  })

  test('redirects legacy slug to canonical title slug', async ({ page }) => {
    await page.goto('/blog/periodic-table-element-visualizer-web-app')
    await expect(page).toHaveURL(/\/blog\/periodic-table-element-visualizer\/?$/)
  })

  test('shows demo link for GitHub Pages apps', async ({ page }) => {
    await page.goto('/blog/periodic-table-element-visualizer')
    const demo = page.getByRole('link', { name: 'Demo' })
    await expect(demo).toBeVisible()
    await expect(demo).toHaveAttribute(
      'href',
      'https://ronpicard.github.io/periodic-table-element-visualizor/',
    )
    await expect(demo).toHaveAttribute('rel', /noopener/)
  })

  test('groups extra links with the primary actions above article content', async ({ page }) => {
    await page.goto('/blog/aircraft-automated-collision-avoidance')
    const actions = page.locator('.article-actions--primary')
    await expect(actions.getByRole('link', { name: 'Code' })).toBeVisible()
    await expect(actions.getByRole('link', { name: 'Paper' })).toBeVisible()
    const content = page.locator('.article-prose, .article-summary-plain')
    await expect(content).toBeVisible()
    const actionsBox = await actions.boundingBox()
    const contentBox = await content.boundingBox()
    expect(actionsBox).not.toBeNull()
    expect(contentBox).not.toBeNull()
    expect(actionsBox!.y).toBeLessThan(contentBox!.y)
  })
})

test.describe('dynamic README', () => {
  test('renders mocked README markdown as sanitized HTML', async ({ page }) => {
    await page.route('https://raw.githubusercontent.com/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/plain; charset=utf-8',
        body: '# ClamAV Control\n\n**Mocked README** body for e2e.\n\n<script>alert(1)</script>\n',
      })
    })

    await page.goto('/blog/clamav-control')
    await expect(page.locator('.article-readme-dynamic .article-prose')).toBeVisible({
      timeout: 15_000,
    })
    await expect(page.locator('.article-prose')).toContainText('Mocked README')
    await expect(page.locator('.article-prose script')).toHaveCount(0)
  })

  test('renders the local snapshot when the live README fetch fails', async ({ page }) => {
    await page.route('https://raw.githubusercontent.com/**', async (route) => {
      await route.fulfill({ status: 500, body: 'fail' })
    })
    await page.route('**/readme-snapshots/*.md', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/markdown; charset=utf-8',
        body: '# ClamAV Control\n\n**Snapshot README** body for e2e.\n',
      })
    })

    await page.goto('/blog/clamav-control')
    await expect(page.locator('.article-readme-dynamic .article-prose')).toBeVisible({
      timeout: 15_000,
    })
    await expect(page.locator('.article-prose')).toContainText('Snapshot README')
  })

  test('shows error fallback when both README fetch and snapshot fail', async ({ page }) => {
    await page.route('https://raw.githubusercontent.com/**', async (route) => {
      await route.fulfill({ status: 500, body: 'fail' })
    })
    await page.route('**/readme-snapshots/*.md', async (route) => {
      await route.fulfill({ status: 404, body: 'missing' })
    })

    await page.goto('/blog/clamav-control')
    await expect(page.getByText('Could not load the README from GitHub.')).toBeVisible({
      timeout: 15_000,
    })
    await expect(page.getByRole('link', { name: 'Open it on GitHub' })).toHaveAttribute(
      'href',
      /github\.com/,
    )
  })
})
