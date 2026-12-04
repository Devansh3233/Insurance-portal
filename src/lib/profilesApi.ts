// Loading and saving the logged-in user's profile (name, phone, business,
// and whether they want renewal reminder emails).
// The profile row is created by the database itself when the user signs up
// (see supabase/profiles.sql), so the app only ever reads and updates it.
//
// Security: Row Level Security only lets a user see and change their own row.
//
// Every function either returns the result or THROWS an Error whose message
// is safe to show on screen.
import { supabase } from './supabase'
import { failure } from './apiErrors'
import type { Profile } from '../types'

// One row of the profiles table, as the database sends it.
type ProfileRow = {
  first_name: string
  last_name: string
  phone: string | null
  business_name: string | null
  email_reminders: boolean
}

const COLUMNS = 'first_name, last_name, phone, business_name, email_reminders'

function rowToProfile(row: ProfileRow): Profile {
  return {
    firstName: row.first_name,
    lastName: row.last_name,
    phone: row.phone ?? '',
    businessName: row.business_name ?? '',
    emailReminders: row.email_reminders,
  }
}

// LOAD: the user's profile.
export async function fetchProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .select(COLUMNS)
    .eq('id', userId)
    .maybeSingle() // null (not an error) if there's no row
  if (error) throw failure("Couldn't load your profile", error)
  if (!data) {
    // Usually means supabase/profiles.sql hasn't been run yet.
    throw new Error("Your profile couldn't be found. Please contact support.")
  }
  return rowToProfile(data as ProfileRow)
}

// SAVE: updates the user's profile and returns it as saved.
export async function updateProfile(userId: string, profile: Profile): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .update({
      first_name: profile.firstName,
      last_name: profile.lastName,
      phone: profile.phone === '' ? null : profile.phone,
      business_name: profile.businessName === '' ? null : profile.businessName,
      email_reminders: profile.emailReminders,
    })
    .eq('id', userId)
    .select(COLUMNS)
    .maybeSingle()
  if (error) throw failure("Couldn't save your profile", error)
  if (!data) throw new Error("Your profile couldn't be found. Please contact support.")
  return rowToProfile(data as ProfileRow)
}
