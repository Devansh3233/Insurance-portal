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
// Date of birth + license number are sensitive personal information: the
// mock values are fictional, and a real backend must protect these fields.
export type Driver = {
  id: number
  name: string
  dateOfBirth: string // 'YYYY-MM-DD'
  licenseNumber: string
}

// The shape of one policy. When we add a backend, the database
// records should match this shape so the UI doesn't need to change.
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

// Temporary mock data. All companies, people, numbers and addresses are fictional:
// phone numbers use the reserved 555-01xx range, and emails/websites use the
// reserved ".example" domain, which never points to a real site.
// Later this will come from the user's saved policies.
export const mockPolicies: Policy[] = [
  {
    id: 1,
    type: 'Auto',
    company: 'Northbridge Mutual',
    policyNumber: 'AUT-48213-07',
    effectiveDate: '2026-03-15',
    expirationDate: '2027-03-15',
    payment: {
      premium: 1248,
      frequency: 'Monthly',
      paymentAmount: 104,
      methodType: 'Visa',
      methodLast4: '4821',
      nextPaymentDate: '2026-11-15',
    },
    insuredName: 'Devansh',
    additionalInsured: 'Jordan Lee',
    companyContact: {
      phone: '(312) 555-0100',
      email: 'support@northbridgemutual.example',
      website: 'https://www.northbridgemutual.example',
      claimsPhone: '(312) 555-0101',
    },
    broker: {
      agencyName: 'Lakeside Insurance Group',
      agentName: 'Maria Lopez',
      phone: '(312) 555-0118',
      email: 'maria.lopez@lakesideinsurance.example',
    },
    coveredItem: [],
    vehicles: [{ id: 1, year: '2022', make: 'Toyota', model: 'Camry', vin: 'MOCKVIN0000000001' }],
    drivers: [
      { id: 1, name: 'Devansh', dateOfBirth: '1998-03-14', licenseNumber: 'MOCK-DL-0001' },
      { id: 2, name: 'Jordan Lee', dateOfBirth: '1997-09-02', licenseNumber: 'MOCK-DL-0002' },
    ],
  },
  {
    id: 2,
    type: 'Home',
    company: 'Harborview Home Insurance',
    policyNumber: 'HOM-90341-22',
    effectiveDate: '2025-11-01',
    expirationDate: '2026-11-01',
    payment: {
      premium: 1860,
      frequency: 'Quarterly',
      paymentAmount: 465,
      methodType: 'Bank Account',
      methodLast4: '5678',
      nextPaymentDate: '2026-10-15',
    },
    insuredName: 'Devansh',
    additionalInsured: 'Jordan Lee',
    companyContact: {
      phone: '(217) 555-0120',
      email: 'service@harborviewhome.example',
      website: 'https://www.harborviewhome.example',
      claimsPhone: '(217) 555-0121',
    },
    broker: {
      agencyName: 'Lakeside Insurance Group',
      agentName: 'Maria Lopez',
      phone: '(312) 555-0118',
      email: 'maria.lopez@lakesideinsurance.example',
    },
    coveredItem: [
      { label: 'Property address', value: '1420 Maple Grove Lane, Springfield, IL 62704' },
      { label: 'Property type', value: 'Single-family home' },
    ],
  },
  {
    id: 3,
    type: 'Life',
    company: 'Summit Life Assurance',
    policyNumber: 'LIF-11872-55',
    effectiveDate: '2019-06-20',
    expirationDate: '2049-06-20',
    payment: {
      premium: 540,
      frequency: 'Monthly',
      paymentAmount: 45,
      methodType: 'Mastercard',
      methodLast4: '1234',
      nextPaymentDate: '2026-11-01',
    },
    insuredName: 'Devansh',
    companyContact: {
      phone: '(800) 555-0130',
      email: 'members@summitlife.example',
      website: 'https://www.summitlife.example',
    },
    coveredItem: [
      { label: 'Coverage amount', value: '$500,000' },
      { label: 'Beneficiary', value: 'Jordan Lee' },
      { label: 'Policy term', value: '30-year term' },
    ],
  },
  {
    id: 4,
    type: 'Business',
    company: 'Keystone Commercial Insurance',
    policyNumber: 'BUS-30057-14',
    effectiveDate: '2025-09-01',
    expirationDate: '2026-09-01',
    payment: {
      premium: 3200,
      frequency: 'Paid in full',
      paymentAmount: 3200,
      methodType: 'Bank Account',
      methodLast4: '9012',
    },
    insuredName: 'Brightline Studio LLC',
    additionalInsured: 'Harbor Point Properties (landlord)',
    companyContact: {
      phone: '(646) 555-0140',
      email: 'business@keystonecommercial.example',
      website: 'https://www.keystonecommercial.example',
      claimsPhone: '(646) 555-0141',
    },
    broker: {
      agencyName: 'Crestline Commercial Brokers',
      agentName: 'Daniel Kim',
      phone: '(646) 555-0155',
      email: 'daniel.kim@crestlinebrokers.example',
    },
    coveredItem: [
      { label: 'Business name', value: 'Brightline Studio LLC' },
      { label: 'Business address', value: '88 Commerce Street, Suite 300, Springfield, IL 62701' },
    ],
  },
  {
    id: 5,
    type: 'Health',
    company: 'Evergreen Health Plans',
    policyNumber: 'HLT-66520-08',
    effectiveDate: '2026-01-01',
    expirationDate: '2026-12-31',
    payment: {
      premium: 4800,
      frequency: 'Monthly',
      paymentAmount: 400,
      methodType: 'Visa',
      methodLast4: '7733',
      nextPaymentDate: '2026-11-01',
    },
    insuredName: 'Devansh',
    companyContact: {
      phone: '(888) 555-0160',
      email: 'help@evergreenhealth.example',
      website: 'https://www.evergreenhealth.example',
      claimsPhone: '(888) 555-0161',
    },
    coveredItem: [
      { label: 'Plan name', value: 'Evergreen Silver PPO' },
      { label: 'Member ID', value: 'EHP-MOCK-552190' },
      { label: 'Plan type', value: 'PPO' },
    ],
  },
  {
    id: 6,
    type: 'Truck / Commercial Auto',
    company: 'Atlas Fleet Insurance',
    policyNumber: 'TRK-72419-31',
    effectiveDate: '2025-10-20',
    expirationDate: '2026-10-20',
    payment: {
      premium: 9600,
      frequency: 'Semi-annually',
      paymentAmount: 4800,
      methodType: 'American Express',
      methodLast4: '3005',
      nextPaymentDate: '2026-10-20',
    },
    insuredName: 'Ridgeway Freight LLC',
    companyContact: {
      phone: '(214) 555-0170',
      email: 'fleet@atlasfleet.example',
      website: 'https://www.atlasfleet.example',
      claimsPhone: '(214) 555-0171',
    },
    broker: {
      agencyName: 'Crestline Commercial Brokers',
      agentName: 'Daniel Kim',
      phone: '(646) 555-0155',
      email: 'daniel.kim@crestlinebrokers.example',
    },
    coveredItem: [{ label: 'USDOT number', value: 'USDOT-MOCK-1182' }],
    vehicles: [
      { id: 1, year: '2021', make: 'Freightliner', model: 'Cascadia', vin: 'MOCKVIN0000000006' },
    ],
    drivers: [
      { id: 1, name: 'Sam Ortiz', dateOfBirth: '1985-11-23', licenseNumber: 'MOCK-CDL-0006' },
    ],
  },
  {
    id: 7,
    type: 'Auto',
    company: 'Pinecrest Auto Insurance',
    policyNumber: 'AUT-15560-42',
    effectiveDate: '2025-08-15',
    expirationDate: '2026-08-15',
    payment: {
      premium: 980,
      frequency: 'Paid in full',
      paymentAmount: 980,
      methodType: 'Discover',
      methodLast4: '4417',
    },
    insuredName: 'Devansh',
    companyContact: {
      phone: '(415) 555-0180',
      email: 'care@pinecrestauto.example',
      website: 'https://www.pinecrestauto.example',
    },
    coveredItem: [],
    vehicles: [{ id: 1, year: '2018', make: 'Honda', model: 'Civic', vin: 'MOCKVIN0000000007' }],
    drivers: [
      { id: 1, name: 'Devansh', dateOfBirth: '1998-03-14', licenseNumber: 'MOCK-DL-0001' },
    ],
  },
]

// Which "What's covered" fields each policy type has. The labels match the
// mock data above, so existing values show up in the edit form.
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
// so every vehicle in the list has a different id.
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
// id 0 is a placeholder: App gives the policy its real id when it's created.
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
const EXPIRING_SOON_DAYS = 30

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
// so it is always up to date. This means the mock policies will change
// status as real time passes.
export function getPolicyStatus(policy: Policy): PolicyStatus {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const expiration = parseDate(policy.expirationDate)
  const msPerDay = 24 * 60 * 60 * 1000
  const daysLeft = Math.round((expiration.getTime() - today.getTime()) / msPerDay)

  if (daysLeft < 0) {
    return 'Expired'
  }
  if (daysLeft <= EXPIRING_SOON_DAYS) {
    return 'Expiring Soon'
  }
  return 'Active'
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
