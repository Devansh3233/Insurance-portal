// Supabase Edge Function "send-reminders": emails customers when a policy is
// 30 days and 15 days from its renewal (expiration) date.
//
// Who can run it: ONLY callers that send the right secret in the
// "x-cron-secret" header (our daily Supabase Cron job, see
// supabase/reminders_cron.sql). Everyone else gets 401. It's deployed with
// --no-verify-jwt because the cron job has no user login: this secret replaces it.
//
// How it's called:
//   POST  {}                     send today's reminders now
//   POST  { "dry_run": true }    only REPORT what would be sent (no emails)
//   POST  { "scheduled": true }  what the cron job sends: only runs at
//                                8 AM Pacific (see "8 AM Pacific" below)
//
// What it does:
//   1. Finds every policy that ends in 28-30 days (30-day reminder) or
//      13-15 days (15-day reminder). The 2 extra days catch up on any day the
//      job didn't run.
//   2. Skips reminders already sent (table reminders_sent) and users who
//      turned reminders off (profiles.email_reminders = false).
//   3. Sends each email through Resend (resend.ts) and records it.
//   4. Logs a summary. Never logs email contents or addresses.
import { withSupabase } from 'npm:@supabase/server@1'
import { buildReminderEmail } from './email.ts'
import { sendEmail } from './resend.ts'

// [reminder type, earliest days left, latest days left]
const REMINDERS: [ReminderType, number, number][] = [
  ['30_days', 28, 30],
  ['15_days', 13, 15],
]
type ReminderType = '30_days' | '15_days'

const TIME_ZONE = 'America/Los_Angeles'
const SEND_HOUR = 8 // 8 AM Pacific

// Resend allows only a few emails per second: wait this long between emails.
const PAUSE_BETWEEN_EMAILS_MS = 600
// Supabase stops a function after 150 seconds. Stop sending well before that;
// anything not sent yet goes out on the next run (the 2 catch-up days).
const TIME_BUDGET_MS = 110_000

type PolicyRow = {
  id: number
  user_id: string
  type: string
  company: string
  policy_number: string
  expiration_date: string
  broker_agency_name: string | null
  broker_agent_name: string | null
  broker_phone: string | null
  broker_email: string | null
}

// Today's date and hour in Pacific time (handles summer/winter time).
function pacificNow(): { date: string; hour: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date())
      .map((part) => [part.type, part.value]),
  )
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) }
}

// 'YYYY-MM-DD' + days -> 'YYYY-MM-DD'
function addDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10)
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / (24 * 60 * 60 * 1000))
}

function reminderFor(daysLeft: number): ReminderType | null {
  for (const [type, earliest, latest] of REMINDERS) {
    if (daysLeft >= earliest && daysLeft <= latest) return type
  }
  return null
}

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

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export default {
  // auth: 'none' because there's no user login here: the CRON_SECRET check
  // below is the lock. ctx.supabaseAdmin uses the project's secret key
  // (server permissions, bypasses RLS) to read every user's policies.
  fetch: withSupabase({ auth: 'none', cors: 'disabled' }, async (req, ctx) => {
    const started = Date.now()

    // 1. Only our scheduler may run this.
    const expectedSecret = Deno.env.get('CRON_SECRET')
    if (!expectedSecret) {
      console.error('CRON_SECRET secret is not set')
      return Response.json({ error: 'not_configured' }, { status: 500 })
    }
    const givenSecret = req.headers.get('x-cron-secret') ?? ''
    if (req.method !== 'POST' || !(await secretsMatch(givenSecret, expectedSecret))) {
      return Response.json({ error: 'unauthorized' }, { status: 401 })
    }

    let body: { dry_run?: unknown; scheduled?: unknown } = {}
    try {
      body = await req.json()
    } catch {
      // no body: use the defaults
    }
    const dryRun = body?.dry_run === true
    const { date: today, hour } = pacificNow()

    // 8 AM Pacific: the cron job runs at both 15:00 and 16:00 UTC, because
    // 8 AM Pacific is 15:00 UTC in summer and 16:00 UTC in winter. Whichever
    // run isn't 8 AM in California does nothing.
    if (body?.scheduled === true && hour !== SEND_HOUR) {
      return Response.json({ skipped: `It's ${hour}:00 in California, not ${SEND_HOUR}:00.` })
    }

    const db = ctx.supabaseAdmin

    // 2. Policies ending inside one of the reminder windows.
    const { data: policyData, error: policyError } = await db
      .from('policies')
      .select(
        'id, user_id, type, company, policy_number, expiration_date, ' +
          'broker_agency_name, broker_agent_name, broker_phone, broker_email',
      )
      .gte('expiration_date', addDays(today, 13))
      .lte('expiration_date', addDays(today, 30))
    if (policyError) {
      console.error('Loading policies failed', policyError)
      return Response.json({ error: 'load_failed' }, { status: 500 })
    }
    const candidates = (policyData as unknown as PolicyRow[])
      .map((policy) => {
        const daysLeft = daysBetween(today, policy.expiration_date)
        return { policy, daysLeft, type: reminderFor(daysLeft) }
      })
      .filter((item): item is { policy: PolicyRow; daysLeft: number; type: ReminderType } => item.type !== null)

    const summary = {
      today,
      dry_run: dryRun,
      due: candidates.length,
      sent: 0,
      already_sent: 0,
      turned_off: 0,
      failed: 0,
      postponed: 0, // ran out of time; they go out on the next run
    }
    if (candidates.length === 0) {
      console.log('Reminders summary', JSON.stringify(summary))
      return Response.json(summary)
    }

    // 3. Which of these were already sent, and who turned reminders off.
    const policyIds = candidates.map((item) => item.policy.id)
    const userIds = [...new Set(candidates.map((item) => item.policy.user_id))]
    const [sentResult, profileResult] = await Promise.all([
      db.from('reminders_sent').select('policy_id, reminder_type, expiration_date').in('policy_id', policyIds),
      db.from('profiles').select('id, first_name, email_reminders').in('id', userIds),
    ])
    if (sentResult.error || profileResult.error) {
      // Most likely supabase/reminders.sql hasn't been run yet.
      console.error('Loading reminder data failed (has reminders.sql been run?)', sentResult.error ?? profileResult.error)
      return Response.json({ error: 'load_failed' }, { status: 500 })
    }
    const alreadySent = new Set(
      (sentResult.data ?? []).map((row) => `${row.policy_id}|${row.reminder_type}|${row.expiration_date}`),
    )
    const profiles = new Map((profileResult.data ?? []).map((row) => [row.id as string, row]))

    // Each user's email address (from Supabase Auth), looked up once per user.
    const emails = new Map<string, string | null>()
    async function emailOf(userId: string): Promise<string | null> {
      if (!emails.has(userId)) {
        const { data, error } = await db.auth.admin.getUserById(userId)
        emails.set(userId, error ? null : (data.user?.email ?? null))
      }
      return emails.get(userId) ?? null
    }

    const wouldSend: { policy_id: number; reminder_type: ReminderType; days_left: number }[] = []
    const failures: string[] = []

    // 4. Send.
    for (const { policy, daysLeft, type } of candidates) {
      const key = `${policy.id}|${type}|${policy.expiration_date}`
      if (alreadySent.has(key)) {
        summary.already_sent++
        continue
      }
      const profile = profiles.get(policy.user_id)
      if (profile?.email_reminders === false) {
        summary.turned_off++
        continue
      }
      if (dryRun) {
        wouldSend.push({ policy_id: policy.id, reminder_type: type, days_left: daysLeft })
        continue
      }
      if (Date.now() - started > TIME_BUDGET_MS) {
        summary.postponed++
        continue
      }

      const to = await emailOf(policy.user_id)
      if (!to) {
        summary.failed++
        failures.push(`policy ${policy.id}: no email address for this user`)
        continue
      }

      // Save the record FIRST. The database's "never twice" rule refuses it if
      // another run already sent this reminder, and then we don't send.
      const { error: claimError } = await db.from('reminders_sent').insert({
        policy_id: policy.id,
        reminder_type: type,
        expiration_date: policy.expiration_date,
      })
      if (claimError) {
        if (claimError.code === '23505') {
          summary.already_sent++ // 23505 = "already exists"
        } else {
          summary.failed++
          failures.push(`policy ${policy.id}: couldn't record reminder (${claimError.code})`)
        }
        continue
      }

      const email = buildReminderEmail({
        firstName: String(profile?.first_name ?? ''),
        daysLeft,
        policyType: policy.type,
        company: policy.company,
        policyNumber: policy.policy_number,
        expirationDate: policy.expiration_date,
        broker: policy.broker_agency_name
          ? {
              agencyName: policy.broker_agency_name,
              agentName: policy.broker_agent_name ?? '',
              phone: policy.broker_phone ?? '',
              email: policy.broker_email ?? '',
            }
          : null,
      })
      // The date is part of the key, so a failed email can be retried on another day.
      const result = await sendEmail({ to, ...email, idempotencyKey: `reminder-${key}|${today}` })

      if (result.ok) {
        summary.sent++
      } else {
        summary.failed++
        failures.push(`policy ${policy.id} (${type}): ${result.reason}`)
        // Not sent: remove the record so the next run tries again.
        const { error: undoError } = await db
          .from('reminders_sent')
          .delete()
          .match({ policy_id: policy.id, reminder_type: type, expiration_date: policy.expiration_date })
        if (undoError) console.error(`Couldn't undo reminder record for policy ${policy.id}`, undoError)
      }
      await sleep(PAUSE_BETWEEN_EMAILS_MS)
    }

    // 5. Summary for the logs (Edge Functions → send-reminders → Logs).
    console.log('Reminders summary', JSON.stringify(summary))
    for (const failure of failures) console.error('Reminder failed:', failure)

    return Response.json(dryRun ? { ...summary, would_send: wouldSend } : { ...summary, failures })
  }),
}
