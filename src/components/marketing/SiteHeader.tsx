import { useEffect, useState } from 'react'
import type { MouseEvent } from 'react'
import { PRODUCT_NAME } from '../../brand'
import { CloseIcon, MenuIcon, ShieldCheckIcon } from './Icons'
import { SECTION_LINKS } from './publicNav'
import type { PublicNav } from './publicNav'

type SiteHeaderProps = {
  nav: PublicNav
  // On the landing page the section links just scroll; elsewhere they first
  // go back to the landing page.
  onLandingPage: boolean
}

// "Log in" + "Get started", or "Go to Dashboard" for someone already logged in.
function HeaderActions({ nav }: { nav: PublicNav }) {
  if (nav.loggedIn) {
    return (
      <button type="button" className="mk-button mk-button-primary" onClick={nav.onLogIn}>
        Go to Dashboard
      </button>
    )
  }
  return (
    <>
      <button type="button" className="mk-button mk-button-outline" onClick={nav.onLogIn}>
        Log in
      </button>
      <button type="button" className="mk-button mk-button-primary" onClick={nav.onGetStarted}>
        Get started
      </button>
    </>
  )
}

// The sticky top bar of the public pages: logo, section links, Log in and
// Get started. On phones the links fold into a menu button.
function SiteHeader({ nav, onLandingPage }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  // Escape closes the phone menu.
  useEffect(() => {
    if (!menuOpen) return
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [menuOpen])

  function handleSectionClick(event: MouseEvent<HTMLAnchorElement>, sectionId: string) {
    setMenuOpen(false)
    if (!onLandingPage) {
      event.preventDefault()
      nav.onHome(sectionId)
    }
    // On the landing page the normal "#features" link scrolls by itself.
  }

  function handleLogoClick(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault()
    setMenuOpen(false)
    nav.onHome()
  }

  return (
    <header className="mk-header">
      <div className="mk-container mk-header-inner">
        <a href="/" className="mk-logo" onClick={handleLogoClick}>
          <span className="mk-logo-mark">
            <ShieldCheckIcon size={22} />
          </span>
          <span className="mk-logo-name">{PRODUCT_NAME}</span>
        </a>

        <nav className="mk-nav" aria-label="Main">
          {SECTION_LINKS.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              className="mk-nav-link"
              onClick={(event) => handleSectionClick(event, link.id)}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="mk-header-actions">
          <HeaderActions nav={nav} />
        </div>

        <button
          type="button"
          className="mk-menu-button"
          aria-expanded={menuOpen}
          aria-controls="mk-mobile-menu"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>

      {/* Phone menu */}
      {menuOpen && (
        <div id="mk-mobile-menu" className="mk-mobile-menu">
          <nav className="mk-container mk-mobile-nav" aria-label="Main (mobile)">
            {SECTION_LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                className="mk-mobile-link"
                onClick={(event) => handleSectionClick(event, link.id)}
              >
                {link.label}
              </a>
            ))}
            <div className="mk-mobile-actions">
              <HeaderActions nav={nav} />
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}

export default SiteHeader
