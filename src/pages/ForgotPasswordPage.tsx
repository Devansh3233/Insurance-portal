import { useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { friendlyAuthError } from '../lib/authErrors'
import { EMAIL_PATTERN, RESET_PASSWORD_PARAM } from '../lib/accountRules'
import './LoginPage.css'
import './SignupPage.css'

type ForgotPasswordPageProps = {
  onBackToLogin: () => void
}

// "Forgot password?": the user types their email and Supabase emails them a
// link to set a new password.
function ForgotPasswordPage({ onBackToLogin }: ForgotPasswordPageProps) {
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState('')
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  // True once we've asked Supabase to send the email.
  const [sent, setSent] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')

    if (email.trim() === '') {
      setEmailError('Email is required.')
      return
    }
    if (!EMAIL_PATTERN.test(email.trim())) {
      setEmailError('Enter a valid email address.')
      return
    }
    setEmailError('')

    setSubmitting(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      // Where the link in the email takes the user: back to this app, with
      // a marker so App shows the "Set a new password" page.
      redirectTo: `${window.location.origin}/?${RESET_PASSWORD_PARAM}`,
    })
    setSubmitting(false)

    // We only show an error if the request never got through (no internet)
    // or was refused for being sent too often: then no email is coming and
    // the user should know. Neither tells anyone whether the account exists.
    if (
      error &&
      (error.status === 0 ||
        error.name === 'AuthRetryableFetchError' ||
        error.code === 'over_email_send_rate_limit' ||
        error.code === 'over_request_rate_limit')
    ) {
      setFormError(friendlyAuthError(error))
      return
    }

    // Everything else (including "no such account") shows the same message,
    // so this page can't be used to find out who has an account.
    setSent(true)
  }

  if (sent) {
    return (
      <main className="login-page">
        <div className="login-card signup-success">
          <div className="signup-success-icon" aria-hidden="true">
            ✓
          </div>
          <h1 className="login-brand">Check your email</h1>
          <p className="login-subtitle" role="status">
            If an account exists for <strong>{email.trim()}</strong>, we sent a reset link to it.
            Open the link to set a new password.
          </p>
          <button
            type="button"
            className="login-button signup-success-button"
            onClick={onBackToLogin}
          >
            Back to login
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="login-page">
      <div className="login-card">
        <header className="login-header">
          <div className="login-logo" aria-hidden="true">
            IP
          </div>
          <h1 className="login-brand">Forgot your password?</h1>
          <p className="login-subtitle">
            Enter your email and we&apos;ll send you a link to set a new one.
          </p>
        </header>

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          {formError && (
            <p className="form-error" role="alert">
              {formError}
            </p>
          )}

          <div className="form-field">
            <label htmlFor="forgot-email">Email</label>
            <input
              id="forgot-email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              className={emailError ? 'input-error' : ''}
              aria-invalid={emailError ? true : undefined}
              aria-describedby={emailError ? 'forgot-email-error' : undefined}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            {emailError && (
              <p id="forgot-email-error" className="field-error">
                {emailError}
              </p>
            )}
          </div>

          <button type="submit" className="login-button" disabled={submitting}>
            {submitting ? 'Sending…' : 'Send reset link'}
          </button>
        </form>

        <p className="login-footer">
          Remembered it?{' '}
          <a
            href="#"
            className="login-link"
            onClick={(event) => {
              event.preventDefault()
              onBackToLogin()
            }}
          >
            Back to login
          </a>
        </p>
      </div>
    </main>
  )
}

export default ForgotPasswordPage
