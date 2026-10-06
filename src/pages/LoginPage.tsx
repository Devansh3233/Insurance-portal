import { useState } from 'react'
import type { FormEvent } from 'react'
import './LoginPage.css'

type LoginPageProps = {
  onSignUpClick: () => void
  onLogin: () => void
}

function LoginPage({ onSignUpClick, onLogin }: LoginPageProps) {
  // Store what the user types into each field.
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  // Runs when the form is submitted (Login button or Enter key).
  // UI only for now: no real authentication happens yet.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault() // stop the browser from reloading the page

    // TEMPORARY: this is NOT authentication. The email and password are not
    // checked anywhere; any input just moves to the Dashboard. Real login will
    // be verified by the backend later.
    onLogin()
  }

  return (
    <main className="login-page">
      <div className="login-card">
        <header className="login-header">
          <div className="login-logo" aria-hidden="true">
            IP
          </div>
          <h1 className="login-brand">Insurance Portal</h1>
          <p className="login-subtitle">Sign in to manage your policies</p>
        </header>

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>

          <div className="form-field">
            <div className="form-field-row">
              <label htmlFor="password">Password</label>
              <a href="#" className="login-link">
                Forgot password?
              </a>
            </div>
            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>

          <button type="submit" className="login-button">
            Log in
          </button>
        </form>

        <p className="login-footer">
          Don&apos;t have an account?{' '}
          <a
            href="#"
            className="login-link"
            onClick={(event) => {
              event.preventDefault()
              onSignUpClick()
            }}
          >
            Sign up
          </a>
        </p>
      </div>
    </main>
  )
}

export default LoginPage
