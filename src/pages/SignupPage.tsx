import { useState } from 'react'
import type { FormEvent, MouseEvent } from 'react'
// Reuse the Login page card, input and button styles so both pages match.
import './LoginPage.css'
import './SignupPage.css'

type SignupPageProps = {
  onLoginClick: () => void
}

// One optional error message per field.
type FormErrors = {
  firstName?: string
  lastName?: string
  email?: string
  password?: string
  confirmPassword?: string
}

// Simple check for "something@something.something".
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function SignupPage({ onLoginClick }: SignupPageProps) {
  // Store what the user types into each field.
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [errors, setErrors] = useState<FormErrors>({})
  const [accountCreated, setAccountCreated] = useState(false)

  // Check every field and return a message for each one that is invalid.
  function validate(): FormErrors {
    const newErrors: FormErrors = {}

    if (firstName.trim() === '') {
      newErrors.firstName = 'First name is required.'
    }

    if (lastName.trim() === '') {
      newErrors.lastName = 'Last name is required.'
    }

    if (email.trim() === '') {
      newErrors.email = 'Email is required.'
    } else if (!EMAIL_PATTERN.test(email.trim())) {
      newErrors.email = 'Enter a valid email address.'
    }

    if (password === '') {
      newErrors.password = 'Password is required.'
    } else if (password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters.'
    }

    if (confirmPassword === '') {
      newErrors.confirmPassword = 'Please confirm your password.'
    } else if (confirmPassword !== password) {
      newErrors.confirmPassword = 'Passwords do not match.'
    }

    return newErrors
  }

  // Runs when the form is submitted. Frontend only: nothing is saved.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault() // stop the browser from reloading the page

    const newErrors = validate()
    setErrors(newErrors)

    // No errors means the form is valid.
    if (Object.keys(newErrors).length === 0) {
      setAccountCreated(true)
    }
  }

  function goToLogin(event: MouseEvent) {
    event.preventDefault()
    onLoginClick()
  }

  // Success screen shown after a valid submission.
  if (accountCreated) {
    return (
      <main className="login-page">
        <div className="login-card signup-success">
          <div className="signup-success-icon" aria-hidden="true">
            ✓
          </div>
          <h1 className="login-brand">Account created</h1>
          <p className="login-subtitle">
            Welcome, {firstName.trim()}! You can now log in to Insurance
            Portal.
          </p>
          <button
            type="button"
            className="login-button signup-success-button"
            onClick={onLoginClick}
          >
            Go to login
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
          <h1 className="login-brand">Create your account</h1>
          <p className="login-subtitle">Join Insurance Portal in a minute</p>
        </header>

        {/* noValidate turns off browser pop-ups so our own messages show */}
        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <div className="signup-name-row">
            <div className="form-field">
              <label htmlFor="firstName">First name</label>
              <input
                id="firstName"
                type="text"
                autoComplete="given-name"
                className={errors.firstName ? 'input-error' : ''}
                aria-invalid={errors.firstName ? true : undefined}
                aria-describedby={errors.firstName ? 'firstName-error' : undefined}
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
              />
              {errors.firstName && (
                <p id="firstName-error" className="field-error">
                  {errors.firstName}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="lastName">Last name</label>
              <input
                id="lastName"
                type="text"
                autoComplete="family-name"
                className={errors.lastName ? 'input-error' : ''}
                aria-invalid={errors.lastName ? true : undefined}
                aria-describedby={errors.lastName ? 'lastName-error' : undefined}
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
              />
              {errors.lastName && (
                <p id="lastName-error" className="field-error">
                  {errors.lastName}
                </p>
              )}
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              className={errors.email ? 'input-error' : ''}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? 'email-error' : undefined}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            {errors.email && (
              <p id="email-error" className="field-error">
                {errors.email}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder="At least 8 characters"
              autoComplete="new-password"
              className={errors.password ? 'input-error' : ''}
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? 'password-error' : undefined}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            {errors.password && (
              <p id="password-error" className="field-error">
                {errors.password}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="confirmPassword">Confirm password</label>
            <input
              id="confirmPassword"
              type="password"
              placeholder="Re-enter your password"
              autoComplete="new-password"
              className={errors.confirmPassword ? 'input-error' : ''}
              aria-invalid={errors.confirmPassword ? true : undefined}
              aria-describedby={
                errors.confirmPassword ? 'confirmPassword-error' : undefined
              }
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
            {errors.confirmPassword && (
              <p id="confirmPassword-error" className="field-error">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          <button type="submit" className="login-button">
            Create account
          </button>
        </form>

        <p className="login-footer">
          Already have an account?{' '}
          <a href="#" className="login-link" onClick={goToLogin}>
            Log in
          </a>
        </p>
      </div>
    </main>
  )
}

export default SignupPage
