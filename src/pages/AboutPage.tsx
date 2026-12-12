import { Link } from 'react-router-dom'
import { aboutSeoInput } from '../../shared/seoHead'
import { Seo } from '../components/Seo'
import { SiteFooter } from '../components/SiteFooter'
import { SiteTopBar } from '../components/SiteTopBar'
import { SOCIAL } from '../config/site'

export default function AboutPage() {
  return (
    <div className="page page--home">
      <Seo input={aboutSeoInput()} />
      <SiteTopBar />
      <main className="about" id="main-content" tabIndex={-1}>
        <p className="pinned-feature__eyebrow">About me</p>
        <h1>I’m Ron Picard.</h1>
        <p>I’m a software engineer, private pilot, and founder of <a href={SOCIAL.botlegger}>Bot Legger</a>,
          a desktop app that lets you run your own team of AI agents.</p>
        <p>Two ways to get to know me are to <Link to="/blog/flight-simulator/">fly my browser simulator</Link> or
          read <Link to="/topics/aviation/">my flight logs</Link>. I’ve written about my first solo,
          earning my private pilot certificate, and flying a twin-engine Beechcraft.</p>
        <p>I also teach a free <Link to="/topics/software-engineering-lessons/">software engineering series</Link>.
          It starts with the components inside a computer and works up to writing code with AI agents.</p>
        <div className="intro-actions">
          <a className="solid-link" href={SOCIAL.linkedin}>Contact me on LinkedIn ↗</a>
          <a href={SOCIAL.github}>GitHub ↗</a>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
