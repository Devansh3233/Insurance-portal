import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Policy, PolicyType } from '../data/mockPolicies'
import { COVERED_FIELDS, buildCoveredItem } from '../data/mockPolicies'
import './PolicyEditForm.css'

type PolicyEditFormProps = {
  policy: Policy
  onSave: (updated: Policy) => void
  onCancel: () => void
}

// One optional error message per field that has rules.
type EditErrors = {
  policyNumber?: string
  insuredName?: string
  effectiveDate?: string
  expirationDate?: string
}

const POLICY_TYPES = Object.keys(COVERED_FIELDS) as PolicyType[]

function validate(draft: Policy): EditErrors {
  const errors: EditErrors = {}

  if (draft.policyNumber.trim() === '') {
    errors.policyNumber = 'Policy number is required.'
  }
  if (draft.insuredName.trim() === '') {
    errors.insuredName = 'Insured name is required.'
  }
  if (draft.effectiveDate === '') {
    errors.effectiveDate = 'Effective date is required.'
  }
  if (draft.expirationDate === '') {
    errors.expirationDate = 'Expiration date is required.'
  } else if (draft.effectiveDate !== '' && draft.expirationDate <= draft.effectiveDate) {
    // 'YYYY-MM-DD' strings sort in date order, so comparing them as text works.
    errors.expirationDate = 'Expiration date must be after the effective date.'
  }

  return errors
}

function PolicyEditForm({ policy, onSave, onCancel }: PolicyEditFormProps) {
  // "draft" is a COPY of the policy that the inputs change. The real policy in
  // App is untouched until Save, which is why Cancel can simply throw it away.
  // buildCoveredItem makes sure every field for this type has an input.
  const [draft, setDraft] = useState<Policy>({
    ...policy,
    coveredItem: buildCoveredItem(policy.type, policy.coveredItem),
  })
  const [errors, setErrors] = useState<EditErrors>({})

  function handleTypeChange(newType: PolicyType) {
    setDraft({
      ...draft,
      type: newType,
      // Look in the draft first, then the original policy, so switching
      // Auto -> Home -> Auto brings the original Auto values back.
      coveredItem: buildCoveredItem(newType, [...draft.coveredItem, ...policy.coveredItem]),
    })
  }

  function handleCoveredChange(index: number, value: string) {
    setDraft({
      ...draft,
      // Copy the list, replacing only the one field that changed.
      coveredItem: draft.coveredItem.map((detail, i) =>
        i === index ? { ...detail, value } : detail,
      ),
    })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const newErrors = validate(draft)
    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return

    const additionalInsured = (draft.additionalInsured ?? '').trim()

    onSave({
      ...draft,
      policyNumber: draft.policyNumber.trim(),
      insuredName: draft.insuredName.trim(),
      // An empty box means "no additional insured", so store nothing.
      additionalInsured: additionalInsured === '' ? undefined : additionalInsured,
      coveredItem: draft.coveredItem.map((detail) => ({ ...detail, value: detail.value.trim() })),
    })
  }

  return (
    <form className="edit-form" onSubmit={handleSubmit} noValidate>
      <section className="edit-section">
        <h2 className="edit-section-title">Policy information</h2>
        <div className="edit-grid">
          <div className="edit-field">
            <label htmlFor="edit-type">Policy type</label>
            <select
              id="edit-type"
              value={draft.type}
              onChange={(event) => handleTypeChange(event.target.value as PolicyType)}
            >
              {POLICY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div className="edit-field">
            <label htmlFor="edit-policy-number">Policy number</label>
            <input
              id="edit-policy-number"
              type="text"
              className={errors.policyNumber ? 'input-error' : ''}
              aria-invalid={errors.policyNumber ? true : undefined}
              aria-describedby={errors.policyNumber ? 'edit-policy-number-error' : undefined}
              value={draft.policyNumber}
              onChange={(event) => setDraft({ ...draft, policyNumber: event.target.value })}
            />
            {errors.policyNumber && (
              <p id="edit-policy-number-error" className="edit-error">
                {errors.policyNumber}
              </p>
            )}
          </div>

          <div className="edit-field">
            <label htmlFor="edit-effective">Effective date</label>
            {/* A date input's value is already in our 'YYYY-MM-DD' format. */}
            <input
              id="edit-effective"
              type="date"
              className={errors.effectiveDate ? 'input-error' : ''}
              aria-invalid={errors.effectiveDate ? true : undefined}
              aria-describedby={errors.effectiveDate ? 'edit-effective-error' : undefined}
              value={draft.effectiveDate}
              onChange={(event) => setDraft({ ...draft, effectiveDate: event.target.value })}
            />
            {errors.effectiveDate && (
              <p id="edit-effective-error" className="edit-error">
                {errors.effectiveDate}
              </p>
            )}
          </div>

          <div className="edit-field">
            <label htmlFor="edit-expiration">Expiration date</label>
            <input
              id="edit-expiration"
              type="date"
              className={errors.expirationDate ? 'input-error' : ''}
              aria-invalid={errors.expirationDate ? true : undefined}
              aria-describedby={errors.expirationDate ? 'edit-expiration-error' : undefined}
              value={draft.expirationDate}
              onChange={(event) => setDraft({ ...draft, expirationDate: event.target.value })}
            />
            {errors.expirationDate && (
              <p id="edit-expiration-error" className="edit-error">
                {errors.expirationDate}
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="edit-section">
        <h2 className="edit-section-title">Insured</h2>
        <div className="edit-grid">
          <div className="edit-field">
            <label htmlFor="edit-insured">Insured name</label>
            <input
              id="edit-insured"
              type="text"
              className={errors.insuredName ? 'input-error' : ''}
              aria-invalid={errors.insuredName ? true : undefined}
              aria-describedby={errors.insuredName ? 'edit-insured-error' : undefined}
              value={draft.insuredName}
              onChange={(event) => setDraft({ ...draft, insuredName: event.target.value })}
            />
            {errors.insuredName && (
              <p id="edit-insured-error" className="edit-error">
                {errors.insuredName}
              </p>
            )}
          </div>

          <div className="edit-field">
            <label htmlFor="edit-additional">
              Additional insured <span className="edit-optional">(optional)</span>
            </label>
            <input
              id="edit-additional"
              type="text"
              value={draft.additionalInsured ?? ''}
              onChange={(event) => setDraft({ ...draft, additionalInsured: event.target.value })}
            />
          </div>
        </div>
      </section>

      <section className="edit-section">
        <h2 className="edit-section-title">What&apos;s covered</h2>
        {/* These inputs change with the policy type chosen above. */}
        <div className="edit-grid">
          {draft.coveredItem.map((detail, index) => (
            <div key={detail.label} className="edit-field">
              <label htmlFor={`edit-covered-${index}`}>{detail.label}</label>
              <input
                id={`edit-covered-${index}`}
                type="text"
                value={detail.value}
                onChange={(event) => handleCoveredChange(index, event.target.value)}
              />
            </div>
          ))}
        </div>
      </section>

      <div className="edit-actions">
        <button type="button" className="edit-cancel-button" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="edit-save-button">
          Save Changes
        </button>
      </div>
    </form>
  )
}

export default PolicyEditForm
