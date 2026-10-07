// Validation rules for the policy form (used by both Edit Policy and Add Policy).
// Kept in their own file so the form component stays a manageable size and the
// rules live in exactly one place.
import type { Driver, Policy, Vehicle } from '../data/mockPolicies'
import { isVehiclePolicy } from '../data/mockPolicies'
import type { VehicleErrors } from './VehicleListEditor'
import type { DriverErrors } from './DriverListEditor'

// One optional error message per field that has rules.
export type EditErrors = {
  policyNumber?: string
  insuredName?: string
  effectiveDate?: string
  expirationDate?: string
  companyName?: string
  brokerAgencyName?: string
  brokerAgentName?: string
  vehicleList?: string // e.g. no vehicles at all
  vehicles?: Record<number, VehicleErrors> // per vehicle, by vehicle id
  driverList?: string
  drivers?: Record<number, DriverErrors> // per driver, by driver id
}

// Today's date as 'YYYY-MM-DD' in the user's time zone, so it can be
// compared with a date input's value. padStart turns '3' into '03'.
export function todayText(): string {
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

// Checks the whole draft policy. An empty result ({}) means it can be saved.
export function validate(draft: Policy): EditErrors {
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

  // Company name is required (cards and search use it); contact details are optional.
  if (draft.company.trim() === '') {
    errors.companyName = 'Insurance company name is required.'
  }

  // A broker is optional, but if one is added it needs an agency and an agent.
  if (draft.broker) {
    if (draft.broker.agencyName.trim() === '') {
      errors.brokerAgencyName = 'Agency name is required.'
    }
    if (draft.broker.agentName.trim() === '') {
      errors.brokerAgentName = 'Agent name is required.'
    }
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
