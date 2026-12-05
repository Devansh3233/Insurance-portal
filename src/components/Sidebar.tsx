import { PRODUCT_NAME } from '../brand'
import { useState } from 'react'
import type { ComponentType } from 'react'
import {
  ChevronDownIcon,
  ContactsIcon,
  DashboardIcon,
  FolderIcon,
  LogOutIcon,
  PlusIcon,
  ShieldCheckIcon,
  UserIcon,
} from './marketing/Icons'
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

type IconComponent = ComponentType<{ size?: number }>

// Main navigation links, in display order.
const mainLinks: { id: NavItem; label: string; Icon: IconComponent }[] = [
  { id: 'dashboard', label: 'Dashboard', Icon: DashboardIcon },
  { id: 'policies', label: 'My Policies', Icon: FolderIcon },
  { id: 'add-policy', label: 'Add Policy', Icon: PlusIcon },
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
      {/* Same shield logo as the landing page. Clicking it goes to the Dashboard. */}
      <button
        type="button"
        className="sidebar-brand"
        onClick={() => onNavigate('dashboard')}
        aria-label={`${PRODUCT_NAME}: go to Dashboard`}
      >
        <span className="sidebar-logo" aria-hidden="true">
          <ShieldCheckIcon size={20} />
        </span>
        <span className="sidebar-brand-name">{PRODUCT_NAME}</span>
      </button>

      <nav className="sidebar-nav" aria-label="Main">
        {mainLinks.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            className={linkClassName(id)}
            // aria-current tells screen readers which section is open.
            aria-current={id === activeItem ? 'page' : undefined}
            onClick={() => onNavigate(id)}
          >
            <Icon size={20} />
            <span>{label}</span>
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
            <ContactsIcon size={20} />
            <span>Contacts</span>
            <span className={contactsOpen ? 'sidebar-chevron open' : 'sidebar-chevron'}>
              <ChevronDownIcon size={16} />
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
          <UserIcon size={20} />
          <span>Profile / Settings</span>
        </button>

        {/* Ends the Supabase session (see handleLogOutClick in App). */}
        <button type="button" className="sidebar-link" onClick={onLogOutClick}>
          <LogOutIcon size={20} />
          <span>Log out</span>
        </button>
      </div>
    </aside>
  )
}

export default Sidebar
