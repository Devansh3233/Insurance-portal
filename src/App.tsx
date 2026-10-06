import { useState } from 'react'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import DashboardPage from './pages/DashboardPage'

// The pages App can show. No router yet, so we track it in state.
type Page = 'login' | 'signup' | 'dashboard'

// Temporary mock name for the dashboard greeting.
// Later this will come from the user's real account/profile data.
const MOCK_USER_NAME = 'Devansh'

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('login')

  if (currentPage === 'signup') {
    return <SignupPage onLoginClick={() => setCurrentPage('login')} />
  }

  if (currentPage === 'dashboard') {
    return (
      <DashboardPage
        userName={MOCK_USER_NAME}
        // Temporary frontend navigation back to Login, NOT a real logout.
        onLogOutClick={() => setCurrentPage('login')}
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
