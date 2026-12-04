// Dec page auto-fill, browser side:
//   1. readDecPage() asks our Supabase Edge Function "extract-policy"
//      (supabase/functions/extract-policy) to read an uploaded dec page.
//   2. buildAutofill() turns its answer into starting values for the
//      Add Policy form, plus the ids of the inputs that were filled in, so
//      the form can highlight them.
// Nothing here saves anything: the user reviews the form and clicks Create Policy.
import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type { PaymentText } from '../components/policyFormValidation'
import type { Driver, PaymentFrequency, PaymentMethodType, Policy, PolicyType, Vehicle } from '../types'
import { COVERED_FIELDS, createBlankPolicy, isVehiclePolicy } from '../types'

// What the function sends back (see validate.ts in the function).
// Every value is text; '' means "not found on the document".
export type ExtractedPolicy = {
  type: PolicyType | ''
  company: string
  policyNumber: string
  effectiveDate: string
  expirationDate: string
  insuredName: string
  additionalInsured: string
  companyContact: { phone: string; email: string; website: string; claimsPhone: string }
  broker: { agencyName: string; agentName: string; phone: string; email: string }
  payment: {
    premium: string
    frequency: PaymentFrequency | ''
    paymentAmount: string
    methodType: PaymentMethodType | ''
    methodLast4: string
  }
  vehicles: { year: string; make: string; model: string; vin: string }[]
  drivers: { name: string; dateOfBirth: string; licenseNumber: string }[]
  coveredItem: { label: string; value: string }[]
}

export type DecPageReading = {
  policy: ExtractedPolicy
  summary: string // plain-English coverage summary
}

const GENERIC_ERROR = 'Auto-fill is not working right now. Please try again, or fill in the form yourself.'

// How long the browser waits for the function. The function itself always
// answers within Supabase's 150-second limit (it retries, and switches to a
// lighter AI model, inside that time), so this is just a safety net.
const READ_TIMEOUT_MS = 155_000

// Asks the Edge Function to read a dec page the user already uploaded.
// Throws an Error with a friendly message if it couldn't.
export async function readDecPage(storagePath: string): Promise<DecPageReading> {
  // invoke() sends the logged-in user's token automatically, so the function
  // knows who is asking.
  const started = Date.now()
  const { data, error } = await supabase.functions.invoke('extract-policy', {
    body: { storage_path: storagePath },
    timeout: READ_TIMEOUT_MS,
  })

  if (error) {
    console.error('extract-policy failed', error)
    // The function answered with an error: use its friendly message.
    if (error instanceof FunctionsHttpError) {
      const response = error.context as Response
      if (response.status === 401) throw new Error('You are logged out. Please log in again.')
      let message = ''
      try {
        const body = await response.json()
        if (typeof body?.message === 'string') message = body.message
      } catch {
        // not JSON: use the generic message
      }
      throw new Error(message || GENERIC_ERROR)
    }
    // Gave up waiting, or couldn't reach the function at all (offline, or it
    // isn't deployed yet).
    if (Date.now() - started >= READ_TIMEOUT_MS) {
      throw new Error('Reading your dec page took too long. Please try again in a minute.')
    }
    throw new Error(GENERIC_ERROR)
  }

  if (!data || typeof data !== 'object' || !data.policy) throw new Error(GENERIC_ERROR)
  return { policy: data.policy as ExtractedPolicy, summary: String(data.summary ?? '') }
}

export type Autofill = {
  policy: Policy
  paymentText: PaymentText
  // The ids of the form inputs that got a value from the dec page.
  filledIds: Set<string>
}

// Turns what the AI read into the form's starting values. Anything the AI
// didn't find stays blank (or the form's usual default).
export function buildAutofill(extracted: ExtractedPolicy): Autofill {
  const filledIds = new Set<string>()
  // Records an input as auto-filled when its value isn't empty.
  function filled(inputId: string, value: string): string {
    if (value !== '') filledIds.add(inputId)
    return value
  }

  const blank = createBlankPolicy()
  // No (known) type on the document: keep the form's default (Auto).
  const knownType = extracted.type !== '' && extracted.type in COVERED_FIELDS
  const type: PolicyType = knownType ? (extracted.type as PolicyType) : blank.type
  if (knownType) filledIds.add('edit-type')

  // Vehicles and drivers get ids 1, 2, 3... (the form only uses them as list keys).
  let vehicles: Vehicle[] | undefined = undefined
  let drivers: Driver[] | undefined = undefined
  if (isVehiclePolicy(type)) {
    vehicles = extracted.vehicles.map((vehicle, index) => {
      const id = index + 1
      return {
        id,
        year: filled(`vehicle-${id}-year`, vehicle.year),
        make: filled(`vehicle-${id}-make`, vehicle.make),
        model: filled(`vehicle-${id}-model`, vehicle.model),
        vin: filled(`vehicle-${id}-vin`, vehicle.vin),
      }
    })
    drivers = extracted.drivers.map((driver, index) => {
      const id = index + 1
      return {
        id,
        name: filled(`driver-${id}-name`, driver.name),
        dateOfBirth: filled(`driver-${id}-dateOfBirth`, driver.dateOfBirth),
        licenseNumber: filled(`driver-${id}-licenseNumber`, driver.licenseNumber),
      }
    })
  }

  // The form shows the type's fields in COVERED_FIELDS order, with ids
  // edit-covered-0, edit-covered-1...
  const coveredItem = COVERED_FIELDS[type].map((label, index) => {
    const match = extracted.coveredItem.find((item) => item.label === label)
    return { label, value: filled(`edit-covered-${index}`, match ? match.value : '') }
  })

  // A broker is only added if the dec page lists one.
  const b = extracted.broker
  const hasBroker = [b.agencyName, b.agentName, b.phone, b.email].some((value) => value !== '')
  const c = extracted.companyContact

  const policy: Policy = {
    ...blank,
    type,
    company: filled('edit-company', extracted.company),
    policyNumber: filled('edit-policy-number', extracted.policyNumber),
    effectiveDate: filled('edit-effective', extracted.effectiveDate),
    expirationDate: filled('edit-expiration', extracted.expirationDate),
    insuredName: filled('edit-insured', extracted.insuredName),
    additionalInsured: filled('edit-additional', extracted.additionalInsured),
    companyContact: {
      phone: filled('edit-company-phone', c.phone),
      email: filled('edit-company-email', c.email),
      website: filled('edit-company-website', c.website),
      claimsPhone: filled('edit-company-claims', c.claimsPhone),
    },
    broker: hasBroker
      ? {
          agencyName: filled('edit-broker-agency', b.agencyName),
          agentName: filled('edit-broker-agent', b.agentName),
          phone: filled('edit-broker-phone', b.phone),
          email: filled('edit-broker-email', b.email),
        }
      : undefined,
    coveredItem,
    vehicles,
    drivers,
  }

  const p = extracted.payment
  if (p.frequency !== '') filledIds.add('edit-frequency')
  if (p.methodType !== '') filledIds.add('edit-method')
  const paymentText: PaymentText = {
    premium: filled('edit-premium', p.premium),
    // Not on the document: the form's usual defaults, for the user to check.
    frequency: p.frequency === '' ? 'Monthly' : p.frequency,
    paymentAmount: filled('edit-payment-amount', p.paymentAmount),
    methodType: p.methodType === '' ? 'Visa' : p.methodType,
    methodLast4: filled('edit-last4', p.methodLast4),
    nextPaymentDate: '',
  }

  return { policy, paymentText, filledIds }
}
