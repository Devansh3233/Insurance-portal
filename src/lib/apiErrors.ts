// Shared by lib/policiesApi.ts and lib/contactsApi.ts, so every "couldn't
// save / couldn't load" message in the app looks the same.

// Turns a Supabase error into an Error with a message for the screen.
// The technical details go to the browser console (F12) to help debugging.
export function failure(whatFailed: string, error: unknown): Error {
  console.error(whatFailed, error)
  return new Error(
    `${whatFailed}. Please check your internet connection and try again. ` +
      'If it keeps happening, log out and log back in.',
  )
}
