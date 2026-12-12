import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { SOCIAL } from '../config/site'
import { BotleggerIcon, GitHubIcon, LinkedInIcon, WyvernIcon } from './BrandIcons'
import { SiteSearch } from './SiteSearch'

/** The rp monogram: a lowercase r whose arm runs into the p's stem and bowl. */
function BrandMark() {
  return (
    <svg
      className="site-top-bar__mark"
      viewBox="8 10 48 50"
      fill="none"
      stroke="currentColor"
      strokeWidth="7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M16 47V29a10 10 0 0 1 10-10h7M33 19v34M33 19h6a10 10 0 0 1 0 20h-6" />
    </svg>
  )
}

const BRAND_NAME = 'Ron Picard'

/** The name types out once per page load; later in-app navigations show it already typed. */
let brandTyped = false

export function SiteTopBar() {
  const location = useLocation()
  const navId = useId()
  const menuButton = useRef<HTMLButtonElement>(null)
  const [typing] = useState(() => !brandTyped)
  const [menuOpen, setMenuOpen] = useState(false)
  const [dark, setDark] = useState(false)
  useEffect(() => {
    brandTyped = true
    const preferredDark = window.matchMedia?.('(prefers-color-scheme: dark)')
    const syncTheme = () => {
      const theme = document.documentElement.dataset.theme
      setDark(theme ? theme === 'dark' : preferredDark?.matches === true)
    }
    syncTheme()
    preferredDark?.addEventListener('change', syncTheme)
    return () => preferredDark?.removeEventListener('change', syncTheme)
  }, [])
  useEffect(() => {
    setMenuOpen(false)
  }, [location])

  useEffect(() => {
    if (!menuOpen) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        setMenuOpen(false)
        menuButton.current?.focus()
      }
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [menuOpen])

  return (
    <div className="site-top-bar">
      <Link
        className={`site-top-bar__brand${typing ? ' site-top-bar__brand--typing' : ''}`}
        to="/"
        aria-label={BRAND_NAME}
      >
        <BrandMark />
        <span className="site-top-bar__name" aria-hidden="true">
          {[...BRAND_NAME].map((char, i) => (
            <span
              key={i}
              className="site-top-bar__char"
              style={{ '--i': i } as CSSProperties}
            >
              {char}
            </span>
          ))}
        </span>
      </Link>
      <button
        ref={menuButton}
        className="site-menu-toggle"
        type="button"
        aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
        aria-controls={navId}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen(!menuOpen)}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
          <path d={menuOpen ? 'm6 6 12 12M18 6 6 18' : 'M4 6h16M4 12h16M4 18h16'} />
        </svg>
      </button>
      <nav id={navId} className="site-top-bar__nav" aria-label="Site and social" data-open={menuOpen}>
        <div className="site-nav-links">
          <Link to="/?view=projects">Projects</Link>
          <Link to="/?view=articles">Articles</Link>
          <Link to="/about/">About</Link>
        </div>
        <SiteSearch />
        <div className="site-nav-social">
          <a
            className="site-top-bar__icon"
            href={SOCIAL.github}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            title="GitHub"
          >
            <GitHubIcon className="site-top-bar__logo" size={20} />
          </a>
          <a
            className="site-top-bar__icon"
            href={SOCIAL.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
            title="LinkedIn"
          >
            <LinkedInIcon className="site-top-bar__logo" size={20} />
          </a>
          <a
            className="site-top-bar__icon"
            href={SOCIAL.wyvern}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Wyvern Systems"
            title="Wyvern Systems"
          >
            <WyvernIcon className="site-top-bar__logo site-top-bar__wyvern" size={22} />
          </a>
          <a
            className="site-top-bar__icon"
            href={SOCIAL.wyvernGithub}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Wyvern Systems on GitHub"
            title="Wyvern Systems on GitHub"
          >
            <GitHubIcon className="site-top-bar__logo" size={20} />
          </a>
          <a
            className="site-top-bar__icon"
            href={SOCIAL.botlegger}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Bot Legger"
            title="Bot Legger"
          >
            <BotleggerIcon className="site-top-bar__logo site-top-bar__botlegger" size={22} />
          </a>
        </div>
        <button
          className="theme-toggle"
          type="button"
          aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
          onClick={() => {
            document.documentElement.dataset.theme = dark ? 'light' : 'dark'
            document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
              meta.setAttribute('content', dark ? '#ffffff' : '#000000')
            })
            setDark(!dark)
          }}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {dark ? (
              <>
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42M6.35 17.65l-1.42 1.42" />
              </>
            ) : (
              <path d="M20.8 15.1A9 9 0 0 1 8.9 3.2a9 9 0 1 0 11.9 11.9Z" />
            )}
          </svg>
        </button>
      </nav>
    </div>
  )
}
