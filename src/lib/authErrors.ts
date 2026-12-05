import type { AuthError } from '@supabase/supabase-js'

export const SAME_PASSWORD_MESSAGE =
  'Your new password must be different from your current password.'

// Supabase refuses a new password that is the same as the current one, with
// the code 'same_password'. (Older servers only say it in the message, so we
// check that too.)
export function isSamePasswordError(error: AuthError): boolean {
  return (
    error.code === 'same_password' ||
    /should be different from the old password/i.test(error.message)
  )
}

// Supabase's error messages are written for developers ("Invalid login
// credentials"). This turns the common ones into plain sentences for the user.
// Each error has a `code` that tells us exactly what went wrong.
export function friendlyAuthError(error: AuthError): string {
  if (isSamePasswordError(error)) return SAME_PASSWORD_MESSAGE

  switch (error.code) {
    case 'invalid_credentials':
      return 'Wrong email or password. Please try again.'
    case 'email_not_confirmed':
      return 'Please confirm your email first. Check your inbox for the link we sent.'
    case 'user_already_exists':
    case 'email_exists':
      return 'An account with this email already exists. Try logging in instead.'
    case 'weak_password':
      return 'That password is too weak. Use at least 8 characters, with at least one letter and one number.'
    case 'email_address_invalid':
      return 'Enter a valid email address.'
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Too many attempts. Please wait a few minutes and try again.'
    case 'signup_disabled':
      return 'New sign-ups are turned off right now.'
    case 'session_expired':
    case 'session_not_found':
      return 'This reset link has expired. Please ask for a new one.'
  }

  // No code usually means the request never reached Supabase.
  if (error.name === 'AuthRetryableFetchError' || error.status === 0) {
    return 'Could not reach the server. Check your internet connection and try again.'
  }

  // Anything else: show Supabase's own message rather than hide the problem.
  return error.message || 'Something went wrong. Please try again.'
}
