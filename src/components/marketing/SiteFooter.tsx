import type { MouseEvent } from 'react'
import { CONTACT_EMAIL, PRODUCT_NAME, TAGLINE } from '../../brand'
import { MailIcon, ShieldCheckIcon } from './Icons'
import type { PublicNav } from './publicNav'

type SiteFooterProps = {
  nav: PublicNav
  onLandingPage: boolean
}

// The footer of the public pages.
function SiteFooter({ nav, onLandingPage }: SiteFooterProps) {
  // Same as the header: on the landing page "#security" just scrolls.
  function handleSectionClick(event: MouseEvent<HTMLAnchorElement>, sectionId: string) {
    if (!onLandingPage) {
      event.preventDefault()
      nav.onHome(sectionId)
    }
  }

  // Real addresses (/privacy, /terms), so they can be opened in a new tab or
  // shared. A normal click is handled inside the app, without reloading.
  function handlePageClick(event: MouseEvent<HTMLAnchorElement>, open: () => void) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    open()
  }

  return (
    <footer className="mk-footer">
      <div className="mk-container mk-footer-grid">
        <div className="mk-footer-brand">
          <div className="mk-logo mk-logo-light">
            <span className="mk-logo-mark">
              <ShieldCheckIcon size={22} />
            </span>
            <span className="mk-logo-name">{PRODUCT_NAME}</span>
          </div>
          <p className="mk-footer-tagline">{TAGLINE}</p>
        </div>

        <nav className="mk-footer-links" aria-label="Footer">
          <a href="#features" onClick={(event) => handleSectionClick(event, 'features')}>
            Features
          </a>
          <a href="#security" onClick={(event) => handleSectionClick(event, 'security')}>
            Security
          </a>
          <a href="/privacy" onClick={(event) => handlePageClick(event, nav.onPrivacy)}>
            Privacy Policy
          </a>
          <a href="/terms" onClick={(event) => handlePageClick(event, nav.onTerms)}>
            Terms of Service
          </a>
        </nav>

        <div className="mk-footer-contact">
          <p className="mk-footer-heading">Contact</p>
          <a href={`mailto:${CONTACT_EMAIL}`} className="mk-footer-email">
            <MailIcon size={18} />
            {CONTACT_EMAIL}
          </a>
        </div>
      </div>

      <div className="mk-container mk-footer-legal">
        <p>
          © {new Date().getFullYear()} {PRODUCT_NAME}. Not an insurance company or broker. The AI
          assistant provides general information, not insurance or legal advice.
        </p>
      </div>
    </footer>
  )
}

export default SiteFooter
