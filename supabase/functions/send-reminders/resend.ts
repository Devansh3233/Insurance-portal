// THE ONLY FILE THAT TALKS TO THE EMAIL SERVICE (Resend right now).
// To switch to another email service later, rewrite sendEmail() for its API
// and keep its inputs and output the same.
//
// Settings (Supabase secrets, never in code or git):
//   RESEND_API_KEY  - the Resend API key (required)
//   REMINDER_FROM   - the sender, e.g. 'Insurance Portal <reminders@yourdomain.com>'
//                     (optional). Until it's set, Resend's TEST sender is
//                     used, which can only email the address you signed up to
//                     Resend with.

const DEFAULT_FROM = 'Insurance Portal <onboarding@resend.dev>'

export type Email = {
  to: string
  subject: string
  html: string
  text: string
  // The same key is never sent twice by Resend (for 24 hours): one more
  // protection against duplicate emails.
  idempotencyKey: string
}

export type SendResult = { ok: true } | { ok: false; reason: string }

// Sends one email. Never throws: returns why it failed instead.
// The reason never includes the email's contents or address, so it is safe
// to write to the logs.
export async function sendEmail(email: Email): Promise<SendResult> {
  const apiKey = Deno.env.get('RESEND_API_KEY')
  if (!apiKey) return { ok: false, reason: 'RESEND_API_KEY secret is not set' }

  let response: Response
  try {
    response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': email.idempotencyKey,
      },
      body: JSON.stringify({
        from: Deno.env.get('REMINDER_FROM') || DEFAULT_FROM,
        to: [email.to],
        subject: email.subject,
        html: email.html,
        text: email.text,
      }),
      signal: AbortSignal.timeout(15_000),
    })
  } catch (error) {
    return { ok: false, reason: `could not reach Resend (${error instanceof Error ? error.name : 'error'})` }
  }

  if (response.ok) return { ok: true }

  // Resend's error has a "name" like 'validation_error' or 'rate_limit_exceeded'.
  // Only that name and the HTTP status are kept: its message can contain the
  // recipient's address, which must not go into the logs.
  let name = 'unknown_error'
  try {
    const body = await response.json()
    if (typeof body?.name === 'string') name = body.name
  } catch {
    // not JSON
  }
  return { ok: false, reason: `Resend HTTP ${response.status} ${name}` }
}
