// Validation rules for the policy form (used by both Edit Policy and Add Policy).
// Kept in their own file so the form component stays a manageable size and the
// rules live in exactly one place.
import type {
  Driver,
  Payment,
  PaymentFrequency,
  PaymentMethodType,
  Policy,
  Vehicle,
} from '../types'
import { isVehiclePolicy } from '../types'
import type { VehicleErrors } from './VehicleListEditor'
import type { DriverErrors } from './DriverListEditor'

// One optional error message per field that has rules.
export type EditErrors = {
  policyNumber?: string
  insuredName?: string
  effectiveDate?: string
  expirationDate?: string
  companyName?: string
  companyPhone?: string
  companyEmail?: string
  claimsPhone?: string
  brokerAgencyName?: string
  brokerAgentName?: string
  brokerPhone?: string
  brokerEmail?: string
  vehicleList?: string // e.g. no vehicles at all
  vehicles?: Record<number, VehicleErrors> // per vehicle, by vehicle id
  driverList?: string
  drivers?: Record<number, DriverErrors> // per driver, by driver id
  paymentPremium?: string
  paymentAmount?: string
  paymentLast4?: string
  paymentNextDate?: string
}

// ---------------------------------------------------------------------------
// Premium & Payment
// ---------------------------------------------------------------------------

// The payment fields exactly as typed. Money boxes hold TEXT while typing
// (e.g. '12.' halfway through '12.50'); they become numbers on Save.
export type PaymentText = {
  premium: string
  frequency: PaymentFrequency
  paymentAmount: string
  methodType: PaymentMethodType
  methodLast4: string
  nextPaymentDate: string
}

// Fills the form from a policy's saved payment, or starts blank.
export function toPaymentText(payment: Payment | undefined): PaymentText {
  if (!payment) {
    return {
      premium: '',
      frequency: 'Monthly',
      paymentAmount: '',
      methodType: 'Visa',
      methodLast4: '',
      nextPaymentDate: '',
    }
  }
  return {
    premium: String(payment.premium),
    frequency: payment.frequency,
    paymentAmount: String(payment.paymentAmount),
    methodType: payment.methodType,
    methodLast4: payment.methodLast4 ?? '',
    nextPaymentDate: payment.nextPaymentDate ?? '',
  }
}

// Turns '1,248.50' or '$1248.5' into 1248.5. Returns null if it isn't a
// plain dollar amount (at most 2 decimal places).
export function parseMoney(text: string): number | null {
  const cleaned = text.trim().replace('$', '').replaceAll(',', '')
  // ^\d+ = one or more digits, (\.\d{1,2})? = an optional dot with 1-2 digits
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null
  return Number(cleaned)
}

// Only call this after validatePayment() found no errors.
export function fromPaymentText(text: PaymentText): Payment {
  return {
    premium: parseMoney(text.premium) ?? 0,
    frequency: text.frequency,
    paymentAmount: parseMoney(text.paymentAmount) ?? 0,
    methodType: text.methodType,
    // 'Other' has no card/account digits; 'Paid in full' has no next payment.
    methodLast4: text.methodType === 'Other' ? undefined : text.methodLast4.trim(),
    nextPaymentDate:
      text.frequency === 'Paid in full' || text.nextPaymentDate === ''
        ? undefined
        : text.nextPaymentDate,
  }
}

// Shared by the policy form and the renewal form.
export function checkMoney(text: string, fieldName: string): string | undefined {
  const amount = parseMoney(text)
  if (text.trim() === '') return `${fieldName} is required.`
  if (amount === null) return `Enter ${fieldName.toLowerCase()} as a dollar amount, e.g. 1248.00.`
  if (amount <= 0) return `${fieldName} must be more than $0.`
  return undefined
}

export function validatePayment(text: PaymentText): EditErrors {
  const errors: EditErrors = {}

  const premiumError = checkMoney(text.premium, 'Premium')
  if (premiumError) errors.paymentPremium = premiumError

  const amountError = checkMoney(text.paymentAmount, 'Payment amount')
  if (amountError) errors.paymentAmount = amountError

  // Exactly 4 digits: we only ever keep the last 4, never a full number.
  if (text.methodType !== 'Other' && !/^\d{4}$/.test(text.methodLast4.trim())) {
    errors.paymentLast4 = 'Enter exactly the last 4 digits.'
  }

  if (text.frequency !== 'Paid in full' && text.nextPaymentDate === '') {
    errors.paymentNextDate = 'Next payment date is required.'
  }

  return errors
}

// ---------------------------------------------------------------------------
// Phone and email (optional fields, but if filled in they must be valid)
// ---------------------------------------------------------------------------

// "something@something.something", the same check the Signup page uses.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Only digits plus the usual separators: spaces, ( ) . and -
const PHONE_ALLOWED_CHARACTERS = /^[\d\s().-]*$/

// Returns an error message, or undefined if the phone is blank or valid.
// '3125550100', '312-555-0100' and '(312) 555-0100' are all accepted.
export function checkPhone(phone: string): string | undefined {
  const text = phone.trim()
  if (text === '') return undefined // optional

  const digits = text.replace(/\D/g, '') // \D = "any character that is not a digit"
  if (!PHONE_ALLOWED_CHARACTERS.test(text) || digits.length !== 10) {
    return 'Enter a 10-digit phone number.'
  }
  return undefined
}

// Saves every phone the same way: '312-555-0100' -> '(312) 555-0100'.
// Only call it after checkPhone() said the number is OK.
export function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (digits === '') return ''
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`
}

// Returns an error message, or undefined if the email is blank or valid.
export function checkEmail(email: string): string | undefined {
  const text = email.trim()
  if (text === '') return undefined // optional
  if (!EMAIL_PATTERN.test(text)) {
    return 'Enter a valid email address, e.g. name@company.com.'
  }
  return undefined
}

// The CSS classes for an input: red when it has an error, highlighted when
// it was auto-filled from a dec page (see lib/decPageAutofill.ts).
export function inputClassName(error?: string, highlighted?: boolean): string {
  const classes: string[] = []
  if (error) classes.push('input-error')
  if (highlighted) classes.push('input-autofilled')
  return classes.join(' ')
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
  // Optional, but must be a valid 10-digit phone / email if filled in.
  const companyPhoneError = checkPhone(draft.companyContact.phone)
  if (companyPhoneError) errors.companyPhone = companyPhoneError
  const claimsPhoneError = checkPhone(draft.companyContact.claimsPhone ?? '')
  if (claimsPhoneError) errors.claimsPhone = claimsPhoneError
  const companyEmailError = checkEmail(draft.companyContact.email)
  if (companyEmailError) errors.companyEmail = companyEmailError

  // A broker is optional, but if one is added it needs an agency and an agent.
  if (draft.broker) {
    if (draft.broker.agencyName.trim() === '') {
      errors.brokerAgencyName = 'Agency name is required.'
    }
    if (draft.broker.agentName.trim() === '') {
      errors.brokerAgentName = 'Agent name is required.'
    }
    const brokerPhoneError = checkPhone(draft.broker.phone)
    if (brokerPhoneError) errors.brokerPhone = brokerPhoneError
    const brokerEmailError = checkEmail(draft.broker.email)
    if (brokerEmailError) errors.brokerEmail = brokerEmailError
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

// ---------------------------------------------------------------------------
// Renewal
// ---------------------------------------------------------------------------

// The renewal form's fields as typed.
export type RenewalText = {
  policyNumber: string // insurers sometimes issue a new number at renewal
  effectiveDate: string
  expirationDate: string
  premium: string
  frequency: PaymentFrequency
  paymentAmount: string
}

export type RenewalErrors = {
  policyNumber?: string
  effectiveDate?: string
  expirationDate?: string
  premium?: string
  paymentAmount?: string
}

// Same date and money rules as the policy form.
export function validateRenewal(text: RenewalText): RenewalErrors {
  const errors: RenewalErrors = {}

  if (text.policyNumber.trim() === '') {
    errors.policyNumber = 'Policy number is required.'
  }
  if (text.effectiveDate === '') {
    errors.effectiveDate = 'New effective date is required.'
  }
  if (text.expirationDate === '') {
    errors.expirationDate = 'New expiration date is required.'
  } else if (text.effectiveDate !== '' && text.expirationDate <= text.effectiveDate) {
    errors.expirationDate = 'Expiration date must be after the effective date.'
  }

  const premiumError = checkMoney(text.premium, 'Premium')
  if (premiumError) errors.premium = premiumError

  const amountError = checkMoney(text.paymentAmount, 'Payment amount')
  if (amountError) errors.paymentAmount = amountError

  return errors
}

// Returns the SAME policy (same id) with the renewal applied. Nothing is copied
// into a new policy. Only call this after validateRenewal() found no errors.
export function applyRenewal(policy: Policy, text: RenewalText): Policy {
  const payment: Payment = {
    premium: parseMoney(text.premium) ?? 0,
    frequency: text.frequency,
    paymentAmount: parseMoney(text.paymentAmount) ?? 0,
    // The payment method doesn't change with a renewal.
    methodType: policy.payment?.methodType ?? 'Other',
    methodLast4: policy.payment?.methodLast4,
    // The first payment of the new term is due when it starts; it can be
    // changed afterwards with Edit Payment Information.
    nextPaymentDate: text.frequency === 'Paid in full' ? undefined : text.effectiveDate,
  }

  return {
    ...policy,
    policyNumber: text.policyNumber.trim(),
    effectiveDate: text.effectiveDate,
    expirationDate: text.expirationDate,
    payment,
    renewed: true,
  }
}
