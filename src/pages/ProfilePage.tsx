import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Profile } from '../types'
import { checkUsPhone, formatUsPhone, usPhoneDigits } from '../lib/accountRules'
import Sidebar from '../components/Sidebar'
import type { NavItem } from '../components/Sidebar'
import FormTextField from '../components/FormTextField'
// Same layout as the other pages, same form look as Edit Policy.
import './DashboardPage.css'
import '../components/PolicyEditForm.css'
import './ProfilePage.css'

type ProfilePageProps = {
  email: string // shown, but not editable here
  profile: Profile | null // null until it has loaded
  loading: boolean
  loadError: string // '' = no error
  onRetryLoad: () => void
  // Saves to Supabase; throws an Error (with a message for the screen) if it fails.
  onSave: (profile: Profile) => Promise<void>
  onNavigate: (item: NavItem) => void
  onLogOutClick: () => void
}

function ProfilePage({
  email,
  profile,
  loading,
  loadError,
  onRetryLoad,
  onSave,
  onNavigate,
  onLogOutClick,
}: ProfilePageProps) {
  return (
    <div className="dashboard-layout">
      <Sidebar activeItem="profile" onNavigate={onNavigate} onLogOutClick={onLogOutClick} />

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <h1 className="dashboard-title">Profile / Settings</h1>
            <p className="dashboard-subtitle">Your account details.</p>
          </div>
        </header>

        {loading ? (
          <p className="dashboard-subtitle" role="status">
            Loading your profile…
          </p>
        ) : loadError || profile === null ? (
          <div className="edit-form">
            <p className="save-error" role="alert">
              {loadError || "Your profile couldn't be loaded."}
            </p>
            <div className="edit-actions">
              <button type="button" className="edit-save-button" onClick={onRetryLoad}>
                Try again
              </button>
            </div>
          </div>
        ) : (
          <ProfileForm email={email} profile={profile} onSave={onSave} />
        )}
      </main>
    </div>
  )
}

type ProfileErrors = {
  firstName?: string
  lastName?: string
  phone?: string
}

type ProfileFormProps = {
  email: string
  profile: Profile
  onSave: (profile: Profile) => Promise<void>
}

// The form itself. It only appears once the profile has loaded, so it can
// start with the saved values.
function ProfileForm({ email, profile, onSave }: ProfileFormProps) {
  const [firstName, setFirstName] = useState(profile.firstName)
  const [lastName, setLastName] = useState(profile.lastName)
  // Shown nicely formatted: '3125550100' -> '(312) 555-0100'.
  const [phone, setPhone] = useState(formatUsPhone(profile.phone))
  const [businessName, setBusinessName] = useState(profile.businessName)
  const [emailReminders, setEmailReminders] = useState(profile.emailReminders)

  const [errors, setErrors] = useState<ProfileErrors>({})
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  // Green "saved" message ('' = nothing to show).
  const [savedMessage, setSavedMessage] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return

    const newErrors: ProfileErrors = {}
    if (firstName.trim() === '') newErrors.firstName = 'First name is required.'
    if (lastName.trim() === '') newErrors.lastName = 'Last name is required.'
    const phoneError = checkUsPhone(phone)
    if (phoneError) newErrors.phone = phoneError
    setErrors(newErrors)
    setSaveError('')
    setSavedMessage('')
    if (Object.keys(newErrors).length > 0) return

    setSaving(true)
    try {
      const digits = usPhoneDigits(phone)
      await onSave({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: digits, // saved as digits only
        businessName: businessName.trim(),
        emailReminders,
      })
      setPhone(formatUsPhone(digits)) // tidy what's shown, e.g. 312.555.0100 -> (312) 555-0100
      setSavedMessage('Your profile was saved.')
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="edit-form" onSubmit={handleSubmit} noValidate>
      <section className="edit-section">
        <h2 className="edit-section-title">Your details</h2>

        <p className="profile-email">
          Email: <strong>{email}</strong>
        </p>

        <div className="edit-grid">
          <FormTextField
            id="profile-first-name"
            label="First name"
            autoComplete="given-name"
            value={firstName}
            onChange={setFirstName}
            error={errors.firstName}
          />
          <FormTextField
            id="profile-last-name"
            label="Last name"
            autoComplete="family-name"
            value={lastName}
            onChange={setLastName}
            error={errors.lastName}
          />
          <FormTextField
            id="profile-phone"
            label="Phone number"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="(312) 555-0100"
            value={phone}
            onChange={setPhone}
            error={errors.phone}
          />
          <FormTextField
            id="profile-business-name"
            label="Business name"
            autoComplete="organization"
            optional
            value={businessName}
            onChange={setBusinessName}
          />
        </div>
      </section>

      <section className="edit-section">
        <h2 className="edit-section-title">Notifications</h2>
        <label className="edit-checkbox">
          <input
            type="checkbox"
            checked={emailReminders}
            onChange={(event) => setEmailReminders(event.target.checked)}
            aria-describedby="profile-reminders-help"
          />
          Email me renewal reminders
        </label>
        <p id="profile-reminders-help" className="profile-help">
          We&apos;ll email you 30 days and 15 days before each policy renews.
        </p>
      </section>

      {saveError && (
        <p className="save-error" role="alert">
          {saveError}
        </p>
      )}
      {savedMessage && (
        <p className="profile-saved-message" role="status">
          {savedMessage}
        </p>
      )}

      <div className="edit-actions">
        <button type="submit" className="edit-save-button" disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </form>
  )
}

export default ProfilePage
