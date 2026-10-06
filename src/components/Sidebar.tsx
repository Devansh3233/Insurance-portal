import './Sidebar.css'

// The sections the sidebar can highlight.
export type NavItem = 'dashboard' | 'policies' | 'add-policy' | 'profile'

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
  // Builds the class for a nav button, adding "active" for the current section.
  function linkClassName(id: NavItem): string {
    return id === activeItem ? 'sidebar-link active' : 'sidebar-link'
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-logo" aria-hidden="true">
          IP
        </div>
        <span className="sidebar-brand-name">Insurance Portal</span>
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
      </nav>

      <div className="sidebar-bottom">
        <button
          type="button"
          className={linkClassName('profile')}
          aria-current={activeItem === 'profile' ? 'page' : undefined}
        >
          Profile / Settings
        </button>

        {/* TEMPORARY: there is no real authentication yet, so this does not
            end any session. It only switches the screen back to Login. */}
        <button type="button" className="sidebar-link" onClick={onLogOutClick}>
          Log out
        </button>
      </div>
    </aside>
  )
}

export default Sidebar
