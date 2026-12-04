// Turns the user's saved data into short, plain text the AI can read.
// Only what the assistant needs goes in, so answers are faster and fewer
// personal details leave the database.

// The rows as the database sends them (only the columns index.ts asks for).
export type PolicyRow = {
  id: number
  type: string
  company: string
  policy_number: string
  effective_date: string
  expiration_date: string
  insured_name: string
  additional_insured: string | null
  company_phone: string | null
  company_email: string | null
  company_website: string | null
  company_claims_phone: string | null
  broker_agency_name: string | null
  broker_agent_name: string | null
  broker_phone: string | null
  broker_email: string | null
  premium: number | string | null
  payment_frequency: string | null
  payment_amount: number | string | null
  payment_method_type: string | null
  payment_method_last4: string | null
  next_payment_date: string | null
  renewed: boolean
  covered_item: { label?: unknown; value?: unknown }[] | null
  vehicles: { year: string; make: string; model: string; vin: string }[] | null
  drivers: { name: string; date_of_birth: string; license_number: string }[] | null
}

export type ContactRow = {
  kind: string
  name: string
  agent_name: string | null
  phone: string
  email: string
  address: string
  website: string | null
}

export type DocumentRow = {
  policy_id: number
  category: string
  file_name: string
  extracted_summary: string | null
}

// Limits, so one huge account can't make the request too big for the AI.
const MAX_POLICIES = 100
const MAX_SUMMARY_CHARS = 1500
const MAX_CONTEXT_CHARS = 60_000

// Same rule as the app (src/types.ts): "Expiring Soon" = ends within 30 days.
const EXPIRING_SOON_DAYS = 30

// Words that mean the question is about a driver's license number or date of
// birth. Only then are those details included.
const SENSITIVE_QUESTION =
  /\b(licen[cs]e|licen[cs]es|dl|dob|birth|birthday|birthdate|born|age|ages|old)\b/i

export function questionNeedsDriverDetails(question: string): boolean {
  return SENSITIVE_QUESTION.test(question)
}

// 'YYYY-MM-DD' -> days from today (negative = in the past).
function daysFrom(today: string, date: string): number {
  return Math.round((Date.parse(date) - Date.parse(today)) / (24 * 60 * 60 * 1000))
}

function statusOf(policy: PolicyRow, today: string): string {
  const daysLeft = daysFrom(today, policy.expiration_date)
  if (daysLeft < 0) return 'Expired'
  if (daysLeft <= EXPIRING_SOON_DAYS) return `Expiring Soon (${daysLeft} days left)`
  return 'Active'
}

// '1248.5' -> '$1,248.50'
function money(value: number | string | null): string {
  if (value === null || value === '') return ''
  const amount = Number(value)
  if (!Number.isFinite(amount)) return ''
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)
}

// Joins the parts that have a value: ['a', '', 'b'] -> 'a, b'
function join(parts: (string | null | undefined)[], separator = ', '): string {
  return parts.filter((part) => part && part.trim() !== '').join(separator)
}

function line(label: string, value: string): string {
  return value === '' ? '' : `${label}: ${value}\n`
}

function describePolicy(
  policy: PolicyRow,
  documents: DocumentRow[],
  today: string,
  includeDriverDetails: boolean,
): string {
  let text = `POLICY: ${policy.type}, ${policy.company}, policy #${policy.policy_number}\n`
  text += line('Status', statusOf(policy, today))
  text += line('Effective', policy.effective_date)
  text += line('Expires (renewal date)', policy.expiration_date)
  text += line('Renewal saved', policy.renewed ? 'yes' : 'no')
  text += line('Named insured', policy.insured_name)
  text += line('Additional insured', policy.additional_insured ?? '')
  text += line(
    'Insurance company contact',
    join([
      policy.company,
      policy.company_phone && `phone ${policy.company_phone}`,
      policy.company_claims_phone && `claims phone ${policy.company_claims_phone}`,
      policy.company_email && `email ${policy.company_email}`,
      policy.company_website && `website ${policy.company_website}`,
    ]),
  )
  text += line(
    'Broker',
    policy.broker_agency_name
      ? join([
          policy.broker_agency_name,
          policy.broker_agent_name && `agent ${policy.broker_agent_name}`,
          policy.broker_phone && `phone ${policy.broker_phone}`,
          policy.broker_email && `email ${policy.broker_email}`,
        ])
      : 'none listed',
  )
  text += line(
    'Payment',
    join([
      money(policy.premium) && `premium ${money(policy.premium)} for the term`,
      policy.payment_frequency ?? '',
      money(policy.payment_amount) && `${money(policy.payment_amount)} per payment`,
      policy.payment_method_type &&
        (policy.payment_method_last4
          ? `${policy.payment_method_type} ending ${policy.payment_method_last4}`
          : policy.payment_method_type),
      policy.next_payment_date && `next payment ${policy.next_payment_date}`,
    ]),
  )

  for (const item of policy.covered_item ?? []) {
    if (typeof item?.label === 'string' && typeof item?.value === 'string' && item.value.trim() !== '') {
      text += line(`Covered - ${item.label}`, item.value)
    }
  }

  const vehicles = policy.vehicles ?? []
  if (vehicles.length > 0) {
    text += 'Vehicles:\n'
    for (const vehicle of vehicles) {
      text += `- ${join([vehicle.year, vehicle.make, vehicle.model], ' ')}${vehicle.vin ? ` (VIN ${vehicle.vin})` : ''}\n`
    }
  }

  const drivers = policy.drivers ?? []
  if (drivers.length > 0) {
    text += 'Drivers:\n'
    for (const driver of drivers) {
      // License numbers and dates of birth only when the question needs them.
      const details = includeDriverDetails
        ? ` (date of birth ${driver.date_of_birth}, license #${driver.license_number})`
        : ''
      text += `- ${driver.name}${details}\n`
    }
  }

  for (const document of documents) {
    text += `Document: ${document.category}, "${document.file_name}"\n`
    const summary = (document.extracted_summary ?? '').trim()
    if (summary !== '') {
      const short = summary.length > MAX_SUMMARY_CHARS ? summary.slice(0, MAX_SUMMARY_CHARS) + '…' : summary
      text += `Dec page summary:\n${short}\n`
    }
  }

  return text
}

function describeContact(contact: ContactRow): string {
  const kind = contact.kind === 'broker' ? 'Broker' : 'Insurance company'
  return `- ${kind}: ${join([
    contact.name,
    contact.agent_name && `agent ${contact.agent_name}`,
    contact.phone && `phone ${contact.phone}`,
    contact.email && `email ${contact.email}`,
    contact.address && `address ${contact.address}`,
    contact.website && `website ${contact.website}`,
  ])}\n`
}

export function buildContext(
  policies: PolicyRow[],
  documents: DocumentRow[],
  contacts: ContactRow[],
  today: string,
  includeDriverDetails: boolean,
): string {
  let text = `TODAY: ${today}\n\nCUSTOMER DATA\n`
  text += `The customer has ${policies.length} saved ${policies.length === 1 ? 'policy' : 'policies'}.\n\n`

  for (const policy of policies.slice(0, MAX_POLICIES)) {
    const policyDocuments = documents.filter((document) => document.policy_id === policy.id)
    text += describePolicy(policy, policyDocuments, today, includeDriverDetails) + '\n'
  }

  if (contacts.length > 0) {
    text += 'SAVED CONTACTS (the customer\'s Brokers / Carriers list):\n'
    for (const contact of contacts) text += describeContact(contact)
  }

  if (text.length > MAX_CONTEXT_CHARS) {
    text = text.slice(0, MAX_CONTEXT_CHARS) + '\n[The rest of the data was cut off because it is too long.]'
  }
  return text
}
