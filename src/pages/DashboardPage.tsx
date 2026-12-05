import { useState } from 'react'
import type { ComponentType } from 'react'
import type { Policy, PolicyType } from '../types'
import { countByStatus } from '../types'
import Sidebar from '../components/Sidebar'
import type { NavItem } from '../components/Sidebar'
import PolicyCard from '../components/PolicyCard'
import { PolicyStatusChart, PolicyTypeChart } from '../components/DashboardCharts'
import UpcomingRenewals from '../components/UpcomingRenewals'
import PolicyAssistant from '../components/PolicyAssistant'
import {
  AlertIcon,
  BellIcon,
  ClipboardCheckIcon,
  FolderIcon,
  LinkClockIcon,
  PlusIcon,
  ShieldCheckIcon,
  SparkleIcon,
  UploadIcon,
} from '../components/marketing/Icons'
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

// Today's date in words, e.g. 'Friday, December 5, 2026'.
function getTodayText(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

type SummaryCard = {
  label: string
  value: number
  caption: string
  accent: string // CSS class with the card's color
  Icon: ComponentType<{ size?: number }>
}

// policies comes from App, so edits made on Policy Details show up here too.
function DashboardPage({ userName, policies, onNavigate, onLogOutClick }: DashboardPageProps) {
  // Which policy type is picked in the donut legend.
  // null means "no filter": show every policy.
  const [selectedType, setSelectedType] = useState<PolicyType | null>(null)

  // Summary numbers are calculated from the policy list, never typed in by hand,
  // so they stay correct however many policies there are (including zero).
  const summaryCards: SummaryCard[] = [
    {
      label: 'Total Policies',
      value: policies.length,
      caption: 'Policies you’re tracking',
      accent: 'accent-total',
      Icon: FolderIcon,
    },
    {
      label: 'Active',
      value: countByStatus(policies, 'Active'),
      caption: 'Covered right now',
      accent: 'accent-active',
      Icon: ShieldCheckIcon,
    },
    {
      label: 'Expiring Soon',
      value: countByStatus(policies, 'Expiring Soon'),
      caption: 'Ending within 30 days',
      accent: 'accent-expiring-soon',
      Icon: LinkClockIcon,
    },
    {
      label: 'Expired',
      value: countByStatus(policies, 'Expired'),
      caption: 'Past their end date',
      accent: 'accent-expired',
      Icon: AlertIcon,
    },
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
            <p className="dashboard-date">{getTodayText()}</p>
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
            <PlusIcon size={18} />
            Add Policy
          </button>
        </header>

        <section className="summary-grid" aria-label="Policy summary">
          {summaryCards.map(({ label, value, caption, accent, Icon }) => (
            <div key={label} className={'summary-card ' + accent}>
              <div className="summary-top">
                <p className="summary-label">{label}</p>
                <span className="summary-icon" aria-hidden="true">
                  <Icon size={20} />
                </span>
              </div>
              <p className="summary-value">{value}</p>
              <p className="summary-caption">{caption}</p>
            </div>
          ))}
        </section>

        {policies.length === 0 ? (
          // Empty state for new users: shown instead of the panels and cards.
          <section className="dashboard-empty" aria-labelledby="dashboard-empty-title">
            <span className="dashboard-empty-icon" aria-hidden="true">
              <UploadIcon size={30} />
            </span>
            <h2 id="dashboard-empty-title">Upload your first dec page</h2>
            <p>
              Add a policy and upload its declarations page. The AI reads it and fills in the
              details for you, or you can type them in yourself.
            </p>

            <button
              type="button"
              className="dashboard-add-button"
              onClick={() => onNavigate('add-policy')}
            >
              <PlusIcon size={18} />
              Add Policy
            </button>

            <ol className="dashboard-empty-steps">
              <li>
                <UploadIcon size={20} />
                <span>Upload a dec page</span>
              </li>
              <li>
                <ClipboardCheckIcon size={20} />
                <span>Check the details and save</span>
              </li>
              <li>
                <BellIcon size={20} />
                <span>Get renewal reminders by email</span>
              </li>
              <li>
                <SparkleIcon size={20} />
                <span>Ask the AI assistant about your policies</span>
              </li>
            </ol>
          </section>
        ) : (
          <>
            {/* Renewals on the left; the two charts stacked on the right. */}
            <div className="dashboard-panels">
              <div className="dashboard-panel-renewals">
                <UpcomingRenewals policies={policies} onViewAll={() => onNavigate('policies')} />
              </div>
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
