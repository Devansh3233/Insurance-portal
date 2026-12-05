// The lock on the functions that only our scheduler (Supabase Cron) may run:
// send-reminders and cleanup-uploads. The scheduler sends the CRON_SECRET in
// the "x-cron-secret" header (see supabase/reminders_cron.sql).

// Compares two secrets in a way that takes the same time whether they match
// or not, so an attacker can't guess the secret by timing the answers.
async function secretsMatch(given: string, expected: string): Promise<boolean> {
  const encoder = new TextEncoder()
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(given)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ])
  const bytesA = new Uint8Array(a)
  const bytesB = new Uint8Array(b)
  let difference = 0
  for (let i = 0; i < bytesA.length; i++) difference |= bytesA[i] ^ bytesB[i]
  return difference === 0
}

// Returns null if the request may go ahead, or the Response to send back:
// 500 if the CRON_SECRET secret is missing, 401 for anyone without it.
export async function checkCronSecret(req: Request): Promise<Response | null> {
  const expectedSecret = Deno.env.get('CRON_SECRET')
  if (!expectedSecret) {
    console.error('CRON_SECRET secret is not set')
    return Response.json({ error: 'not_configured' }, { status: 500 })
  }
  const givenSecret = req.headers.get('x-cron-secret') ?? ''
  if (req.method !== 'POST' || !(await secretsMatch(givenSecret, expectedSecret))) {
    return Response.json({ error: 'unauthorized' }, { status: 401 })
  }
  return null
}
