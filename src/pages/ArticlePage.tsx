import { Link, Navigate, useParams } from 'react-router-dom'
import { ArticleNav } from '../components/ArticleNav'
import { RelatedPosts } from '../components/RelatedPosts'
import { SeriesNav, seriesPartLabel } from '../components/SeriesNav'
import { LessonOutline } from '../components/LessonOutline'
import { Seo } from '../components/Seo'
import { DynamicGithubReadme } from '../components/DynamicGithubReadme'
import { DynamicArticleBody } from '../components/DynamicArticleBody'
import { SiteTopBar } from '../components/SiteTopBar'
import { SiteFooter } from '../components/SiteFooter'
import { BackgroundVideo } from '../components/BackgroundVideo'
import {
  articleExtraLinks,
  getArticle,
  showCodeButton,
  showDemoButton,
  showReleasesButton,
  youtubeWatchUrl,
} from '../data/articles'
import { resolveAssetUrl, resolveReadmeSnapshotUrl, resolveSizedSrcSet } from '../lib/assetUrl'
import { githubBlobViewerUrlFromRawUrl } from '../../shared/githubRawContentUrls'
import { postShareImage } from '../../shared/resourceOgImages'
import { getArticleTopic, topicPath } from '../../shared/articleTopics'
import { articleSeoInput } from '../../shared/seoHead'
import { articlePath } from '../../shared/siteArticlesRouting'
import { stripTagsForMeta } from '../../shared/siteMeta'
import {
  safeArticleLinkHref,
  safeArticleVideoUrl,
  safeDemoUrl,
  safeGithubPagesUrl,
  safeGithubReadmeRawUrl,
  safeGithubReleasesUrl,
  safeGithubRepoUrl,
  safeHttpsEmbedUrl,
  safeYoutubeId,
} from '../lib/safeUrls'
import { isSafePublicSlug } from '../config/security'
import {
  articleKindBadgeClass,
  articleKindLabel,
  formatArticleDate,
} from '../lib/articleDisplay'
import { EmbedFrame } from '../components/EmbedFrame'
import { GitHubIcon, LinkBrandIcon, YouTubeIcon } from '../components/BrandIcons'

const DEFAULT_DEMO_SANDBOX =
  'allow-scripts allow-same-origin allow-pointer-lock allow-popups allow-popups-to-escape-sandbox'

function stripQuery(url: string) {
  return url.split('?')[0]
}

export default function ArticlePage() {
  const { slug } = useParams<{ slug: string }>()
  if (!isSafePublicSlug(slug)) {
    return <Navigate to="/" replace />
  }
  const article = getArticle(slug)

  if (!article) {
    return <Navigate to="/" replace />
  }

  if (slug !== article.slug) {
    return <Navigate to={articlePath(article.slug)} replace />
  }

  const cleanGithubEmbed = article.githubEmbed ? stripQuery(article.githubEmbed) : null
  const approvedEmbed = cleanGithubEmbed ? safeGithubPagesUrl(cleanGithubEmbed) : null
  const iframeSrc = approvedEmbed
    ? approvedEmbed.endsWith('/')
      ? approvedEmbed
      : `${approvedEmbed}/`
    : null
  // Pool Rooms starts through a form submit handler, which needs this permission.
  const demoSandbox = iframeSrc === 'https://ronpicard.github.io/pool-rooms-game-web-app/'
    ? `${DEFAULT_DEMO_SANDBOX} allow-forms`
    : DEFAULT_DEMO_SANDBOX

  const demoHref = safeDemoUrl(article.demoUrl)
  const repoHref = safeGithubRepoUrl(article.repoUrl)
  const hasDemo = showDemoButton(article) && !!demoHref
  const hasCode = showCodeButton(article) && !!repoHref
  const releasesHref = showReleasesButton(article) ? safeGithubReleasesUrl(article.releasesUrl) : null
  const ytId = safeYoutubeId(article.youtubeId)
  const videoUrl = youtubeWatchUrl(article.youtubeId)
  const readmeRawUrl = safeGithubReadmeRawUrl(article.readmeRawUrl)
  const otherEmbedSrc = article.otherEmbed ? safeHttpsEmbedUrl(stripQuery(article.otherEmbed)) : null
  const safeExtras = articleExtraLinks(article).flatMap((link) => {
    const href = safeArticleLinkHref(link.href, resolveAssetUrl)
    return href ? [{ link, href }] : []
  })
  const shareImage = postShareImage(article)
  const topic = getArticleTopic(article.topic)
  const videoSrc = safeArticleVideoUrl(article.video?.src)
  const videoPoster = videoSrc ? resolveAssetUrl(article.video?.poster) : null
  const deck = (article.bodyPath || readmeRawUrl) && article.summary
    ? stripTagsForMeta(article.summary)
    : null
  // Text-only posts show their picture so the page is not just a few lines of text.
  const pictureSrc =
    !iframeSrc && !ytId && !otherEmbedSrc && !readmeRawUrl && !videoSrc
      ? resolveAssetUrl(shareImage)
      : null

  const textBlock = readmeRawUrl ? (
    <DynamicGithubReadme
      rawUrl={readmeRawUrl}
      fallbackSummary={article.summary}
      viewerUrl={githubBlobViewerUrlFromRawUrl(readmeRawUrl)}
      snapshotUrl={resolveReadmeSnapshotUrl(article.slug)}
    />
  ) : article.bodyPath ? (
    <DynamicArticleBody bodyPath={article.bodyPath} fallbackSummary={article.summary} />
  ) : article.kind === 'lesson' && article.summary ? (
    <LessonOutline text={article.summary} />
  ) : article.summary ? (
    <p className="article-summary-plain">{article.summary}</p>
  ) : null

  const embedBlock = (
    <>
      {(hasDemo || hasCode || releasesHref || videoUrl || safeExtras.length > 0) && (
        <div className="article-actions article-actions--primary">
          {safeExtras
            .filter(({ link }) => link.lead)
            .map(({ link, href }) => (
              <a
                key={`${link.label}:${link.href}`}
                className="article-btn article-btn--secondary"
                href={href}
                target="_blank"
                rel="noopener noreferrer"
              >
                <LinkBrandIcon className="btn-logo" href={href} size={16} />
                {link.label}
              </a>
            ))}
          {hasDemo && demoHref ? (
            <a
              className="article-btn article-btn--secondary"
              href={demoHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              <GitHubIcon className="btn-logo" size={16} />
              Demo
            </a>
          ) : null}
          {hasCode && repoHref ? (
            <a
              className="article-btn article-btn--secondary"
              href={repoHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              <GitHubIcon className="btn-logo" size={16} />
              Code
            </a>
          ) : null}
          {releasesHref ? (
            <a
              className="article-btn article-btn--secondary"
              href={releasesHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              <GitHubIcon className="btn-logo" size={16} />
              Releases
            </a>
          ) : null}
          {videoUrl ? (
            <a
              className="article-btn article-btn--youtube"
              href={videoUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="article-btn__yt-icon" aria-hidden>
                <YouTubeIcon size={18} />
              </span>
              YouTube
            </a>
          ) : null}
          {safeExtras.filter(({ link }) => !link.lead).map(({ link, href }) => (
            <a
              key={`${link.label}:${link.href}`}
              className={
                link.articleStyle
                  ? 'project-card__btn project-card__btn--article'
                  : 'article-btn article-btn--secondary'
              }
              href={href}
              target="_blank"
              rel="noopener noreferrer"
            >
              <LinkBrandIcon className="btn-logo" href={href} size={16} />
              {link.label}
            </a>
          ))}
        </div>
      )}

      {pictureSrc ? (
        <img
          className="article-picture"
          src={pictureSrc}
          srcSet={resolveSizedSrcSet(shareImage) ?? undefined}
          sizes="(min-width: 48rem) 45rem, 100vw"
          alt={article.title}
          decoding="async"
          onError={(e) => {
            // Variants are build-time output; without them fall back to the original src.
            e.currentTarget.removeAttribute('srcset')
            e.currentTarget.removeAttribute('sizes')
          }}
        />
      ) : null}

      {iframeSrc ? (
        <EmbedFrame
          title={`${article.title} demo`}
          src={iframeSrc}
          sandbox={demoSandbox}
          allow="clipboard-write; fullscreen"
        />
      ) : null}

      {ytId ? (
        <div className="embed-frame embed-frame--video">
          <iframe
            title={`${article.title} video`}
            src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?rel=0`}
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      ) : null}

      {otherEmbedSrc ? (
        <EmbedFrame
          title={`${article.title} embed`}
          src={otherEmbedSrc}
          sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-popups allow-popups-to-escape-sandbox"
          allow="fullscreen"
        />
      ) : null}
    </>
  )

  return (
    <div className="page page--article">
      <Seo input={articleSeoInput(article)} />

      <SiteTopBar />

      <main id="main-content" className="article-main" tabIndex={-1}>
        <article>
          <header className={videoSrc ? 'article-header article-header--video' : 'article-header'}>
            <Link className="article-back" to="/">
              ← Home
            </Link>
            <div className="article-header__text">
              <h1 className="article-header__title">{article.title}</h1>
              <div className="article-header__meta">
                <span className={`project-card__badge ${articleKindBadgeClass(article.kind)}`}>
                  {articleKindLabel(article.kind)}
                </span>
                <time dateTime={article.date}>{formatArticleDate(article.date)}</time>
                {topic ? (
                  <Link className="article-header__topic" to={topicPath(topic.slug)}>
                    {topic.label}
                  </Link>
                ) : null}
                {article.series ? (
                  <span className="article-header__series">
                    {article.series.name}, {seriesPartLabel(article.series)}
                  </span>
                ) : null}
              </div>
              {deck ? <p className="article-deck">{deck}</p> : null}
            </div>
            {videoSrc ? (
              <div className="article-header__media">
                <BackgroundVideo src={videoSrc} poster={videoPoster} label={article.video?.label ?? article.title} />
              </div>
            ) : null}
          </header>

          <div className="article-body">
            {embedBlock}
            {textBlock}
          </div>

          {article.series ? <SeriesNav series={article.series} /> : null}
        </article>
      </main>

      <RelatedPosts article={article} />

      <ArticleNav article={article} />

      <SiteFooter />
    </div>
  )
}
