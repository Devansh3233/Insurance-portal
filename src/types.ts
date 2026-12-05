// The shapes of the app's data (Policy, Vehicle, Driver...) plus the small
// helpers and lists that go with them. Every page and component imports from
// here. The policies themselves are loaded from Supabase (see lib/policiesApi.ts).

// The categories a policy can belong to. A union type means TypeScript
// will reject any other string, e.g. a typo like 'Atuo'.
export type PolicyType =
  | 'Auto'
  | 'Home'
  | 'Truck / Commercial Auto'
  | 'Business'
  | 'Life'
  | 'Health'
  | 'Other'

export type PolicyStatus = 'Active' | 'Expiring Soon' | 'Expired'

// How to reach the insurance company. The company's name stays in Policy.company.
export type CompanyContact = {
  phone: string
  email: string
  website: string
  claimsPhone?: string // "?" means optional: not every policy lists one
}

export type Broker = {
  agencyName: string
  agentName: string
  phone: string
  email: string
}

// One line of type-specific detail, e.g. { label: 'VIN', value: '...' }.
// A simple list works for every policy type, including 'Other'.
export type CoveredDetail = {
  label: string
  value: string
}

// One vehicle on an Auto or Truck / Commercial Auto policy.
// The id only needs to be unique within its policy; React uses it as the list key.
export type Vehicle = {
  id: number
  year: string
  make: string
  model: string
  vin: string
}

export type PaymentFrequency = 'Paid in full' | 'Monthly' | 'Quarterly' | 'Semi-annually' | 'Other'

export type PaymentMethodType =
  | 'Visa'
  | 'Mastercard'
  | 'American Express'
  | 'Discover'
  | 'Bank Account'
  | 'Other'

// Lists for the form's dropdowns, in display order.
export const PAYMENT_FREQUENCIES: PaymentFrequency[] = [
  'Paid in full',
  'Monthly',
  'Quarterly',
  'Semi-annually',
  'Other',
]
export const PAYMENT_METHOD_TYPES: PaymentMethodType[] = [
  'Visa',
  'Mastercard',
  'American Express',
  'Discover',
  'Bank Account',
  'Other',
]

// What a policy costs and how the customer pays for it.
// This is payment INFORMATION only, not payment processing.
// SECURITY: never store a full card number, CVV or bank account number here;
// only the method type and the last 4 digits, for recognising which card it is.
export type Payment = {
  premium: number // total premium for the policy term, in dollars
  frequency: PaymentFrequency
  paymentAmount: number // each installment, in dollars
  methodType: PaymentMethodType
  methodLast4?: string // exactly 4 digits; not used for 'Other'
  nextPaymentDate?: string // 'YYYY-MM-DD'; not used when 'Paid in full'
}

// One driver on an Auto or Truck / Commercial Auto policy.
// Date of birth + license number are sensitive personal information: in the
// database, Row Level Security makes sure only the owner can read them.
export type Driver = {
  id: number
  name: string
  dateOfBirth: string // 'YYYY-MM-DD'
  licenseNumber: string
}

// The shape of one policy, as the app uses it. The database stores it with
// different names (policy_number...) and in 3 tables (policies, vehicles,
// drivers); lib/policiesApi.ts translates between the two.
// The ids are created by the database.
export type Policy = {
  id: number
  type: PolicyType
  company: string
  policyNumber: string
  effectiveDate: string // 'YYYY-MM-DD'
  expirationDate: string // 'YYYY-MM-DD'
  insuredName: string
  additionalInsured?: string
  companyContact: CompanyContact
  broker?: Broker // optional: some policies are bought directly from the company
  payment?: Payment // optional in the type so older data still works; the form requires it
  renewed?: boolean // true once the customer has saved a renewal (see getRenewalStatus)
  coveredItem: CoveredDetail[]
  // Only used by policy types where isVehiclePolicy() is true:
  vehicles?: Vehicle[]
  drivers?: Driver[]
}

// The user's contact directory: insurance companies (carriers) and brokers.
// It's separate from the policies: changing or deleting a contact never
// changes a policy. Saved in the database's contacts table; lib/contactsApi.ts
// translates the names (agent_name <-> agentName).
export type ContactKind = 'broker' | 'carrier'

// One type for both kinds, so a single pop-up can show either list.
// The id is created by the database.
export type Contact = {
  id: number
  kind: ContactKind
  name: string // the carrier's company name, or the broker's agency name
  agentName?: string // brokers only
  phone: string
  email: string
  address: string
  website?: string // carriers only
}

// The logged-in user's own details, from the profiles table (see
// supabase/profiles.sql). lib/profilesApi.ts translates the names.
export type Profile = {
  firstName: string
  lastName: string
  phone: string // 10 digits, e.g. '3125550100', or '' if not added yet
  businessName: string // '' if none
  emailReminders: boolean // send renewal reminder emails (see supabase/reminders.sql)
}

export type DocumentCategory =
  | 'Policy Declaration'
  | 'Insurance Card'
  | 'Renewal Notice'
  | 'Proof of Insurance'
  | 'Other'

export const DOCUMENT_CATEGORIES: DocumentCategory[] = [
  'Policy Declaration',
  'Insurance Card',
  'Renewal Notice',
  'Proof of Insurance',
  'Other',
]

// The details of one uploaded file. The file itself is in Supabase Storage
// (bucket "policy-documents"); these details are a row in the documents table.
// lib/documentsApi.ts translates the names (file_name <-> fileName).
export type PolicyDocument = {
  id: number // created by the database
  policyId: number // which policy this document belongs to
  fileName: string // the original name, e.g. 'Insurance card.pdf'
  fileType: string // MIME type, e.g. 'application/pdf'
  fileSize: number // in bytes
  uploadedAt: string // ISO date-time text
  category: DocumentCategory
  storagePath: string // where the file is in the bucket: '<user id>/<policy id>/<random>.pdf'
}

// A dec page uploaded on the Add Policy page for auto-fill, before the policy
// exists. When the policy is saved, it becomes a 'Policy Declaration' document.
export type DecPageUpload = {
  storagePath: string // '<user id>/autofill/<random>.pdf'
  fileName: string
  fileType: string
  fileSize: number
  // What the AI read, saved as documents.extracted_summary. '' if auto-fill
  // didn't work (then extraction_status is saved as 'failed').
  summary: string
  extractionDone: boolean
}

export const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB in bytes

// The only file types we accept (supabase/storage.sql allows the same ones).
// PDFs and images can be shown safely in a new tab; DOCX files can't be shown
// by the browser, so they download instead. HTML or SVG files are NOT allowed:
// they could contain scripts.
export const ALLOWED_FILE_TYPES = [
  { extension: 'pdf', mimeType: 'application/pdf', label: 'PDF', canOpen: true },
  { extension: 'png', mimeType: 'image/png', label: 'PNG', canOpen: true },
  { extension: 'jpg', mimeType: 'image/jpeg', label: 'JPG', canOpen: true },
  { extension: 'jpeg', mimeType: 'image/jpeg', label: 'JPG', canOpen: true },
  {
    extension: 'docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    label: 'DOCX',
    canOpen: false,
  },
]

// 'Card.PDF' -> 'pdf'. Returns '' if there's no dot.
export function getExtension(fileName: string): string {
  const dotIndex = fileName.lastIndexOf('.')
  if (dotIndex === -1) return ''
  return fileName.slice(dotIndex + 1).toLowerCase()
}

// The allowed type matching a file name's extension, or undefined if it isn't allowed.
export function findAllowedType(fileName: string) {
  return ALLOWED_FILE_TYPES.find((type) => type.extension === getExtension(fileName))
}

// Which "What's covered" fields each policy type has. Saved values are matched
// by label, so they show up in the edit form.
// Vehicles are stored separately (see Policy.vehicles), so Auto has no fields here,
// and Truck only keeps the USDOT number, which belongs to the company, not one truck.
export const COVERED_FIELDS: Record<PolicyType, string[]> = {
  Auto: [],
  Home: ['Property address', 'Property type'],
  'Truck / Commercial Auto': ['USDOT number'],
  Business: ['Business name', 'Business address'],
  Life: ['Coverage amount', 'Beneficiary', 'Policy term'],
  Health: ['Plan name', 'Member ID', 'Plan type'],
  Other: ['Description'],
}

// Builds the covered-item list for a policy type, reusing any existing value
// with the same label (e.g. VIN carries over when switching Auto -> Truck).
// Fields the new type doesn't have are left out.
export function buildCoveredItem(type: PolicyType, existing: CoveredDetail[]): CoveredDetail[] {
  return COVERED_FIELDS[type].map((label) => {
    const match = existing.find((detail) => detail.label === label)
    return { label, value: match ? match.value : '' }
  })
}

// The policy types that list vehicles and drivers. Kept in one place so the
// details page and the edit form always agree.
export function isVehiclePolicy(type: PolicyType): boolean {
  return type === 'Auto' || type === 'Truck / Commercial Auto'
}

// A new, empty vehicle whose id is one higher than any existing one,
// so every vehicle in the list has a different id. This id is only used
// by the form (as React's list key); the database gives the real id on save.
export function createBlankVehicle(existing: Vehicle[]): Vehicle {
  let highestId = 0
  for (const vehicle of existing) {
    if (vehicle.id > highestId) highestId = vehicle.id
  }
  return { id: highestId + 1, year: '', make: '', model: '', vin: '' }
}

// Same idea as createBlankVehicle, for drivers.
export function createBlankDriver(existing: Driver[]): Driver {
  let highestId = 0
  for (const driver of existing) {
    if (driver.id > highestId) highestId = driver.id
  }
  return { id: highestId + 1, name: '', dateOfBirth: '', licenseNumber: '' }
}

// An empty policy for the Add Policy form to start from. It begins as Auto
// (the form adds one blank vehicle and driver); the user can change the type.
// id 0 is a placeholder: the database gives the policy its real id when it's saved.
export function createBlankPolicy(): Policy {
  return {
    id: 0,
    type: 'Auto',
    company: '',
    policyNumber: '',
    effectiveDate: '',
    expirationDate: '',
    insuredName: '',
    companyContact: { phone: '', email: '', website: '' },
    coveredItem: [],
  }
}

// A policy counts as "Expiring Soon" when it ends within this many days.
export const EXPIRING_SOON_DAYS = 30

// Turns 'YYYY-MM-DD' into a Date at local midnight.
// (new Date('2026-11-01') would use UTC midnight, which can show
// as the previous day in some time zones.)
export function parseDate(dateText: string): Date {
  const [year, month, day] = dateText.split('-').map(Number)
  return new Date(year, month - 1, day) // months are 0-based in JavaScript
}

// Shows a date like 'Mar 15, 2027'. Used by the policy cards and details page.
export function formatDate(dateText: string): string {
  return parseDate(dateText).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

// Shows dollars like '$1,248.00'. Intl.NumberFormat is built into JavaScript
// and adds the $ sign, thousands commas and two decimal places for us.
export function formatMoney(amount: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)
}

// 'tel:' links need just the digits: '(312) 555-0100' -> 'tel:3125550100'.
// Used by Policy Details and the Contacts pop-up.
export function phoneHref(phone: string): string {
  return 'tel:' + phone.replace(/\D/g, '') // \D = "any character that is not a digit"
}

// Website links typed by the user may not start with https://, e.g.
// 'www.example.com'. Adding it makes the link work, and also means a link can
// only ever go to a web page (never something like 'javascript:...').
export function websiteHref(website: string): string {
  if (website.startsWith('https://') || website.startsWith('http://')) return website
  return 'https://' + website
}

// 'Visa •••• 4821', 'Bank Account •••• 5678', or just 'Other'.
export function describePaymentMethod(payment: Payment): string {
  if (payment.methodType === 'Other' || !payment.methodLast4) return payment.methodType
  return `${payment.methodType} •••• ${payment.methodLast4}`
}

// The status is calculated from the expiration date instead of being stored,
// so it is always up to date: a policy changes status by itself as time passes.
export function getPolicyStatus(policy: Policy): PolicyStatus {
  const daysLeft = daysUntil(policy.expirationDate)

  if (daysLeft < 0) {
    return 'Expired'
  }
  if (daysLeft <= EXPIRING_SOON_DAYS) {
    return 'Expiring Soon'
  }
  return 'Active'
}

// Whole days from today until a 'YYYY-MM-DD' date: 0 = today, 1 = tomorrow,
// -3 = three days ago. Used for the status badges and the Dashboard's
// "Upcoming renewals" list, so both always agree.
export function daysUntil(dateText: string): number {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const msPerDay = 24 * 60 * 60 * 1000
  // Math.round handles the 23- or 25-hour days when clocks change.
  return Math.round((parseDate(dateText).getTime() - today.getTime()) / msPerDay)
}

// Days from daysUntil() as words: 'Today', 'Tomorrow', 'In 12 days',
// 'Yesterday', '3 days ago'.
export function describeDaysLeft(days: number): string {
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days === -1) return 'Yesterday'
  return days > 0 ? `In ${days} days` : `${-days} days ago`
}

export type RenewalStatus = 'Upcoming' | 'Renewed' | 'Expired'

// Builds on getPolicyStatus so the two can never disagree:
// - Expired:  the policy is past its expiration date.
// - Renewed:  the customer saved a renewal and the new term isn't ending soon.
// - Upcoming: everything else. Once a renewed term gets within 30 days of
//   ending, it shows Upcoming again, ready for next year's renewal.
export function getRenewalStatus(policy: Policy): RenewalStatus {
  const status = getPolicyStatus(policy)
  if (status === 'Expired') return 'Expired'
  if (policy.renewed && status === 'Active') return 'Renewed'
  return 'Upcoming'
}

// Used by both the summary cards and the status chart, so they always agree.
export function countByStatus(policies: Policy[], status: PolicyStatus): number {
  return policies.filter((policy) => getPolicyStatus(policy) === status).length
}
