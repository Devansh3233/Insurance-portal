import { PRODUCT_INITIALS, PRODUCT_NAME } from '../brand'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { friendlyAuthError } from '../lib/authErrors'
import PasswordInput from '../components/PasswordInput'
import './LoginPage.css'

type LoginPageProps = {
  onSignUpClick: () => void
  onHomeClick: () => void // back to the landing page
  onForgotPasswordClick: () => void
  onLogin: () => void
}

function LoginPage({ onSignUpClick, onForgotPasswordClick, onLogin, onHomeClick }: LoginPageProps) {
  // Store what the user types into each field.
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  // A message for the whole form, e.g. "Wrong email or password."
  const [formError, setFormError] = useState('')
  // True while we wait for Supabase, so the button can't be clicked twice.
  const [submitting, setSubmitting] = useState(false)

  // Runs when the form is submitted (Login button or Enter key).
  // "async" lets us wait for Supabase's answer with "await".
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault() // stop the browser from reloading the page

    setFormError('')
    setSubmitting(true)

    // Supabase checks the email and password. If they're right, it remembers
    // the user in this browser (that's what keeps them logged in on refresh).
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    setSubmitting(false)

    if (error) {
      setFormError(friendlyAuthError(error))
      return
    }
    onLogin()
  }

  return (
    <main className="login-page">
      <div className="login-card">
        <button type="button" className="login-link login-home-link" onClick={onHomeClick}>
          ← Back to home
        </button>
        <header className="login-header">
          <div className="login-logo" aria-hidden="true">
            {PRODUCT_INITIALS}
          </div>
          <h1 className="login-brand">{PRODUCT_NAME}</h1>
          <p className="login-subtitle">Sign in to manage your policies</p>
        </header>

        <form className="login-form" onSubmit={handleSubmit}>
          {/* role="alert" makes screen readers announce the message */}
          {formError && (
            <p className="form-error" role="alert">
              {formError}
            </p>
          )}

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
              <a
                href="#"
                className="login-link"
                onClick={(event) => {
                  event.preventDefault()
                  onForgotPasswordClick()
                }}
              >
                Forgot password?
              </a>
            </div>
            <PasswordInput
              id="password"
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>

          <button type="submit" className="login-button" disabled={submitting}>
            {submitting ? 'Logging in…' : 'Log in'}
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
