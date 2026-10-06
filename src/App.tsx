import { useState } from 'react'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import DashboardPage from './pages/DashboardPage'
import MyPoliciesPage from './pages/MyPoliciesPage'
import PolicyDetailsPage from './pages/PolicyDetailsPage'
import type { NavItem } from './components/Sidebar'
import { mockPolicies } from './data/mockPolicies'
import type { Policy } from './data/mockPolicies'

// The pages App can show. No router yet, so we track it in state.
type Page = 'login' | 'signup' | 'dashboard' | 'policies' | 'policy-details'

// Temporary mock name for the dashboard greeting.
// Later this will come from the user's real account/profile data.
const MOCK_USER_NAME = 'Devansh'

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('login')

  // The user's policies, kept in state so edits show up on every page.
  // It starts from the mock data; edits last until the browser is refreshed.
  // Later this will be loaded from (and saved to) the backend.
  const [policies, setPolicies] = useState<Policy[]>(mockPolicies)

  // The policy clicked on My Policies. It lives here (not in MyPoliciesPage)
  // because the Policy Details page also needs it.
  const [selectedPolicyId, setSelectedPolicyId] = useState<number | null>(null)

  function handleSelectPolicy(policyId: number) {
    setSelectedPolicyId(policyId)
    setCurrentPage('policy-details')
    // Start the details page at the top, even if My Policies was scrolled down.
    window.scrollTo(0, 0)
  }

  // Replaces one policy with its edited version. map() builds a NEW array
  // (React needs a new array to notice the change) and only the policy with
  // the matching id is swapped; every other policy is kept as it was.
  function handleUpdatePolicy(updated: Policy) {
    setPolicies((current) =>
      current.map((policy) => (policy.id === updated.id ? updated : policy)),
    )
  }

  // Called when a sidebar link is clicked. Only pages that exist are handled;
  // Add Policy and Profile / Settings are not built yet, so they do nothing.
  function handleNavigate(item: NavItem) {
    if (item === 'dashboard' || item === 'policies') {
      setCurrentPage(item)
    }
  }

  // Temporary frontend navigation back to Login, NOT a real logout.
  function handleLogOutClick() {
    setCurrentPage('login')
  }

  if (currentPage === 'signup') {
    return <SignupPage onLoginClick={() => setCurrentPage('login')} />
  }

  if (currentPage === 'dashboard') {
    return (
      <DashboardPage
        userName={MOCK_USER_NAME}
        policies={policies}
        onNavigate={handleNavigate}
        onLogOutClick={handleLogOutClick}
      />
    )
  }

  if (currentPage === 'policies') {
    return (
      <MyPoliciesPage
        policies={policies}
        onNavigate={handleNavigate}
        onLogOutClick={handleLogOutClick}
        onSelectPolicy={handleSelectPolicy}
      />
    )
  }

  if (currentPage === 'policy-details') {
    return (
      <PolicyDetailsPage
        policies={policies}
        policyId={selectedPolicyId}
        onUpdatePolicy={handleUpdatePolicy}
        onBack={() => setCurrentPage('policies')}
        onNavigate={handleNavigate}
        onLogOutClick={handleLogOutClick}
      />
    )
  }

  return (
    <LoginPage
      onSignUpClick={() => setCurrentPage('signup')}
      onLogin={() => setCurrentPage('dashboard')}
    />
  )
}

export default App
