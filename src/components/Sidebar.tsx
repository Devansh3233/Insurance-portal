import { PRODUCT_INITIALS, PRODUCT_NAME } from '../brand'
import { useState } from 'react'
import './Sidebar.css'

// Everything the sidebar can report to App when clicked.
// 'brokers' and 'carriers' open the Contacts pop-up instead of a page.
export type NavItem =
  | 'dashboard'
  | 'policies'
  | 'add-policy'
  | 'profile'
  | 'brokers'
  | 'carriers'

type SidebarProps = {
  activeItem: NavItem
  // Tells App which section was clicked. App decides whether that page exists yet.
  onNavigate: (item: NavItem) => void
  onLogOutClick: () => void
}

// Main navigation links, in display order.
const mainLinks: { id: NavItem; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'policies', label: 'My Policies' },
  { id: 'add-policy', label: 'Add Policy' },
]

function Sidebar({ activeItem, onNavigate, onLogOutClick }: SidebarProps) {
  // Whether the Contacts dropdown is open (showing Brokers and Carriers).
  const [contactsOpen, setContactsOpen] = useState(false)

  // Builds the class for a nav button, adding "active" for the current section.
  function linkClassName(id: NavItem): string {
    return id === activeItem ? 'sidebar-link active' : 'sidebar-link'
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-logo" aria-hidden="true">
          {PRODUCT_INITIALS}
        </div>
        <span className="sidebar-brand-name">{PRODUCT_NAME}</span>
      </div>

      <nav className="sidebar-nav" aria-label="Main">
        {mainLinks.map((link) => (
          <button
            key={link.id}
            type="button"
            className={linkClassName(link.id)}
            // aria-current tells screen readers which section is open.
            aria-current={link.id === activeItem ? 'page' : undefined}
            onClick={() => onNavigate(link.id)}
          >
            {link.label}
          </button>
        ))}

        {/* Contacts dropdown. aria-expanded tells screen readers if it's open. */}
        <div className="sidebar-group">
          <button
            type="button"
            className="sidebar-link sidebar-group-toggle"
            aria-expanded={contactsOpen}
            aria-controls="sidebar-contacts"
            onClick={() => setContactsOpen(!contactsOpen)}
          >
            Contacts
            <span className="sidebar-chevron" aria-hidden="true">
              {contactsOpen ? '▴' : '▾'}
            </span>
          </button>

          {contactsOpen && (
            <div id="sidebar-contacts" className="sidebar-sublinks">
              <button
                type="button"
                className="sidebar-link sidebar-sublink"
                onClick={() => onNavigate('brokers')}
              >
                Brokers
              </button>
              <button
                type="button"
                className="sidebar-link sidebar-sublink"
                onClick={() => onNavigate('carriers')}
              >
                Carriers
              </button>
            </div>
          )}
        </div>
      </nav>

      <div className="sidebar-bottom">
        <button
          type="button"
          className={linkClassName('profile')}
          aria-current={activeItem === 'profile' ? 'page' : undefined}
          onClick={() => onNavigate('profile')}
        >
          Profile / Settings
        </button>

        {/* Ends the Supabase session (see handleLogOutClick in App). */}
        <button type="button" className="sidebar-link" onClick={onLogOutClick}>
          Log out
        </button>
      </div>
    </aside>
  )
}

export default Sidebar
