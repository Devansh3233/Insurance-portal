// Everything the app does with policies in the database: load, create,
// update and delete. The rest of the app never talks to Supabase about
// policies directly; it calls these functions instead.
//
// Two jobs happen here:
// 1. TRANSLATING names. The database uses snake_case (policy_number), the app
//    uses camelCase (policyNumber). The "...ToRow" and "rowTo..." functions
//    convert one into the other.
// 2. KEEPING THE 3 TABLES TOGETHER. A policy's vehicles and drivers live in
//    their own tables (linked by policy_id), so every function here loads or
//    saves all three at once. The rest of the app just sees one Policy object.
//
// Security: we never send user_id. The database fills it in with the
// logged-in user's id, and Row Level Security only ever lets a user read or
// change their own rows.
//
// Every function either returns the result or THROWS an Error whose message
// is safe to show on screen.
import { supabase } from './supabase'
import { failure } from './apiErrors'
import { fetchPolicyFilePaths, removeStoredFiles } from './documentsApi'
import { isVehiclePolicy } from '../types'
import type {
  CoveredDetail,
  Driver,
  PaymentFrequency,
  PaymentMethodType,
  Policy,
  PolicyType,
  Vehicle,
} from '../types'

// ---------------------------------------------------------------------------
// What the rows look like in the database (see supabase/schema.sql).
// "null" is how the database says "empty".
// ---------------------------------------------------------------------------

type VehicleRow = {
  id: number
  policy_id: number
  year: string
  make: string
  model: string
  vin: string
}

type DriverRow = {
  id: number
  policy_id: number
  name: string
  date_of_birth: string
  license_number: string
}

// The columns we write for a policy (id, user_id and created_at are filled
// in by the database).
type PolicyFields = {
  type: PolicyType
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
  premium: number | null
  payment_frequency: PaymentFrequency | null
  payment_amount: number | null
  payment_method_type: PaymentMethodType | null
  payment_method_last4: string | null
  next_payment_date: string | null
  renewed: boolean
  covered_item: CoveredDetail[]
}

// A policy row as we read it back: the fields above plus its id.
type PolicyRow = PolicyFields & { id: number }

// ---------------------------------------------------------------------------
// Translating: app -> database
// ---------------------------------------------------------------------------

// '' (an empty text box) is stored as null, the database's "empty".
function emptyToNull(text: string | undefined): string | null {
  if (text === undefined || text.trim() === '') return null
  return text
}

function policyToRow(policy: Policy): PolicyFields {
  return {
    type: policy.type,
    company: policy.company,
    policy_number: policy.policyNumber,
    effective_date: policy.effectiveDate,
    expiration_date: policy.expirationDate,
    insured_name: policy.insuredName,
    additional_insured: emptyToNull(policy.additionalInsured),

    company_phone: emptyToNull(policy.companyContact.phone),
    company_email: emptyToNull(policy.companyContact.email),
    company_website: emptyToNull(policy.companyContact.website),
    company_claims_phone: emptyToNull(policy.companyContact.claimsPhone),

    // No broker -> all four broker columns are empty.
    broker_agency_name: policy.broker ? policy.broker.agencyName : null,
    broker_agent_name: policy.broker ? policy.broker.agentName : null,
    broker_phone: policy.broker ? emptyToNull(policy.broker.phone) : null,
    broker_email: policy.broker ? emptyToNull(policy.broker.email) : null,

    // No payment -> all payment columns are empty.
    premium: policy.payment ? policy.payment.premium : null,
    payment_frequency: policy.payment ? policy.payment.frequency : null,
    payment_amount: policy.payment ? policy.payment.paymentAmount : null,
    payment_method_type: policy.payment ? policy.payment.methodType : null,
    payment_method_last4: emptyToNull(policy.payment?.methodLast4),
    next_payment_date: emptyToNull(policy.payment?.nextPaymentDate),

    renewed: policy.renewed ?? false,
    covered_item: policy.coveredItem,
  }
}

// ---------------------------------------------------------------------------
// Translating: database -> app
// ---------------------------------------------------------------------------

function rowToVehicle(row: VehicleRow): Vehicle {
  return { id: row.id, year: row.year, make: row.make, model: row.model, vin: row.vin }
}

function rowToDriver(row: DriverRow): Driver {
  return {
    id: row.id,
    name: row.name,
    dateOfBirth: row.date_of_birth,
    licenseNumber: row.license_number,
  }
}

function rowToPolicy(row: PolicyRow, vehicleRows: VehicleRow[], driverRows: DriverRow[]): Policy {
  const policy: Policy = {
    id: row.id,
    type: row.type,
    company: row.company,
    policyNumber: row.policy_number,
    effectiveDate: row.effective_date,
    expirationDate: row.expiration_date,
    insuredName: row.insured_name,
    // "?? undefined" turns the database's null into the app's "not set".
    additionalInsured: row.additional_insured ?? undefined,
    companyContact: {
      phone: row.company_phone ?? '',
      email: row.company_email ?? '',
      website: row.company_website ?? '',
      claimsPhone: row.company_claims_phone ?? undefined,
    },
    renewed: row.renewed,
    coveredItem: row.covered_item ?? [],
  }

  // A broker exists only if its agency name was saved.
  if (row.broker_agency_name !== null) {
    policy.broker = {
      agencyName: row.broker_agency_name,
      agentName: row.broker_agent_name ?? '',
      phone: row.broker_phone ?? '',
      email: row.broker_email ?? '',
    }
  }

  // Payment info exists only if a premium was saved.
  if (row.premium !== null) {
    policy.payment = {
      // Number(...) because money columns can come back as text.
      premium: Number(row.premium),
      frequency: row.payment_frequency ?? 'Other',
      paymentAmount: Number(row.payment_amount ?? row.premium),
      methodType: row.payment_method_type ?? 'Other',
      methodLast4: row.payment_method_last4 ?? undefined,
      nextPaymentDate: row.next_payment_date ?? undefined,
    }
  }

  // Only Auto and Truck policies have vehicle and driver lists.
  if (isVehiclePolicy(row.type)) {
    policy.vehicles = vehicleRows.map(rowToVehicle)
    policy.drivers = driverRows.map(rowToDriver)
  }

  return policy
}

// Sorts rows by id (= the order they were added).
function byId(a: { id: number }, b: { id: number }): number {
  return a.id - b.id
}

// ---------------------------------------------------------------------------
// Vehicles and drivers
// ---------------------------------------------------------------------------

// Saves the policy's vehicle and driver lists so the database matches them.
//
// The form doesn't tell us which vehicles are new, changed or removed, so we
// replace the whole list, in a safe order:
//   1. Add the current list as NEW rows.
//   2. Only then delete the policy's OLD rows (every row not just added).
// If step 1 fails, nothing has been deleted, so no vehicle is ever lost.
async function saveVehiclesAndDrivers(
  policyId: number,
  policy: Policy,
): Promise<{ vehicleRows: VehicleRow[]; driverRows: DriverRow[] }> {
  // Non-vehicle policy types keep no vehicles or drivers (so changing a
  // policy from Auto to Home removes them).
  const keepLists = isVehiclePolicy(policy.type)
  const vehicles = keepLists ? (policy.vehicles ?? []) : []
  const drivers = keepLists ? (policy.drivers ?? []) : []

  // 1. Add the new rows. We leave out the form's temporary ids: the database
  //    gives each row its own id. .select() asks for the saved rows back.
  let vehicleRows: VehicleRow[] = []
  if (vehicles.length > 0) {
    const { data, error } = await supabase
      .from('vehicles')
      .insert(
        vehicles.map((vehicle) => ({
          policy_id: policyId,
          year: vehicle.year,
          make: vehicle.make,
          model: vehicle.model,
          vin: vehicle.vin,
        })),
      )
      .select()
    if (error) throw failure("Couldn't save the vehicles", error)
    vehicleRows = data as VehicleRow[]
  }

  let driverRows: DriverRow[] = []
  if (drivers.length > 0) {
    const { data, error } = await supabase
      .from('drivers')
      .insert(
        drivers.map((driver) => ({
          policy_id: policyId,
          name: driver.name,
          date_of_birth: driver.dateOfBirth,
          license_number: driver.licenseNumber,
        })),
      )
      .select()
    if (error) throw failure("Couldn't save the drivers", error)
    driverRows = data as DriverRow[]
  }

  // 2. Delete this policy's old rows: every row that we didn't just add.
  await deleteOldRows('vehicles', policyId, vehicleRows)
  await deleteOldRows('drivers', policyId, driverRows)

  return { vehicleRows: vehicleRows.sort(byId), driverRows: driverRows.sort(byId) }
}

async function deleteOldRows(
  table: 'vehicles' | 'drivers',
  policyId: number,
  rowsToKeep: { id: number }[],
): Promise<void> {
  let query = supabase.from(table).delete().eq('policy_id', policyId)
  if (rowsToKeep.length > 0) {
    // "id is not one of (5,6,7)"
    query = query.not('id', 'in', `(${rowsToKeep.map((row) => row.id).join(',')})`)
  }
  const { error } = await query
  if (error) throw failure(`Couldn't remove old ${table}`, error)
}

// ---------------------------------------------------------------------------
// The four functions the app uses
// ---------------------------------------------------------------------------

// LOAD: all of the logged-in user's policies, each with its vehicles and
// drivers. Row Level Security means the database only returns this user's
// rows, so we don't need to filter by user ourselves.
export async function fetchPolicies(): Promise<Policy[]> {
  // "vehicles(*)" asks Supabase to include each policy's vehicles in the same
  // answer (it follows the policy_id link), so it's one request, not three.
  const { data, error } = await supabase
    .from('policies')
    .select('*, vehicles(*), drivers(*)')
    .order('id')
  if (error) throw failure("Couldn't load your policies", error)

  const rows = data as (PolicyRow & { vehicles: VehicleRow[]; drivers: DriverRow[] })[]
  return rows.map((row) =>
    rowToPolicy(row, [...row.vehicles].sort(byId), [...row.drivers].sort(byId)),
  )
}

// CREATE: saves a new policy (and its vehicles and drivers) and returns it
// with the ids the database gave it.
export async function createPolicy(policy: Policy): Promise<Policy> {
  const { data, error } = await supabase
    .from('policies')
    .insert(policyToRow(policy))
    .select()
    .single() // we inserted one row, so we expect one row back
  if (error) throw failure("Couldn't save the new policy", error)
  const row = data as PolicyRow

  try {
    const { vehicleRows, driverRows } = await saveVehiclesAndDrivers(row.id, policy)
    return rowToPolicy(row, vehicleRows, driverRows)
  } catch (childError) {
    // Don't leave a half-saved policy behind: remove it again (this also
    // removes any vehicles already saved), then report the error.
    await supabase.from('policies').delete().eq('id', row.id)
    throw childError
  }
}

// UPDATE: saves changes to an existing policy (used by Edit and Renew) and
// returns the policy as saved.
export async function updatePolicy(policy: Policy): Promise<Policy> {
  const { data, error } = await supabase
    .from('policies')
    .update(policyToRow(policy))
    .eq('id', policy.id)
    .select()
  if (error) throw failure("Couldn't save your changes", error)

  // No row came back: the policy no longer exists (e.g. it was deleted in
  // another tab), or it isn't this user's.
  const rows = data as PolicyRow[]
  if (rows.length === 0) {
    throw new Error("This policy couldn't be found. It may have been deleted. Refresh the page.")
  }

  const { vehicleRows, driverRows } = await saveVehiclesAndDrivers(policy.id, policy)
  return rowToPolicy(rows[0], vehicleRows, driverRows)
}

// DELETE: removes a policy. The database removes its vehicles, drivers and
// document rows automatically ("on delete cascade" in schema.sql), but not
// the files in Storage, so we remove those ourselves:
//   1. Note where this policy's files are (before their rows disappear).
//   2. Delete the policy.
//   3. Delete the files.
// If step 2 fails, nothing has been removed at all.
export async function deletePolicy(policyId: number): Promise<void> {
  const filePaths = await fetchPolicyFilePaths(policyId)

  const { error } = await supabase.from('policies').delete().eq('id', policyId)
  if (error) throw failure("Couldn't delete the policy", error)

  await removeStoredFiles(filePaths)
}
