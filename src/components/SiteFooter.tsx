import { Link } from 'react-router-dom'
import { SOCIAL } from '../config/site'
import { getViteBasePath } from '../lib/assetUrl'

export function SiteFooter() {
  return (
    <footer className="footer">
      <Link to="/">Ron Picard</Link>
      <Link to="/about/">About</Link>
      <a href={SOCIAL.linkedin}>Contact on LinkedIn</a>
      <a href={SOCIAL.github}>GitHub</a>
      <a href={SOCIAL.wyvern}>Wyvern Systems</a>
      <a href={SOCIAL.wyvernGithub}>Wyvern on GitHub</a>
      <a href={SOCIAL.botlegger}>Bot Legger</a>
      <a href={import.meta.env.DEV ? 'https://ronpicard.com/feed.xml' : `${getViteBasePath()}/feed.xml`}>RSS</a>
      <a href="https://github.com/ronpicard/ronpicard.com">Site source</a>
    </footer>
  )
}
