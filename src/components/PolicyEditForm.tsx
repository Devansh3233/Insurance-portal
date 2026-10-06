import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Driver, Policy, PolicyType, Vehicle } from '../data/mockPolicies'
import {
  COVERED_FIELDS,
  buildCoveredItem,
  createBlankDriver,
  createBlankVehicle,
  isVehiclePolicy,
} from '../data/mockPolicies'
import VehicleListEditor from './VehicleListEditor'
import type { VehicleErrors } from './VehicleListEditor'
import DriverListEditor from './DriverListEditor'
import type { DriverErrors } from './DriverListEditor'
import './PolicyEditForm.css'

type PolicyEditFormProps = {
  policy: Policy
  // Set when the form is opened from "+ Add Vehicle" or "+ Add Driver" on the
  // details page: the form starts with one extra blank entry ready to fill in.
  startWithNew?: 'vehicle' | 'driver' | null
  onSave: (updated: Policy) => void
  onCancel: () => void
}

// One optional error message per field that has rules.
type EditErrors = {
  policyNumber?: string
  insuredName?: string
  effectiveDate?: string
  expirationDate?: string
  vehicleList?: string // e.g. no vehicles at all
  vehicles?: Record<number, VehicleErrors> // per vehicle, by vehicle id
  driverList?: string
  drivers?: Record<number, DriverErrors> // per driver, by driver id
}

const POLICY_TYPES = Object.keys(COVERED_FIELDS) as PolicyType[]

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

// Today's date as 'YYYY-MM-DD' in the user's time zone, so it can be
// compared with a date input's value. padStart turns '3' into '03'.
function todayText(): string {
  const today = new Date()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${today.getFullYear()}-${month}-${day}`
}

// Checks every vehicle and returns errors only for the ones with blank fields.
function validateVehicles(vehicles: Vehicle[]): Record<number, VehicleErrors> {
  const result: Record<number, VehicleErrors> = {}

  for (const vehicle of vehicles) {
    const vehicleErrors: VehicleErrors = {}
    if (vehicle.year.trim() === '') vehicleErrors.year = 'Year is required.'
    if (vehicle.make.trim() === '') vehicleErrors.make = 'Make is required.'
    if (vehicle.model.trim() === '') vehicleErrors.model = 'Model is required.'
    if (vehicle.vin.trim() === '') vehicleErrors.vin = 'VIN is required.'

    if (Object.keys(vehicleErrors).length > 0) {
      result[vehicle.id] = vehicleErrors
    }
  }

  return result
}

// Checks every driver; a date of birth can't be in the future.
function validateDrivers(drivers: Driver[]): Record<number, DriverErrors> {
  const result: Record<number, DriverErrors> = {}
  const today = todayText()

  for (const driver of drivers) {
    const driverErrors: DriverErrors = {}
    if (driver.name.trim() === '') driverErrors.name = 'Name is required.'
    if (driver.dateOfBirth === '') {
      driverErrors.dateOfBirth = 'Date of birth is required.'
    } else if (driver.dateOfBirth > today) {
      driverErrors.dateOfBirth = 'Date of birth cannot be in the future.'
    }
    if (driver.licenseNumber.trim() === '') {
      driverErrors.licenseNumber = 'License number is required.'
    }

    if (Object.keys(driverErrors).length > 0) {
      result[driver.id] = driverErrors
    }
  }

  return result
}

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

  if (isVehiclePolicy(draft.type)) {
    const vehicles = draft.vehicles ?? []
    if (vehicles.length === 0) {
      errors.vehicleList = 'Add at least one vehicle.'
    }
    const vehicleErrors = validateVehicles(vehicles)
    if (Object.keys(vehicleErrors).length > 0) {
      errors.vehicles = vehicleErrors
    }

    const drivers = draft.drivers ?? []
    if (drivers.length === 0) {
      errors.driverList = 'Add at least one driver.'
    }
    const driverErrors = validateDrivers(drivers)
    if (Object.keys(driverErrors).length > 0) {
      errors.drivers = driverErrors
    }
  }

  return errors
}

function PolicyEditForm({ policy, startWithNew = null, onSave, onCancel }: PolicyEditFormProps) {
  // "draft" is a COPY of the policy that the inputs change. The real policy in
  // App is untouched until Save, which is why Cancel can simply throw it away.
  // buildCoveredItem makes sure every field for this type has an input.
  const [draft, setDraft] = useState<Policy>({
    ...policy,
    coveredItem: buildCoveredItem(policy.type, policy.coveredItem),
    vehicles: startingVehicles(policy, startWithNew === 'vehicle'),
    drivers: startingDrivers(policy, startWithNew === 'driver'),
  })
  const [errors, setErrors] = useState<EditErrors>({})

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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const newErrors = validate(draft)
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

    onSave({
      ...draft,
      policyNumber: draft.policyNumber.trim(),
      insuredName: draft.insuredName.trim(),
      // An empty box means "no additional insured", so store nothing.
      additionalInsured: additionalInsured === '' ? undefined : additionalInsured,
      coveredItem: draft.coveredItem.map((detail) => ({ ...detail, value: detail.value.trim() })),
      vehicles,
      drivers,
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
            onChange={(drivers) => setDraft({ ...draft, drivers })}
          />
        </section>
      )}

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
