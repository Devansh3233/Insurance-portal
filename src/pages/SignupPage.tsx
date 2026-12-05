import { PRODUCT_INITIALS, PRODUCT_NAME } from '../brand'
import { useState } from 'react'
import type { FormEvent, MouseEvent } from 'react'
import { supabase } from '../lib/supabase'
import { friendlyAuthError } from '../lib/authErrors'
import {
  EMAIL_PATTERN,
  PASSWORD_RULES_TEXT,
  checkNewPassword,
  checkUsPhone,
  usPhoneDigits,
} from '../lib/accountRules'
import PasswordInput from '../components/PasswordInput'
// Reuse the Login page card, input and button styles so both pages match.
import './LoginPage.css'
import './SignupPage.css'

type SignupPageProps = {
  onLoginClick: () => void
  onHomeClick: () => void // back to the landing page
}

// One optional error message per field.
type FormErrors = {
  firstName?: string
  lastName?: string
  email?: string
  phone?: string
  password?: string
  confirmPassword?: string
}

function SignupPage({ onLoginClick, onHomeClick }: SignupPageProps) {
  // Store what the user types into each field.
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [businessName, setBusinessName] = useState('') // optional
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [errors, setErrors] = useState<FormErrors>({})
  // A message for the whole form, e.g. "An account with this email already exists."
  const [formError, setFormError] = useState('')
  // True while we wait for Supabase, so the button can't be clicked twice.
  const [submitting, setSubmitting] = useState(false)
  // True once the account exists but the email still needs confirming.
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

    const phoneError = checkUsPhone(phone)
    if (phoneError) newErrors.phone = phoneError

    // Same password rules as the "Set a new password" page (lib/accountRules.ts).
    return { ...newErrors, ...checkNewPassword(password, confirmPassword) }
  }

  // Runs when the form is submitted. Checks the form first, then asks
  // Supabase to create the account.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault() // stop the browser from reloading the page

    const newErrors = validate()
    setErrors(newErrors)
    setFormError('')
    // Any field error: stop here and let the user fix it.
    if (Object.keys(newErrors).length > 0) return

    setSubmitting(true)
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        // Saved with the account ("user metadata"). The database copies
        // these into the user's row in the profiles table automatically
        // (see supabase/profiles.sql).
        data: {
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          phone: usPhoneDigits(phone), // stored as digits only: '3125550100'
          business_name: businessName.trim(),
        },
        // Where the "confirm your email" link sends the user back to.
        emailRedirectTo: window.location.origin,
      },
    })
    setSubmitting(false)

    if (error) {
      setFormError(friendlyAuthError(error))
      return
    }

    // When email confirmation is on, Supabase does NOT say "email already
    // used" (so strangers can't find out who has an account). Instead it
    // returns a user with an empty identities list. We can tell the person
    // themselves, though.
    if (data.user && data.user.identities?.length === 0) {
      setFormError('An account with this email already exists. Try logging in instead.')
      return
    }

    // If email confirmation is OFF, Supabase logs the user in straight away
    // (data.session is filled in) and App switches to the Dashboard by itself.
    // If it's ON, there's no session yet: show "check your email".
    if (!data.session) {
      setAccountCreated(true)
    }
  }

  function goToLogin(event: MouseEvent) {
    event.preventDefault()
    onLoginClick()
  }

  // Shown when the account was created but the email still needs confirming.
  if (accountCreated) {
    return (
      <main className="login-page">
        <div className="login-card signup-success">
          <div className="signup-success-icon" aria-hidden="true">
            ✓
          </div>
          <h1 className="login-brand">Check your email</h1>
          <p className="login-subtitle">
            Welcome, {firstName.trim()}! We sent a confirmation link to{' '}
            <strong>{email.trim()}</strong>. Click it, then log in to Insurance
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
        <button type="button" className="login-link login-home-link" onClick={onHomeClick}>
          ← Back to home
        </button>
        <header className="login-header">
          <div className="login-logo" aria-hidden="true">
            {PRODUCT_INITIALS}
          </div>
          <h1 className="login-brand">Create your account</h1>
          <p className="login-subtitle">Join {PRODUCT_NAME} in a minute</p>
        </header>

        {/* noValidate turns off browser pop-ups so our own messages show */}
        <form className="login-form" onSubmit={handleSubmit} noValidate>
          {formError && (
            <p className="form-error" role="alert">
              {formError}
            </p>
          )}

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
            <label htmlFor="phone">Phone number</label>
            <input
              id="phone"
              type="tel"
              placeholder="(312) 555-0100"
              autoComplete="tel-national"
              className={errors.phone ? 'input-error' : ''}
              aria-invalid={errors.phone ? true : undefined}
              aria-describedby={errors.phone ? 'phone-error' : undefined}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
            {errors.phone && (
              <p id="phone-error" className="field-error">
                {errors.phone}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="businessName">
              Business name <span className="field-optional">(optional)</span>
            </label>
            <input
              id="businessName"
              type="text"
              autoComplete="organization"
              value={businessName}
              onChange={(event) => setBusinessName(event.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="password">Password</label>
            <PasswordInput
              id="password"
              placeholder="Create a password"
              autoComplete="new-password"
              className={errors.password ? 'input-error' : ''}
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={
                errors.password ? 'password-rules password-error' : 'password-rules'
              }
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <p id="password-rules" className="field-hint">
              {PASSWORD_RULES_TEXT}
            </p>
            {errors.password && (
              <p id="password-error" className="field-error">
                {errors.password}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="confirmPassword">Confirm password</label>
            <PasswordInput
              id="confirmPassword"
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

          <button type="submit" className="login-button" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Create account'}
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
