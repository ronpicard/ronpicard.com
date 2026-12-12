import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Seo } from '../components/Seo'
import { SiteFooter } from '../components/SiteFooter'
import { SiteTopBar } from '../components/SiteTopBar'
import { SOCIAL } from '../config/site'
import { SEARCH_PARAM } from '../components/SiteSearch'
import { articles, getArticleTitleList, ProjectCard } from '../features/articles'
import { getViteBasePath } from '../lib/assetUrl'
import { useSearchIndex } from '../lib/searchIndex'
import { normalizeSearchQuery, searchArticles } from '../lib/siteSearchQuery'
import { ARTICLE_TOPICS, isArticleTopicSlug, type ArticleTopicSlug } from '../../shared/articleTopics'
import { homeSeoInput } from '../../shared/seoHead'

const list = getArticleTitleList()
const pinned = list.filter((item) => item.pinned)

const LESSONS = 'software-engineering-lessons'
const TOPIC_LABELS: Record<ArticleTopicSlug, string> = {
  'web-apps-and-games': 'Apps & games',
  'software-and-tools': 'Software',
  [LESSONS]: 'Lessons',
  'ai-and-machine-learning': 'AI & ML',
  'formal-methods-and-research': 'Research',
  aviation: 'Aviation',
}

const CATALOG_VIEWS = [
  { view: null, label: 'All work' },
  { view: 'projects', label: 'Projects' },
  { view: 'articles', label: 'Latest articles' },
  { view: LESSONS, label: 'Engineering lessons' },
]

/** Cards likely in the first viewport (grid is 1–3 columns) load eagerly. */
const PRIORITY_CARD_COUNT = 4

export default function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  // The header search box writes the query; the grid follows it.
  const query = searchParams.get(SEARCH_PARAM) ?? ''
  const filtering = normalizeSearchQuery(query) !== ''
  const viewParam = searchParams.get('view')
  const view = viewParam === 'projects' || viewParam === 'articles' || isArticleTopicSlug(viewParam)
    ? viewParam
    : null
  const isHome = !filtering && !view

  // Match against the full summaries, as the header search does; the card list truncates them.
  const bodies = useSearchIndex(filtering)
  const shown = useMemo(() => {
    if (filtering) {
      // Search results put title and summary matches before posts that only mention the query.
      const bySlug = new Map(list.map((item) => [item.slug, item]))
      return searchArticles(query, articles, bodies).flatMap((article) => bySlug.get(article.slug) ?? [])
    }
    if (view === 'projects') {
      return list.filter((item) => item.pinned || item.kind === 'app' || item.kind === 'software')
    }
    if (view === 'articles') return list.filter((item) => !item.pinned && item.kind === 'post')
    if (view) return list.filter((item) => item.topic === view)
    return list.filter((item) => !item.pinned)
  }, [query, filtering, bodies, view])

  function showAll() {
    setSearchParams(
      (params) => {
        const updated = new URLSearchParams(params)
        updated.delete(SEARCH_PARAM)
        updated.delete('view')
        return updated
      },
      { replace: true, preventScrollReset: true },
    )
  }

  const catalogTitle = CATALOG_VIEWS.find((entry) => entry.view === view)?.label
    ?? (isArticleTopicSlug(view) ? TOPIC_LABELS[view] : undefined)

  return (
    <div className="page page--home">
      <Seo input={homeSeoInput()} />

      <SiteTopBar />
      {isHome ? (
        <section className="intro">
          <div>
            <h1>I build software, AI systems, and <em>things that fly.</em></h1>
            <p className="home-intro">
              I&apos;m Ron Picard, founder of{' '}
              <a className="home-intro__link" href={SOCIAL.botlegger} target="_blank" rel="noopener noreferrer">
                Bot Legger
              </a>
              . I share the projects I build, the engineering lessons I learn, and my adventures in aviation.
            </p>
            <div className="intro-actions">
              <Link to="/?view=projects" className="solid-link">Explore projects →</Link>
              <Link to="/?view=articles">Read articles</Link>
              <Link to="/about/">About me</Link>
            </div>
          </div>
          <img className="aircraft" alt="" fetchPriority="high" src={`${getViteBasePath()}/cessna.webp`} />
        </section>
      ) : null}

      <main id="main-content" className="main" tabIndex={-1}>
        {isHome && pinned.length > 0 ? (
          <ul className="project-list" role="list">
            {pinned.map((item, index) => (
              <li key={item.slug} className="project-list__item project-list__item--pinned">
                <ProjectCard item={item} priority={index < PRIORITY_CARD_COUNT} featured />
              </li>
            ))}
          </ul>
        ) : null}

        <div className="catalog-bar">
          {isHome ? <h2>Latest work</h2> : <h1>{filtering ? 'Search results' : catalogTitle}</h1>}
          <nav aria-label="Topics">
            <Link to="/" aria-current={isHome ? 'page' : undefined}>All</Link>
            {ARTICLE_TOPICS.map(({ slug }) => (
              <Link key={slug} to={`/?view=${slug}`} aria-current={!filtering && view === slug ? 'page' : undefined}>
                {TOPIC_LABELS[slug]}
              </Link>
            ))}
          </nav>
        </div>

        {!isHome ? (
          <nav className="catalog-views" aria-label="Work views">
            {CATALOG_VIEWS.map(({ view: destination, label }) => (
              <Link
                key={label}
                to={destination ? `/?view=${destination}` : '/'}
                aria-current={!filtering && view === destination ? 'page' : undefined}
              >
                {label}
              </Link>
            ))}
          </nav>
        ) : null}

        <p className="post-filter__status" role="status">
          {filtering ? `${shown.length} of ${list.length} posts match “${query.trim()}”` : ''}
        </p>
        {filtering && shown.length === 0 ? (
          <p className="post-filter__empty">
            No posts match that.{' '}
            <button type="button" className="post-filter__clear" onClick={showAll}>
              Show all posts
            </button>
          </p>
        ) : null}
        <ul className="project-list" role="list">
          {shown.map((item, index) => (
            <li key={item.slug} className="project-list__item">
              <ProjectCard item={item} priority={index + (isHome ? pinned.length : 0) < PRIORITY_CARD_COUNT} />
            </li>
          ))}
        </ul>
      </main>

      <SiteFooter />
    </div>
  )
}
