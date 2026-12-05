// CORS: which websites may call our Edge Functions from a browser.
// Used by extract-policy and policy-chat (send-reminders and cleanup-uploads
// are only called by our scheduler, never from a browser).
//
// The allowed sites come from the Supabase secret ALLOWED_ORIGINS, a list
// separated by commas, for example:
//   https://<your-live-site>,http://localhost:5173,http://localhost:4173
// (The live address is kept in the secret, not in this file, so it never
// appears in the repo.)
//
// If ALLOWED_ORIGINS isn't set, every site is allowed, as before, and a
// warning goes to the logs, so forgetting the secret can't break the app.
//
// Why this is only a second lock: the functions also require the user's login
// token, which other websites never have. CORS additionally stops other
// websites' pages from calling the functions at all.

// The request headers supabase-js sends (same list as its default CORS headers).
const ALLOWED_HEADERS = [
  'authorization',
  'x-client-info',
  'apikey',
  'content-type',
  'x-retry-count',
  'traceparent',
  'tracestate',
  'baggage',
].join(', ')

function allowedOrigins(): string[] | null {
  const value = Deno.env.get('ALLOWED_ORIGINS')?.trim()
  if (!value) return null
  return value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, '')) // no trailing slash
    .filter((origin) => origin !== '')
}

let warned = false

// The value for Access-Control-Allow-Origin, or null if this site may not call us.
function allowOriginFor(origin: string | null): string | null {
  const allowed = allowedOrigins()
  if (allowed === null) {
    if (!warned) {
      console.warn('ALLOWED_ORIGINS secret is not set: allowing every website (CORS *)')
      warned = true
    }
    return '*'
  }
  if (origin !== null && allowed.includes(origin)) return origin
  return null
}

function corsHeaders(allowOrigin: string): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': ALLOWED_HEADERS,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    // The answer depends on the Origin header, so caches must keep them apart.
    Vary: 'Origin',
  }
}

// Wraps a function's request handler:
//   - Answers the browser's "may I?" check (an OPTIONS request) itself:
//     yes for allowed sites, 403 for others.
//   - Adds the CORS headers to every answer for an allowed site.
// Requests without an Origin header (not from a browser page) pass through
// unchanged: CORS is a browser rule, and the login check still applies.
export function withCors(
  handler: (req: Request) => Response | Promise<Response>,
): (req: Request) => Promise<Response> {
  return async (req: Request) => {
    const origin = req.headers.get('Origin')
    const allowOrigin = allowOriginFor(origin)

    if (req.method === 'OPTIONS') {
      if (allowOrigin === null) return new Response(null, { status: 403 })
      return new Response(null, { status: 204, headers: corsHeaders(allowOrigin) })
    }

    const response = await handler(req)
    if (allowOrigin === null) return response

    // Copy the answer with the CORS headers added (some Responses can't be
    // changed in place).
    const headers = new Headers(response.headers)
    for (const [name, value] of Object.entries(corsHeaders(allowOrigin))) headers.set(name, value)
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    })
  }
}
