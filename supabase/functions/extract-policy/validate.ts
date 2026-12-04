// Checks and cleans the AI's answer BEFORE it goes back to the browser.
// The AI is told the rules (prompt.ts), but we never just trust it: every
// field is checked here, and anything that doesn't look right becomes "",
// which the form shows as an empty box for the user to fill in.
import { COVERED_FIELDS, PAYMENT_FREQUENCIES, PAYMENT_METHOD_TYPES, POLICY_TYPES } from './prompt.ts'

// The cleaned result. Same field names as the Policy type in src/types.ts;
// every value is text ("" = not found) so the form can show it as typed.
export type ExtractedPolicy = {
  type: string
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
    frequency: string
    paymentAmount: string
    methodType: string
    methodLast4: string
  }
  vehicles: { year: string; make: string; model: string; vin: string }[]
  drivers: { name: string; dateOfBirth: string; licenseNumber: string }[]
  coveredItem: { label: string; value: string }[]
}

export class NotADecPageError extends Error {}

// Limits, so a confused answer can't fill the form with junk.
const MAX_TEXT = 200
const MAX_SUMMARY = 4000
const MAX_LIST = 20

// Any value -> trimmed text without control characters, at most `max` long.
function cleanText(value: unknown, max = MAX_TEXT): string {
  if (typeof value !== 'string') return ''
  // \p{Cc} = invisible "control" characters (except new lines, handled by trim / summary)
  return value.replace(/[\p{Cc}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
}

function cleanChoice(value: unknown, choices: string[]): string {
  const text = cleanText(value)
  return choices.includes(text) ? text : ''
}

// 'YYYY-MM-DD' that is a real calendar date, otherwise "".
function cleanDate(value: unknown): string {
  const text = cleanText(value)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return ''
  const [year, month, day] = text.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  const isReal =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  return isReal && year >= 1900 && year <= 2200 ? text : ''
}

// '$1,248.5' -> '1248.50'. Must be more than 0; otherwise "".
function cleanMoney(value: unknown): string {
  const text = cleanText(value).replace('$', '').replaceAll(',', '')
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return ''
  const amount = Number(text)
  if (amount <= 0 || amount >= 100_000_000) return ''
  return amount.toFixed(2)
}

// A US phone with 10 digits (a leading 1 is dropped), otherwise "".
// The form formats it as (312) 555-0100 when the policy is saved.
function cleanPhone(value: unknown): string {
  let digits = cleanText(value).replace(/\D/g, '')
  if (digits.length === 11 && digits.startsWith('1')) digits = digits.slice(1)
  return digits.length === 10 ? digits : ''
}

function cleanEmail(value: unknown): string {
  const text = cleanText(value)
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text) ? text : ''
}

// Websites: no spaces, and a dot somewhere (e.g. www.example.com).
function cleanWebsite(value: unknown): string {
  const text = cleanText(value)
  return /^[^\s]+\.[^\s]+$/.test(text) ? text : ''
}

// Exactly 4 digits, never more: we must never store a full card/account number.
function cleanLast4(value: unknown): string {
  const text = cleanText(value)
  return /^\d{4}$/.test(text) ? text : ''
}

// A 4-digit model year that makes sense.
function cleanYear(value: unknown): string {
  const text = cleanText(value)
  if (!/^\d{4}$/.test(text)) return ''
  const year = Number(text)
  return year >= 1900 && year <= new Date().getUTCFullYear() + 2 ? text : ''
}

// VINs: letters and digits only, upper case (older vehicles have short VINs).
function cleanVin(value: unknown): string {
  return cleanText(value).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20)
}

// Removes anything that looks like a full card or bank number (12-19 digits,
// maybe with spaces or dashes), in case the AI copied one into the summary.
function removeLongNumbers(text: string): string {
  return text.replace(/\b\d(?:[ -]?\d){11,18}\b/g, '[number removed]')
}

function asObject(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function asList(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.slice(0, MAX_LIST).map(asObject) : []
}

// Checks the AI's raw answer. Returns the cleaned policy and the coverage
// summary, or throws NotADecPageError.
export function validateExtraction(raw: unknown): { policy: ExtractedPolicy; summary: string } {
  const data = asObject(raw)
  if (data.isDecPage !== true) throw new NotADecPageError()

  const type = cleanChoice(data.type, POLICY_TYPES)
  const contact = asObject(data.companyContact)
  const broker = asObject(data.broker)
  const payment = asObject(data.payment)

  const vehicles = asList(data.vehicles)
    .map((vehicle) => ({
      year: cleanYear(vehicle.year),
      make: cleanText(vehicle.make, 50),
      model: cleanText(vehicle.model, 50),
      vin: cleanVin(vehicle.vin),
    }))
    // Skip entries where nothing was read.
    .filter((vehicle) => Object.values(vehicle).some((value) => value !== ''))

  const today = new Date().toISOString().slice(0, 10)
  const drivers = asList(data.drivers)
    .map((driver) => {
      const dateOfBirth = cleanDate(driver.dateOfBirth)
      return {
        name: cleanText(driver.name, 100),
        dateOfBirth: dateOfBirth > today ? '' : dateOfBirth, // can't be born in the future
        licenseNumber: cleanText(driver.licenseNumber, 30),
      }
    })
    .filter((driver) => Object.values(driver).some((value) => value !== ''))

  // Only the labels the form has for this policy type, each at most once.
  const allowedLabels = type === '' ? [] : COVERED_FIELDS[type]
  const coveredItem: { label: string; value: string }[] = []
  for (const item of asList(data.coveredItem)) {
    const label = cleanText(item.label)
    const value = cleanText(item.value)
    const isNew = !coveredItem.some((existing) => existing.label === label)
    if (allowedLabels.includes(label) && value !== '' && isNew) coveredItem.push({ label, value })
  }

  // The summary: the AI's plain-English text, then a tidy list of coverages.
  const summaryParts: string[] = []
  const aiSummary =
    typeof data.summary === 'string' ? data.summary.replace(/[^\P{Cc}\n]/gu, ' ').trim() : ''
  if (aiSummary !== '') summaryParts.push(aiSummary)
  const coverageLines = asList(data.coverages)
    .map((coverage) => {
      const name = cleanText(coverage.name, 100)
      const limit = cleanText(coverage.limit, 100)
      const deductible = cleanText(coverage.deductible, 100)
      if (name === '') return ''
      let line = `- ${name}`
      if (limit !== '') line += `: limit ${limit}`
      if (deductible !== '') line += `${limit !== '' ? ',' : ':'} deductible ${deductible}`
      return line
    })
    .filter((line) => line !== '')
  if (coverageLines.length > 0) summaryParts.push('Coverages:\n' + coverageLines.join('\n'))
  const summary = removeLongNumbers(summaryParts.join('\n\n')).slice(0, MAX_SUMMARY)

  const policy: ExtractedPolicy = {
    type,
    company: cleanText(data.company),
    policyNumber: cleanText(data.policyNumber, 60),
    effectiveDate: cleanDate(data.effectiveDate),
    expirationDate: cleanDate(data.expirationDate),
    insuredName: cleanText(data.insuredName),
    additionalInsured: cleanText(data.additionalInsured),
    companyContact: {
      phone: cleanPhone(contact.phone),
      email: cleanEmail(contact.email),
      website: cleanWebsite(contact.website),
      claimsPhone: cleanPhone(contact.claimsPhone),
    },
    broker: {
      agencyName: cleanText(broker.agencyName),
      agentName: cleanText(broker.agentName),
      phone: cleanPhone(broker.phone),
      email: cleanEmail(broker.email),
    },
    payment: {
      premium: cleanMoney(payment.premium),
      frequency: cleanChoice(payment.frequency, PAYMENT_FREQUENCIES),
      paymentAmount: cleanMoney(payment.paymentAmount),
      methodType: cleanChoice(payment.methodType, PAYMENT_METHOD_TYPES),
      methodLast4: cleanLast4(payment.methodLast4),
    },
    vehicles,
    drivers,
    coveredItem,
  }

  // The effective date must come before the expiration date; if the AI mixed
  // them up, leave both for the user rather than saving them the wrong way round.
  if (
    policy.effectiveDate !== '' &&
    policy.expirationDate !== '' &&
    policy.expirationDate <= policy.effectiveDate
  ) {
    policy.effectiveDate = ''
    policy.expirationDate = ''
  }

  return { policy, summary }
}
