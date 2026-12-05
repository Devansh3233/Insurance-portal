// THE ONE PLACE TO CHANGE THE PRODUCT'S NAME AND PUBLIC DETAILS.
// Everything else (the landing page, the legal pages, the sidebar, the login
// and signup pages, and even the browser tab title in index.html, through
// vite.config.ts) reads these values.

export const PRODUCT_NAME = 'Insurance Portal'

// The two letters in the small square logo of the app's sidebar and login
// pages ('Insurance Portal' -> 'IP').
export const PRODUCT_INITIALS = PRODUCT_NAME.split(/\s+/)
  .map((word) => word.charAt(0).toUpperCase())
  .join('')
  .slice(0, 2)

// Short line under the logo in the footer.
export const TAGLINE = 'All your insurance policies. One secure place.'

// The summary search engines and link previews show for the site.
export const META_DESCRIPTION =
  'Keep every insurance policy, declarations page and renewal date in one secure place. ' +
  'AI reads your dec page and fills in your policy for you, then reminds you before every renewal.'

// Where people can reach us (footer, Privacy Policy, Terms of Service).
export const CONTACT_EMAIL = 'devanshagarwal370@gmail.com'

// The live site's address.
export const SITE_URL = 'https://insurance-portal.amplify.app'
