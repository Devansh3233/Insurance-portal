import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { PRODUCT_NAME } from '../../brand'
import SiteHeader from './SiteHeader'
import SiteFooter from './SiteFooter'
import type { PublicNav } from './publicNav'
import './marketing.css'

type LegalLayoutProps = {
  nav: PublicNav
  title: string
  lastUpdated: string // e.g. 'December 5, 2026'
  intro: ReactNode
  children: ReactNode
}

// The shared frame of the Privacy Policy and Terms of Service pages:
// same header and footer as the landing page, with a readable text column.
function LegalLayout({ nav, title, lastUpdated, intro, children }: LegalLayoutProps) {
  // Browser tab title for this page, put back when leaving it.
  useEffect(() => {
    const previous = document.title
    document.title = `${title} – ${PRODUCT_NAME}`
    window.scrollTo(0, 0)
    return () => {
      document.title = previous
    }
  }, [title])

  return (
    <div className="mk-site">
      <a href="#main" className="mk-skip-link">
        Skip to content
      </a>
      <SiteHeader nav={nav} onLandingPage={false} />

      <main id="main" className="mk-legal">
        <div className="mk-legal-hero">
          <div className="mk-container mk-legal-narrow">
            <p className="mk-eyebrow">Legal</p>
            <h1 className="mk-h2">{title}</h1>
            <p className="mk-legal-updated">Last updated: {lastUpdated}</p>
            <div className="mk-lead">{intro}</div>
          </div>
        </div>
        <article className="mk-container mk-legal-narrow mk-legal-body">{children}</article>
      </main>

      <SiteFooter nav={nav} onLandingPage={false} />
    </div>
  )
}

export default LegalLayout
