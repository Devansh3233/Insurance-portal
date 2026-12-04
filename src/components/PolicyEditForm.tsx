import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Driver, Policy, PolicyType, Vehicle } from '../types'
import {
  COVERED_FIELDS,
  buildCoveredItem,
  createBlankDriver,
  createBlankVehicle,
  isVehiclePolicy,
} from '../types'
import VehicleListEditor from './VehicleListEditor'
import DriverListEditor from './DriverListEditor'
import CompanyBrokerFields from './CompanyBrokerFields'
import PaymentFields from './PaymentFields'
import {
  formatPhone,
  fromPaymentText,
  inputClassName,
  toPaymentText,
  validate,
  validatePayment,
} from './policyFormValidation'
import type { EditErrors, PaymentText } from './policyFormValidation'
import './PolicyEditForm.css'

// This one form is used both to edit a policy and to create a new one.
type PolicyEditFormProps = {
  policy: Policy
  // 'create' only changes the Save button's text; everything else is shared.
  mode?: 'edit' | 'create'
  // Set when the form is opened from "+ Add Vehicle" or "+ Add Driver" on the
  // details page: the form starts with one extra blank entry ready to fill in.
  startWithNew?: 'vehicle' | 'driver' | null
  // Add Policy auto-fill: the payment fields to start with (instead of the
  // policy's saved payment), and the ids of the inputs filled in from a dec
  // page, which are shown highlighted.
  initialPaymentText?: PaymentText
  autoFilled?: ReadonlySet<string>
  // Saves to Supabase. Returns a Promise (it takes a moment) and throws an
  // Error if saving failed.
  onSave: (updated: Policy) => Promise<void>
  onCancel: () => void
}

const POLICY_TYPES = Object.keys(COVERED_FIELDS) as PolicyType[]

// Used when nothing was auto-filled.
const NOTHING_AUTO_FILLED: ReadonlySet<string> = new Set()

// The vehicle list the form starts with.
function startingVehicles(policy: Policy, addBlank: boolean): Vehicle[] | undefined {
  if (!isVehiclePolicy(policy.type)) return policy.vehicles

  const existing = policy.vehicles ?? []
  // Always give the user at least one vehicle to fill in.
  if (addBlank || existing.length === 0) {
    return [...existing, createBlankVehicle(existing)]
  }
  return existing
}

// The driver list the form starts with (same rules as vehicles).
function startingDrivers(policy: Policy, addBlank: boolean): Driver[] | undefined {
  if (!isVehiclePolicy(policy.type)) return policy.drivers

  const existing = policy.drivers ?? []
  if (addBlank || existing.length === 0) {
    return [...existing, createBlankDriver(existing)]
  }
  return existing
}

function PolicyEditForm({
  policy,
  mode = 'edit',
  startWithNew = null,
  initialPaymentText,
  autoFilled = NOTHING_AUTO_FILLED,
  onSave,
  onCancel,
}: PolicyEditFormProps) {
  // "draft" is a COPY of the policy that the inputs change. The real policy in
  // App is untouched until Save, which is why Cancel can simply throw it away.
  // buildCoveredItem makes sure every field for this type has an input.
  const [draft, setDraft] = useState<Policy>({
    ...policy,
    coveredItem: buildCoveredItem(policy.type, policy.coveredItem),
    vehicles: startingVehicles(policy, startWithNew === 'vehicle'),
    drivers: startingDrivers(policy, startWithNew === 'driver'),
  })
  // The payment fields as typed (text), kept apart from the draft because the
  // saved policy stores money as numbers. Converted when the form is saved.
  const [paymentText, setPaymentText] = useState<PaymentText>(
    initialPaymentText ?? toPaymentText(policy.payment),
  )
  const [errors, setErrors] = useState<EditErrors>({})
  // true while waiting for Supabase to save (the buttons are disabled so the
  // policy can't be saved twice by double-clicking).
  const [saving, setSaving] = useState(false)
  // The message shown if saving failed ('' = no error).
  const [saveError, setSaveError] = useState('')

  function handleTypeChange(newType: PolicyType) {
    // Switching between Auto and Truck keeps the vehicle and driver lists as they are.
    // Switching to a vehicle type with an empty list brings back the policy's
    // original entries, or starts one blank entry.
    let vehicles = draft.vehicles
    let drivers = draft.drivers
    if (isVehiclePolicy(newType)) {
      if (vehicles === undefined || vehicles.length === 0) {
        const original = policy.vehicles ?? []
        vehicles = original.length > 0 ? original : [createBlankVehicle([])]
      }
      if (drivers === undefined || drivers.length === 0) {
        const original = policy.drivers ?? []
        drivers = original.length > 0 ? original : [createBlankDriver([])]
      }
    }

    setDraft({
      ...draft,
      type: newType,
      // Look in the draft first, then the original policy, so switching
      // Home -> Life -> Home brings the original Home values back.
      coveredItem: buildCoveredItem(newType, [...draft.coveredItem, ...policy.coveredItem]),
      vehicles,
      drivers,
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return

    // { ...a, ...b } combines both sets of error messages into one object.
    const newErrors = { ...validate(draft), ...validatePayment(paymentText) }
    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return

    const additionalInsured = (draft.additionalInsured ?? '').trim()

    // Only vehicle types keep vehicle and driver lists; other types don't store them.
    let vehicles: Vehicle[] | undefined = undefined
    let drivers: Driver[] | undefined = undefined
    if (isVehiclePolicy(draft.type)) {
      vehicles = (draft.vehicles ?? []).map((vehicle) => ({
        ...vehicle,
        year: vehicle.year.trim(),
        make: vehicle.make.trim(),
        model: vehicle.model.trim(),
        vin: vehicle.vin.trim(),
      }))
      drivers = (draft.drivers ?? []).map((driver) => ({
        ...driver,
        name: driver.name.trim(),
        licenseNumber: driver.licenseNumber.trim(),
      }))
    }

    // Phones are saved in one format: '(312) 555-0100'.
    const claimsPhone = formatPhone(draft.companyContact.claimsPhone ?? '')

    // A broker is only kept if the checkbox is on (draft.broker exists).
    let broker = draft.broker
    if (broker) {
      broker = {
        agencyName: broker.agencyName.trim(),
        agentName: broker.agentName.trim(),
        phone: formatPhone(broker.phone),
        email: broker.email.trim(),
      }
    }

    const toSave: Policy = {
      ...draft,
      policyNumber: draft.policyNumber.trim(),
      insuredName: draft.insuredName.trim(),
      company: draft.company.trim(),
      companyContact: {
        phone: formatPhone(draft.companyContact.phone),
        email: draft.companyContact.email.trim(),
        website: draft.companyContact.website.trim(),
        // Optional: store nothing when it's left blank.
        claimsPhone: claimsPhone === '' ? undefined : claimsPhone,
      },
      broker,
      payment: fromPaymentText(paymentText),
      // An empty box means "no additional insured", so store nothing.
      additionalInsured: additionalInsured === '' ? undefined : additionalInsured,
      coveredItem: draft.coveredItem.map((detail) => ({ ...detail, value: detail.value.trim() })),
      vehicles,
      drivers,
    }

    setSaveError('')
    setSaving(true)
    try {
      // On success the page closes this form, so there's nothing more to do.
      await onSave(toSave)
    } catch (error) {
      // Saving failed: keep the form open with everything the user typed,
      // and show what went wrong so they can try again.
      setSaveError(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
      setSaving(false)
    }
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
              className={inputClassName(undefined, autoFilled.has('edit-type'))}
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
              className={inputClassName(errors.policyNumber, autoFilled.has('edit-policy-number'))}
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
              className={inputClassName(errors.effectiveDate, autoFilled.has('edit-effective'))}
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
              className={inputClassName(errors.expirationDate, autoFilled.has('edit-expiration'))}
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
              className={inputClassName(errors.insuredName, autoFilled.has('edit-insured'))}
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
              className={inputClassName(undefined, autoFilled.has('edit-additional'))}
              value={draft.additionalInsured ?? ''}
              onChange={(event) => setDraft({ ...draft, additionalInsured: event.target.value })}
            />
          </div>
        </div>
      </section>

      <CompanyBrokerFields
        draft={draft}
        originalBroker={policy.broker}
        errors={errors}
        autoFilled={autoFilled}
        onChange={setDraft}
      />

      <PaymentFields
        paymentText={paymentText}
        errors={errors}
        autoFilled={autoFilled}
        onChange={setPaymentText}
      />

      {/* Auto has no fields here (only vehicles), so the section is skipped. */}
      {draft.coveredItem.length > 0 && (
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
                  className={inputClassName(undefined, autoFilled.has(`edit-covered-${index}`))}
                  value={detail.value}
                  onChange={(event) => handleCoveredChange(index, event.target.value)}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {isVehiclePolicy(draft.type) && (
        <section className="edit-section">
          <h2 className="edit-section-title">Vehicles Covered</h2>
          <VehicleListEditor
            vehicles={draft.vehicles ?? []}
            errors={errors.vehicles ?? {}}
            listError={errors.vehicleList}
            autoFilled={autoFilled}
            onChange={(vehicles) => setDraft({ ...draft, vehicles })}
          />
        </section>
      )}

      {isVehiclePolicy(draft.type) && (
        <section className="edit-section">
          <h2 className="edit-section-title">Drivers</h2>
          <DriverListEditor
            drivers={draft.drivers ?? []}
            errors={errors.drivers ?? {}}
            listError={errors.driverList}
            autoFilled={autoFilled}
            onChange={(drivers) => setDraft({ ...draft, drivers })}
          />
        </section>
      )}

      {saveError && (
        // role="alert" makes screen readers read the message out right away.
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
          {saving ? 'Saving…' : mode === 'create' ? 'Create Policy' : 'Save Changes'}
        </button>
      </div>
    </form>
  )
}

export default PolicyEditForm
