import { useState } from 'react'
import type { Policy, PolicyType } from '../types'
import { countByStatus } from '../types'
import Sidebar from '../components/Sidebar'
import type { NavItem } from '../components/Sidebar'
import PolicyCard from '../components/PolicyCard'
import { PolicyStatusChart, PolicyTypeChart } from '../components/DashboardCharts'
import PolicyAssistant from '../components/PolicyAssistant'
import './DashboardPage.css'

type DashboardPageProps = {
  userName: string
  policies: Policy[]
  onNavigate: (item: NavItem) => void
  onLogOutClick: () => void
}

// Picks a greeting based on the user's local time of day.
function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

// policies comes from App, so edits made on Policy Details show up here too.
function DashboardPage({ userName, policies, onNavigate, onLogOutClick }: DashboardPageProps) {
  // Which policy type is picked in the donut legend.
  // null means "no filter": show every policy.
  const [selectedType, setSelectedType] = useState<PolicyType | null>(null)

  // Summary numbers are calculated from the policy list, never typed in by hand,
  // so they stay correct however many policies there are (including zero).
  const summaryCards = [
    { label: 'Total Policies', value: policies.length, accent: 'accent-total' },
    { label: 'Active', value: countByStatus(policies, 'Active'), accent: 'accent-active' },
    {
      label: 'Expiring Soon',
      value: countByStatus(policies, 'Expiring Soon'),
      accent: 'accent-expiring-soon',
    },
    { label: 'Expired', value: countByStatus(policies, 'Expired'), accent: 'accent-expired' },
  ]

  const visiblePolicies =
    selectedType === null
      ? policies
      : policies.filter((policy) => policy.type === selectedType)

  return (
    <div className="dashboard-layout">
      <Sidebar activeItem="dashboard" onNavigate={onNavigate} onLogOutClick={onLogOutClick} />

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <h1 className="dashboard-title">
              {getGreeting()}, {userName}
            </h1>
            <p className="dashboard-subtitle">
              Here&apos;s an overview of your insurance policies.
            </p>
          </div>

          {/* Same destination as the sidebar's Add Policy link. */}
          <button
            type="button"
            className="dashboard-add-button"
            onClick={() => onNavigate('add-policy')}
          >
            + Add Policy
          </button>
        </header>

        <section className="summary-grid" aria-label="Policy summary">
          {summaryCards.map((card) => (
            <div key={card.label} className={'summary-card ' + card.accent}>
              <p className="summary-label">{card.label}</p>
              <p className="summary-value">{card.value}</p>
            </div>
          ))}
        </section>

        {policies.length === 0 ? (
          // Empty state: shown instead of charts and cards when there is nothing to show.
          <section className="dashboard-empty">
            <h2>No policies yet</h2>
            <p>Add your first policy to see it here.</p>
          </section>
        ) : (
          <>
            <div className="chart-grid">
              <PolicyTypeChart
                policies={policies}
                selectedType={selectedType}
                onSelectType={setSelectedType}
              />
              <PolicyStatusChart policies={policies} />
            </div>

            <section className="policies-section">
              <div className="policies-header">
                <h2 className="section-title">
                  Your Policies
                  {selectedType !== null && (
                    <span className="policies-filter-note">
                      {' '}
                      · {selectedType} ({visiblePolicies.length})
                    </span>
                  )}
                </h2>

                {selectedType !== null && (
                  <button
                    type="button"
                    className="show-all-button"
                    onClick={() => setSelectedType(null)}
                  >
                    Show all
                  </button>
                )}
              </div>

              <div className="policy-grid">
                {visiblePolicies.map((policy) => (
                  // key lets React tell the cards apart when the list changes.
                  <PolicyCard key={policy.id} policy={policy} />
                ))}
              </div>
            </section>
          </>
        )}
      </main>

      {/* Floating "Ask about my policies" button and chat panel. */}
      <PolicyAssistant
        hasPolicies={policies.length > 0}
        onAddPolicy={() => onNavigate('add-policy')}
      />
    </div>
  )
}

export default DashboardPage
