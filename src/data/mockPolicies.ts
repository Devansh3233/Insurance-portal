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

// The shape of one policy. When we add a backend, the database
// records should match this shape so the UI doesn't need to change.
export type Policy = {
  id: number
  type: PolicyType
  company: string
  policyNumber: string
  effectiveDate: string // 'YYYY-MM-DD'
  expirationDate: string // 'YYYY-MM-DD'
}

// Temporary mock data for the dashboard. All companies and numbers are fictional.
// Later this will come from the user's saved policies.
export const mockPolicies: Policy[] = [
  {
    id: 1,
    type: 'Auto',
    company: 'Northbridge Mutual',
    policyNumber: 'AUT-48213-07',
    effectiveDate: '2026-03-15',
    expirationDate: '2027-03-15',
  },
  {
    id: 2,
    type: 'Home',
    company: 'Harborview Home Insurance',
    policyNumber: 'HOM-90341-22',
    effectiveDate: '2025-11-01',
    expirationDate: '2026-11-01',
  },
  {
    id: 3,
    type: 'Life',
    company: 'Summit Life Assurance',
    policyNumber: 'LIF-11872-55',
    effectiveDate: '2019-06-20',
    expirationDate: '2049-06-20',
  },
  {
    id: 4,
    type: 'Business',
    company: 'Keystone Commercial Insurance',
    policyNumber: 'BUS-30057-14',
    effectiveDate: '2025-09-01',
    expirationDate: '2026-09-01',
  },
  {
    id: 5,
    type: 'Health',
    company: 'Evergreen Health Plans',
    policyNumber: 'HLT-66520-08',
    effectiveDate: '2026-01-01',
    expirationDate: '2026-12-31',
  },
  {
    id: 6,
    type: 'Truck / Commercial Auto',
    company: 'Atlas Fleet Insurance',
    policyNumber: 'TRK-72419-31',
    effectiveDate: '2025-10-20',
    expirationDate: '2026-10-20',
  },
  {
    id: 7,
    type: 'Auto',
    company: 'Pinecrest Auto Insurance',
    policyNumber: 'AUT-15560-42',
    effectiveDate: '2025-08-15',
    expirationDate: '2026-08-15',
  },
]

// A policy counts as "Expiring Soon" when it ends within this many days.
const EXPIRING_SOON_DAYS = 30

// Turns 'YYYY-MM-DD' into a Date at local midnight.
// (new Date('2026-11-01') would use UTC midnight, which can show
// as the previous day in some time zones.)
export function parseDate(dateText: string): Date {
  const [year, month, day] = dateText.split('-').map(Number)
  return new Date(year, month - 1, day) // months are 0-based in JavaScript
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
