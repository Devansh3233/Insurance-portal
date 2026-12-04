import { useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { friendlyAuthError } from '../lib/authErrors'
import { checkNewPassword } from '../lib/accountRules'
import type { NewPasswordErrors } from '../lib/accountRules'
import './LoginPage.css'
import './SignupPage.css'

type ResetPasswordPageProps = {
  // Opening the link from the email logs the user in for a short while, just
  // so they can set a new password. No session = the link didn't work
  // (expired, already used, or opened in a different browser).
  hasSession: boolean
  onDone: () => void // after the new password is saved: go to the Dashboard
  onRequestNewLink: () => void // go to "Forgot password?" again
}

// Shown when the user opens the reset link from the email.
function ResetPasswordPage({ hasSession, onDone, onRequestNewLink }: ResetPasswordPageProps) {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<NewPasswordErrors>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return

    // Same rules as the Signup page.
    const newErrors = checkNewPassword(password, confirmPassword)
    setErrors(newErrors)
    setFormError('')
    if (Object.keys(newErrors).length > 0) return

    setSaving(true)
    const { error } = await supabase.auth.updateUser({ password })
    setSaving(false)

    if (error) {
      setFormError(friendlyAuthError(error))
      return
    }
    onDone()
  }

  if (!hasSession) {
    return (
      <main className="login-page">
        <div className="login-card signup-success">
          <h1 className="login-brand">This link has expired</h1>
          <p className="login-subtitle">
            Password reset links only work once, for a limited time, and in the browser where you
            open them. Please ask for a new link.
          </p>
          <button
            type="button"
            className="login-button signup-success-button"
            onClick={onRequestNewLink}
          >
            Send a new link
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
          <h1 className="login-brand">Set a new password</h1>
          <p className="login-subtitle">Choose a new password for your account.</p>
        </header>

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          {formError && (
            <p className="form-error" role="alert">
              {formError}
            </p>
          )}

          <div className="form-field">
            <label htmlFor="new-password">New password</label>
            <input
              id="new-password"
              type="password"
              placeholder="At least 8 characters"
              autoComplete="new-password"
              className={errors.password ? 'input-error' : ''}
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? 'new-password-error' : undefined}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            {errors.password && (
              <p id="new-password-error" className="field-error">
                {errors.password}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="confirm-new-password">Confirm new password</label>
            <input
              id="confirm-new-password"
              type="password"
              placeholder="Re-enter your new password"
              autoComplete="new-password"
              className={errors.confirmPassword ? 'input-error' : ''}
              aria-invalid={errors.confirmPassword ? true : undefined}
              aria-describedby={errors.confirmPassword ? 'confirm-new-password-error' : undefined}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
            {errors.confirmPassword && (
              <p id="confirm-new-password-error" className="field-error">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          <button type="submit" className="login-button" disabled={saving}>
            {saving ? 'Saving…' : 'Save new password'}
          </button>
        </form>
      </div>
    </main>
  )
}

export default ResetPasswordPage
