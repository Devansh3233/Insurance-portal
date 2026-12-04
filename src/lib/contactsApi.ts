// Everything the app does with Brokers / Carriers contacts in the database:
// load, add and delete. The rest of the app never talks to Supabase about
// contacts directly; it calls these functions instead.
//
// The main job here is TRANSLATING names: the database uses snake_case
// (agent_name), the app uses camelCase (agentName).
//
// Security: we never send user_id. The database fills it in with the
// logged-in user's id, and Row Level Security only ever lets a user read or
// change their own contacts.
//
// Every function either returns the result or THROWS an Error whose message
// is safe to show on screen.
import { supabase } from './supabase'
import { failure } from './apiErrors'
import type { Contact, ContactKind } from '../types'

// One row of the contacts table, as the database sends it
// (see supabase/schema.sql). "null" is how the database says "empty".
type ContactRow = {
  id: number
  kind: ContactKind
  name: string
  agent_name: string | null
  phone: string
  email: string
  address: string
  website: string | null
}

// The columns we write when adding a contact (id, user_id and created_at are
// filled in by the database).
type ContactFields = Omit<ContactRow, 'id'>

// The columns we ask for. Listing them (instead of "*") means we never pull
// user_id or created_at into the app, since it doesn't need them.
const COLUMNS = 'id, kind, name, agent_name, phone, email, address, website'

// Database row -> app Contact. A null becomes "not there" (undefined),
// which is what the app's `agentName?` and `website?` mean.
function rowToContact(row: ContactRow): Contact {
  return {
    id: row.id,
    kind: row.kind,
    name: row.name,
    agentName: row.agent_name ?? undefined,
    phone: row.phone,
    email: row.email,
    address: row.address,
    website: row.website ?? undefined,
  }
}

// App contact (without an id yet) -> database columns.
function contactToRow(contact: Omit<Contact, 'id'>): ContactFields {
  return {
    kind: contact.kind,
    name: contact.name,
    agent_name: contact.agentName ?? null,
    phone: contact.phone,
    email: contact.email,
    address: contact.address,
    website: contact.website ?? null,
  }
}

// LOAD: all of the logged-in user's contacts, brokers and carriers together.
// Row Level Security means the database only returns this user's rows, so we
// don't need to filter by user ourselves.
export async function fetchContacts(): Promise<Contact[]> {
  const { data, error } = await supabase.from('contacts').select(COLUMNS).order('id')
  if (error) throw failure("Couldn't load your contacts", error)
  return (data as ContactRow[]).map(rowToContact)
}

// ADD: saves a new contact and returns it with the id the database gave it.
export async function createContact(contact: Omit<Contact, 'id'>): Promise<Contact> {
  const { data, error } = await supabase
    .from('contacts')
    .insert(contactToRow(contact))
    .select(COLUMNS)
    .single() // we added one row, so we expect one row back
  if (error) throw failure("Couldn't save the contact", error)
  return rowToContact(data as ContactRow)
}

// DELETE: removes one contact. Policies keep their own copy of company and
// broker details, so no policy changes.
export async function deleteContact(contactId: number): Promise<void> {
  const { error } = await supabase.from('contacts').delete().eq('id', contactId)
  if (error) throw failure("Couldn't delete the contact", error)
}
