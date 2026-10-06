import { useState } from 'react'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'

// The pages App can show. No router yet, so we track it in state.
type Page = 'login' | 'signup'

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('login')

  if (currentPage === 'signup') {
    return <SignupPage onLoginClick={() => setCurrentPage('login')} />
  }

  return <LoginPage onSignUpClick={() => setCurrentPage('signup')} />
}

export default App