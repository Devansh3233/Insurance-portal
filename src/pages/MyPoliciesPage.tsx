import { useState } from 'react'
import type { Policy, PolicyType } from '../data/mockPolicies'
import { mockPolicies } from '../data/mockPolicies'
import Sidebar from '../components/Sidebar'
import type { NavItem } from '../components/Sidebar'
import PolicyCard from '../components/PolicyCard'
// Reuse the Dashboard's layout, header and card grid styles so both pages match.
import './DashboardPage.css'
import './MyPoliciesPage.css'

type MyPoliciesPageProps = {
  onNavigate: (item: NavItem) => void
  onLogOutClick: () => void
}

// 'All' is not a real policy type, so the filter's type adds it to PolicyType.
type TypeFilter = PolicyType | 'All'

// True if the search text appears in the policy number, company or type.
// Lower-casing both sides makes the search case-insensitive ("auto" finds "Auto").
function matchesSearch(policy: Policy, searchText: string): boolean {
  const query = searchText.trim().toLowerCase()
  if (query === '') return true

  return (
    policy.policyNumber.toLowerCase().includes(query) ||
    policy.company.toLowerCase().includes(query) ||
    policy.type.toLowerCase().includes(query)
  )
}

function MyPoliciesPage({ onNavigate, onLogOutClick }: MyPoliciesPageProps) {
  // Temporary: the same mock data the Dashboard uses (not a copy).
  // Later this will be the logged-in user's policies loaded from the backend.
  const policies = mockPolicies

  // What the user has typed in the search box.
  const [searchText, setSearchText] = useState('')
  // The type picked in the dropdown.
  const [selectedType, setSelectedType] = useState<TypeFilter>('All')
  // The id of the policy the user clicked, or null if none is selected.
  const [selectedPolicyId, setSelectedPolicyId] = useState<number | null>(null)

  // Dropdown options come from the data, so only types the user has are listed.
  // new Set(...) removes duplicates (two Auto policies -> one "Auto" option).
  const typeOptions = Array.from(new Set(policies.map((policy) => policy.type))).sort()

  // Calculated on every render from the current search + filter,
  // so the list updates as the user types.
  const visiblePolicies = policies.filter(
    (policy) =>
      (selectedType === 'All' || policy.type === selectedType) &&
      matchesSearch(policy, searchText),
  )

  const selectedPolicy = policies.find((policy) => policy.id === selectedPolicyId)

  function handleSelectPolicy(id: number) {
    setSelectedPolicyId(id)
    // The details panel is at the top of the page, so bring it into view.
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function clearFilters() {
    setSearchText('')
    setSelectedType('All')
  }

  return (
    <div className="dashboard-layout">
      <Sidebar activeItem="policies" onNavigate={onNavigate} onLogOutClick={onLogOutClick} />

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <h1 className="dashboard-title">My Policies</h1>
            <p className="dashboard-subtitle">
              All the insurance policies you&apos;re keeping track of.
            </p>
          </div>
        </header>

        {/* Placeholder until the Policy Details feature is built. */}
        {selectedPolicy && (
          <section className="policy-preview" aria-label="Selected policy">
            <div>
              <p className="policy-preview-type">{selectedPolicy.type}</p>
              <h2 className="policy-preview-company">{selectedPolicy.company}</h2>
              <p className="policy-preview-number">Policy number {selectedPolicy.policyNumber}</p>
              <p className="policy-preview-note">
                Full policy details are coming in a later step.
              </p>
            </div>
            <button
              type="button"
              className="secondary-button"
              onClick={() => setSelectedPolicyId(null)}
            >
              Close
            </button>
          </section>
        )}

        <div className="policies-toolbar">
          <div className="toolbar-field toolbar-search">
            <label htmlFor="policy-search">Search</label>
            <input
              id="policy-search"
              type="search"
              placeholder="Policy number, company or type"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
            />
          </div>

          <div className="toolbar-field">
            <label htmlFor="policy-type-filter">Policy type</label>
            <select
              id="policy-type-filter"
              value={selectedType}
              // A <select> always gives back a string, so we tell TypeScript
              // it is one of our options (it can only be, since we built the list).
              onChange={(event) => setSelectedType(event.target.value as TypeFilter)}
            >
              <option value="All">All</option>
              {typeOptions.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
        </div>

        <section>
          {/* aria-live lets screen readers announce the new count as results change. */}
          <p className="results-count" aria-live="polite">
            Showing {visiblePolicies.length} of {policies.length}{' '}
            {policies.length === 1 ? 'policy' : 'policies'}
          </p>

          {visiblePolicies.length === 0 ? (
            <div className="no-results">
              <h2>No policies match your search</h2>
              <p>Try a different search or policy type.</p>
              <button type="button" className="secondary-button" onClick={clearFilters}>
                Clear filters
              </button>
            </div>
          ) : (
            <div className="policy-grid">
              {visiblePolicies.map((policy) => (
                <PolicyCard
                  key={policy.id}
                  policy={policy}
                  isSelected={policy.id === selectedPolicyId}
                  onSelect={() => handleSelectPolicy(policy.id)}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

export default MyPoliciesPage
