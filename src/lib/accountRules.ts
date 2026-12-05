// Rules shared by the Signup, Profile / Settings and "Set a new password"
// pages, so they can never disagree.

// Turns what the user typed into the 10 digits we store:
// '(312) 555-0100', '312.555.0100' and '+1 312 555 0100' all -> '3125550100'.
// Returns '' if it isn't a valid US number (check with checkUsPhone first).
export function usPhoneDigits(text: string): string {
  let digits = text.replace(/\D/g, '') // \D = "any character that is not a digit"
  // A leading 1 is the US country code: drop it.
  if (digits.length === 11 && digits.startsWith('1')) digits = digits.slice(1)
  // US numbers: 10 digits, and neither the area code nor the next 3 digits
  // can start with 0 or 1.
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(digits) ? digits : ''
}

// Returns an error message, or undefined if the phone number is OK.
// The phone is REQUIRED on these pages.
export function checkUsPhone(text: string): string | undefined {
  if (text.trim() === '') return 'Phone number is required.'
  // Only digits, spaces, brackets, dots, dashes and a leading + are allowed.
  if (!/^\+?[\d\s().-]+$/.test(text.trim()) || usPhoneDigits(text) === '') {
    return 'Enter a valid US phone number, e.g. (312) 555-0100.'
  }
  return undefined
}

// '3125550100' -> '(312) 555-0100', for showing a stored number.
export function formatUsPhone(digits: string): string {
  if (digits.length !== 10) return digits
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`
}

export type NewPasswordErrors = {
  password?: string
  confirmPassword?: string
}

// The password rules, in one place so every page agrees:
// at least 8 characters, with at least one letter and one number.
// Supabase checks the same rules on its side (Authentication > Sign In /
// Providers > Email), so they can't be skipped by going around the app.
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_RULES_TEXT = 'At least 8 characters, with a letter and a number.'

// Returns an error message, or undefined if the password follows the rules.
export function checkPasswordRules(password: string): string | undefined {
  if (password === '') return 'Password is required.'
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`
  }
  // [a-z] with the "i" flag = any letter, upper or lower case. \d = any digit.
  if (!/[a-z]/i.test(password) || !/\d/.test(password)) {
    return 'Password must include at least one letter and one number.'
  }
  return undefined
}

// The checks for a new password plus its "Confirm" box (Signup and
// "Set a new password").
export function checkNewPassword(password: string, confirmPassword: string): NewPasswordErrors {
  const errors: NewPasswordErrors = {}
  const passwordError = checkPasswordRules(password)
  if (passwordError) errors.password = passwordError

  if (confirmPassword === '') {
    errors.confirmPassword = 'Please confirm your password.'
  } else if (confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match.'
  }
  return errors
}

// The password-reset email links back to our app with this in the address
// ('https://our-site/?reset-password'), so App knows to show the
// "Set a new password" page.
export const RESET_PASSWORD_PARAM = 'reset-password'

// Simple check for "something@something.something".
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
