import { useState } from 'react'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import DashboardPage from './pages/DashboardPage'
import MyPoliciesPage from './pages/MyPoliciesPage'
import type { NavItem } from './components/Sidebar'

// The pages App can show. No router yet, so we track it in state.
type Page = 'login' | 'signup' | 'dashboard' | 'policies'

// Temporary mock name for the dashboard greeting.
// Later this will come from the user's real account/profile data.
const MOCK_USER_NAME = 'Devansh'

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('login')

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
        onNavigate={handleNavigate}
        onLogOutClick={handleLogOutClick}
      />
    )
  }

  if (currentPage === 'policies') {
    return <MyPoliciesPage onNavigate={handleNavigate} onLogOutClick={handleLogOutClick} />
  }

  return (
    <LoginPage
      onSignUpClick={() => setCurrentPage('signup')}
      onLogin={() => setCurrentPage('dashboard')}
    />
  )
}

export default App
