// Shared by lib/policiesApi.ts, lib/contactsApi.ts and lib/documentsApi.ts,
// so every "couldn't save / couldn't load" message in the app looks the same.

// The database's own limits (supabase/hardening.sql) send a message that
// starts with "LIMIT: ", written for users, e.g.
// "LIMIT: You can save up to 200 policies. ..."
const LIMIT_PREFIX = 'LIMIT: '

// The code Postgres uses when a value breaks a "check" rule: usually a text
// longer than the limits in supabase/hardening.sql (the forms check the other
// rules, such as date order, before saving).
const CHECK_VIOLATION = '23514'

// Turns a Supabase error into an Error with a message for the screen.
// The technical details go to the browser console (F12) to help debugging.
export function failure(whatFailed: string, error: unknown): Error {
  console.error(whatFailed, error)

  const details = error as { code?: unknown; message?: unknown } | null
  const message = typeof details?.message === 'string' ? details.message : ''
  if (message.startsWith(LIMIT_PREFIX)) {
    return new Error(message.slice(LIMIT_PREFIX.length))
  }
  if (details?.code === CHECK_VIOLATION) {
    return new Error(`${whatFailed}: some details are too long or not valid. Please check them and try again.`)
  }

  return new Error(
    `${whatFailed}. Please check your internet connection and try again. ` +
      'If it keeps happening, log out and log back in.',
  )
}
