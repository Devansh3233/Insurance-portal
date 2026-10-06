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
  coveredItem: CoveredDetail[]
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
    coveredItem: [
      { label: 'Year', value: '2022' },
      { label: 'Make', value: 'Toyota' },
      { label: 'Model', value: 'Camry' },
      { label: 'VIN', value: 'MOCKVIN0000000001' },
    ],
  },
  {
    id: 2,
    type: 'Home',
    company: 'Harborview Home Insurance',
    policyNumber: 'HOM-90341-22',
    effectiveDate: '2025-11-01',
    expirationDate: '2026-11-01',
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
    coveredItem: [
      { label: 'Vehicle', value: '2021 Freightliner Cascadia' },
      { label: 'VIN', value: 'MOCKVIN0000000006' },
      { label: 'USDOT number', value: 'USDOT-MOCK-1182' },
    ],
  },
  {
    id: 7,
    type: 'Auto',
    company: 'Pinecrest Auto Insurance',
    policyNumber: 'AUT-15560-42',
    effectiveDate: '2025-08-15',
    expirationDate: '2026-08-15',
    insuredName: 'Devansh',
    companyContact: {
      phone: '(415) 555-0180',
      email: 'care@pinecrestauto.example',
      website: 'https://www.pinecrestauto.example',
    },
    coveredItem: [
      { label: 'Year', value: '2018' },
      { label: 'Make', value: 'Honda' },
      { label: 'Model', value: 'Civic' },
      { label: 'VIN', value: 'MOCKVIN0000000007' },
    ],
  },
]

// Which "What's covered" fields each policy type has. The labels match the
// mock data above, so existing values show up in the edit form.
export const COVERED_FIELDS: Record<PolicyType, string[]> = {
  Auto: ['Year', 'Make', 'Model', 'VIN'],
  Home: ['Property address', 'Property type'],
  'Truck / Commercial Auto': ['Vehicle', 'VIN', 'USDOT number'],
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

// Used by both the summary cards and the status chart, so they always agree.
export function countByStatus(policies: Policy[], status: PolicyStatus): number {
  return policies.filter((policy) => getPolicyStatus(policy) === status).length
}
