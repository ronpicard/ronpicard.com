import { useState } from 'react'
import { preload } from 'react-dom'
import { Link } from 'react-router-dom'
import type { ArticleExtraLink, ArticleKind } from '../data/articles'
import {
  articleKindBadgeClass,
  articleKindLabel,
  formatArticleDate,
} from '../lib/articleDisplay'
import { resolveAssetUrl, resolveThumbAssetUrl } from '../lib/assetUrl'
import { linkBrandForHref } from '../lib/linkBrand'
import { BackgroundVideo } from './BackgroundVideo'
import { GitHubIcon, LinkBrandIcon, YouTubeIcon } from './BrandIcons'
import { articlePath } from '../../shared/siteArticlesRouting'
import {
  safeArticleLinkHref,
  safeArticleVideoUrl,
  safeDemoUrl,
  safeGithubReleasesUrl,
  safeGithubRepoUrl,
  safeHttpUrl,
} from '../lib/safeUrls'

export type ProjectListItem = {
  slug: string
  title: string
  date: string
  kind: ArticleKind
  /** Plain-text excerpt shown under the title. */
  summary: string | null
  imageUrl: string | null
  showDemo: boolean
  showCode: boolean
  demoUrl: string | null
  repoUrl: string | null
  /** Latest GitHub release page, for repos that publish releases. */
  releasesUrl: string | null
  videoUrl: string | null
  /** The post's own video (`video` in its row), played muted behind the card instead of its picture. */
  backgroundVideo?: { src: string; poster: string; label: string } | null
  /** Extra link buttons, the same ones the article page shows. */
  extraLinks: ArticleExtraLink[]
  /** Featured on the home page as a large card. */
  pinned?: boolean
  /** Headline above a pinned card. */
  pinnedTitle?: string | null
}

function renderExtraLink(link: ArticleExtraLink) {
  const href = safeArticleLinkHref(link.href, resolveAssetUrl)
  if (!href) return null
  return (
    <a
      key={`${link.href}:${link.label}`}
      className={
        link.articleStyle
          ? 'project-card__btn project-card__btn--article'
          : 'project-card__btn project-card__btn--code'
      }
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      <LinkBrandIcon className="btn-logo" href={href} size={14} />
      {link.label.length > 22 ? `${link.label.slice(0, 20)}…` : link.label}
    </a>
  )
}

type Props = {
  item: ProjectListItem
  /** Above the fold: load eagerly at high priority instead of lazily. */
  priority?: boolean
  /** Large, full-width layout for a pinned post, using the full-size image. */
  featured?: boolean
}

export function ProjectCard({ item, priority = false, featured = false }: Props) {
  const fullSrc = resolveAssetUrl(item.imageUrl)
  const [thumbFailed, setThumbFailed] = useState(false)
  // The big featured card shows the full-size image; small cards use the generated thumbnail.
  const generatedThumb = thumbFailed || featured ? null : resolveThumbAssetUrl(item.imageUrl)
  const thumbSrc = generatedThumb ?? fullSrc
  if (priority && thumbSrc) {
    preload(thumbSrc, { as: 'image', fetchPriority: 'high' })
  }
  const demoHref = item.showDemo && item.demoUrl ? safeDemoUrl(item.demoUrl) : null
  const repoHref = item.showCode && item.repoUrl ? safeGithubRepoUrl(item.repoUrl) : null
  const releasesHref = safeGithubReleasesUrl(item.releasesUrl)
  const videoHref = item.videoUrl ? safeHttpUrl(item.videoUrl) : null
  const backgroundSrc = safeArticleVideoUrl(item.backgroundVideo?.src)
  const to = articlePath(item.slug)
  const leadLink = featured ? item.extraLinks.find((link) => link.lead) : undefined
  const leadHref = leadLink ? safeArticleLinkHref(leadLink.href, resolveAssetUrl) : null
  const isBotLegger = leadHref && linkBrandForHref(leadHref) === 'botlegger'

  return (
    <article
      className={featured ? 'project-card project-card--featured' : 'project-card'}
      data-project={item.slug}
    >
      <Link className="project-card__overlay-link" to={to} aria-label={`Open ${item.title}`} />
      {featured ? (
        <div className="feature-copy pinned-feature__head">
          <p className="pinned-feature__eyebrow">Featured project</p>
          <h2 className="pinned-feature__title">
            {leadHref ? <LinkBrandIcon className="pinned-feature__logo" href={leadHref} size={36} /> : null}
            {item.pinnedTitle ?? item.title}
          </h2>
          <p className="feature-summary">
            {isBotLegger
              ? 'Run a team of AI agents on your own computer. They can research, write, and use your apps while your data stays on your device.'
              : item.summary}
          </p>
          <div className="feature-actions">
            {releasesHref ? (
              <a className="solid-link" href={releasesHref} target="_blank" rel="noopener noreferrer">
                <svg
                  viewBox="0 0 24 24"
                  width="18"
                  height="18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />
                </svg>
                Download free
              </a>
            ) : null}
            <Link className={releasesHref ? undefined : 'solid-link'} to={to}>Learn more →</Link>
          </div>
          {isBotLegger ? <small>macOS · Windows · Linux</small> : null}
        </div>
      ) : null}
      <div className={thumbSrc || backgroundSrc ? 'project-card__media' : 'project-card__media project-card__media--empty'}>
        {backgroundSrc && item.backgroundVideo ? (
          <BackgroundVideo
            src={backgroundSrc}
            poster={resolveAssetUrl(item.backgroundVideo.poster) ?? thumbSrc}
            label={item.backgroundVideo.label}
          />
        ) : thumbSrc ? (
          <img
            src={thumbSrc}
            alt={item.title}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            decoding="async"
            onError={generatedThumb ? () => setThumbFailed(true) : undefined}
          />
        ) : null}
      </div>
      {featured ? null : (
        <div className="project-card__body">
          <div className="project-card__meta">
            <span className={`project-card__badge ${articleKindBadgeClass(item.kind)}`}>
              {articleKindLabel(item.kind)}
            </span>
            <time dateTime={item.date}>{formatArticleDate(item.date)}</time>
          </div>
          <h2 className="project-card__title">{item.title}</h2>
          {item.summary ? <p className="project-card__summary">{item.summary}</p> : null}
          <div className="project-card__actions">
            {item.extraLinks.filter((link) => link.lead).map(renderExtraLink)}
            {demoHref ? (
              <a
                className="project-card__btn project-card__btn--code"
                href={demoHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                <GitHubIcon className="btn-logo" size={14} />
                Demo
              </a>
            ) : null}
            {repoHref ? (
              <a
                className="project-card__btn project-card__btn--code"
                href={repoHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                <GitHubIcon className="btn-logo" size={14} />
                Code
              </a>
            ) : null}
            {releasesHref ? (
              <a
                className="project-card__btn project-card__btn--code"
                href={releasesHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                <GitHubIcon className="btn-logo" size={14} />
                Releases
              </a>
            ) : null}
            {videoHref ? (
              <a
                className="project-card__btn project-card__btn--youtube"
                href={videoHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="project-card__btn__yt-icon" aria-hidden>
                  <YouTubeIcon size={16} />
                </span>
                YouTube
              </a>
            ) : null}
            {item.extraLinks.filter((link) => !link.lead).map(renderExtraLink)}
          </div>
          <span className="project-card__link" aria-hidden>
            Read more
            <span className="project-card__arrow" aria-hidden>
              →
            </span>
          </span>
        </div>
      )}
    </article>
  )
}
