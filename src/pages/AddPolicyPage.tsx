import { useState } from 'react'
import type { Policy } from '../types'
import { createBlankPolicy } from '../types'
import Sidebar from '../components/Sidebar'
import type { NavItem } from '../components/Sidebar'
import PolicyEditForm from '../components/PolicyEditForm'
// Reuse the Dashboard's layout and header styles so all pages match.
import './DashboardPage.css'

type AddPolicyPageProps = {
  // Saves to Supabase; throws an Error if saving failed (the form shows it).
  onCreatePolicy: (newPolicy: Policy) => Promise<void>
  onCancel: () => void
  onNavigate: (item: NavItem) => void
  onLogOutClick: () => void
}

// The Add Policy page is the same form as Edit Policy, started from an empty policy.
function AddPolicyPage({ onCreatePolicy, onCancel, onNavigate, onLogOutClick }: AddPolicyPageProps) {
  // Created once when the page opens. Leaving the page (Cancel or the sidebar)
  // throws it away, so nothing is added to the policy list.
  const [blankPolicy] = useState<Policy>(createBlankPolicy)

  return (
    <div className="dashboard-layout">
      <Sidebar activeItem="add-policy" onNavigate={onNavigate} onLogOutClick={onLogOutClick} />

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <h1 className="dashboard-title">Add Policy</h1>
            <p className="dashboard-subtitle">
              Enter the details of a policy you want to keep track of.
            </p>
          </div>
        </header>

        <PolicyEditForm
          policy={blankPolicy}
          mode="create"
          onSave={onCreatePolicy}
          onCancel={onCancel}
        />
      </main>
    </div>
  )
}

export default AddPolicyPage
