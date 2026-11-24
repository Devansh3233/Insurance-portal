import { useState } from 'react'
import type { FormEvent } from 'react'
import type { PaymentFrequency, Policy } from '../types'
import { PAYMENT_FREQUENCIES } from '../types'
import { applyRenewal, validateRenewal } from './policyFormValidation'
import type { RenewalErrors, RenewalText } from './policyFormValidation'
import FormTextField from './FormTextField'
// Same look as the Edit Policy form.
import './PolicyEditForm.css'

type RenewalFormProps = {
  policy: Policy
  // Saves to Supabase; throws an Error if saving failed.
  onSave: (renewed: Policy) => Promise<void>
  onCancel: () => void
}

// Records that the customer renewed this policy: new dates and updated premium.
// It does NOT contact the insurance company or take any payment.
function RenewalForm({ policy, onSave, onCancel }: RenewalFormProps) {
  // Prefilled: the new term usually starts the day the current one ends,
  // and the premium often stays similar. Cancel throws this away.
  const [text, setText] = useState<RenewalText>({
    // Kept as-is unless the insurer issued a new number for the new term.
    policyNumber: policy.policyNumber,
    effectiveDate: policy.expirationDate,
    expirationDate: '',
    premium: policy.payment ? String(policy.payment.premium) : '',
    frequency: policy.payment?.frequency ?? 'Monthly',
    paymentAmount: policy.payment ? String(policy.payment.paymentAmount) : '',
  })
  const [errors, setErrors] = useState<RenewalErrors>({})
  // Same as the Edit Policy form: "Saving…" while waiting, a message if it fails.
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return

    const newErrors = validateRenewal(text)
    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return

    setSaveError('')
    setSaving(true)
    try {
      await onSave(applyRenewal(policy, text))
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
      setSaving(false)
    }
  }

  return (
    <form className="edit-form" onSubmit={handleSubmit} noValidate>
      <section className="edit-section">
        <h2 className="edit-section-title">Renew Policy</h2>
        <p className="edit-intro">
          Enter the details of the renewed policy. This updates your record of this policy; it
          does not contact {policy.company}.
        </p>

        <div className="edit-grid">
          <FormTextField
            id="renew-policy-number"
            label="Policy number (change it if the insurer gave you a new one)"
            value={text.policyNumber}
            onChange={(value) => setText({ ...text, policyNumber: value })}
            error={errors.policyNumber}
          />
          <FormTextField
            id="renew-effective"
            label="New effective date"
            type="date"
            value={text.effectiveDate}
            onChange={(value) => setText({ ...text, effectiveDate: value })}
            error={errors.effectiveDate}
          />
          <FormTextField
            id="renew-expiration"
            label="New expiration date"
            type="date"
            value={text.expirationDate}
            onChange={(value) => setText({ ...text, expirationDate: value })}
            error={errors.expirationDate}
          />
          <FormTextField
            id="renew-premium"
            label="Premium (total for the new term)"
            inputMode="decimal"
            placeholder="e.g. 1248.00"
            value={text.premium}
            onChange={(value) => setText({ ...text, premium: value })}
            error={errors.premium}
          />

          <div className="edit-field">
            <label htmlFor="renew-frequency">Payment frequency</label>
            <select
              id="renew-frequency"
              value={text.frequency}
              onChange={(event) =>
                setText({ ...text, frequency: event.target.value as PaymentFrequency })
              }
            >
              {PAYMENT_FREQUENCIES.map((frequency) => (
                <option key={frequency} value={frequency}>
                  {frequency}
                </option>
              ))}
            </select>
          </div>

          <FormTextField
            id="renew-amount"
            label="Payment amount (each payment)"
            inputMode="decimal"
            placeholder="e.g. 104.00"
            value={text.paymentAmount}
            onChange={(value) => setText({ ...text, paymentAmount: value })}
            error={errors.paymentAmount}
          />
        </div>
      </section>

      {saveError && (
        <p className="save-error" role="alert">
          {saveError}
        </p>
      )}

      <div className="edit-actions">
        <button
          type="button"
          className="edit-cancel-button"
          onClick={onCancel}
          disabled={saving}
        >
          Cancel
        </button>
        <button type="submit" className="edit-save-button" disabled={saving}>
          {saving ? 'Saving…' : 'Save Renewal'}
        </button>
      </div>
    </form>
  )
}

export default RenewalForm
