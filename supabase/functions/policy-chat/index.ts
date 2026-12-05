// Supabase Edge Function "policy-chat": answers a customer's questions about
// THEIR OWN saved policies, using AI.
//
// How it's called (see src/lib/policyChat.ts):
//   POST  { "messages": [{ "role": "user" | "assistant", "text": "..." }, ...],
//           "today": "YYYY-MM-DD" }      (today = the user's own calendar date)
// What it returns:
//   200   { "answer": "..." }
//   4xx/5xx { "error": "<code>", "message": "<friendly message to show>" }
//
// Security:
//   - withSupabase({ auth: 'user' }) refuses anyone who isn't logged in
//     (Supabase also checks the login token before this code even runs).
//   - All data is read with ctx.supabase, which acts AS THE USER: Row Level
//     Security (supabase/schema.sql) only lets it see that user's own rows.
//     We also filter by user_id ourselves, as a second lock on the door.
//   - Driver license numbers and dates of birth are only sent to the AI when
//     the question is about them.
//   - Limits protect the AI's free tier: questions of at most 500 characters,
//     the last 10 messages only, and per-user limits (supabase/chat_limits.sql).
//   - Only our own website may call it from a browser (../_shared/cors.ts).
//   - The AI key stays on the server (see ../_shared/ai.ts).
import { withSupabase } from 'npm:@supabase/server@1'
import { AiError, askAiToChat } from '../_shared/ai.ts'
import { withCors } from '../_shared/cors.ts'
import type { ChatTurn } from '../_shared/ai.ts'
import { buildContext, questionNeedsDriverDetails } from './context.ts'
import type { ContactRow, DocumentRow, PolicyRow } from './context.ts'
import { NO_POLICIES_REPLY, RULES } from './prompt.ts'

const MAX_QUESTION_CHARS = 500
const MAX_MESSAGES = 10
// Earlier AI answers sent back for context are shortened to this length.
const MAX_ANSWER_CHARS = 2000

// Every error the browser can get, with the message it shows.
const ERRORS = {
  bad_request: [400, 'Something went wrong sending your question. Please try again.'],
  too_long: [400, `Please keep your question under ${MAX_QUESTION_CHARS} characters.`],
  minute_limit: [429, "You're asking questions very quickly. Please wait a minute, then try again."],
  day_limit: [429, "You've reached today's limit of questions. Please try again tomorrow."],
  load_failed: [500, "We couldn't load your policies. Please try again."],
  ai_busy: [503, 'The assistant is busy right now. Please try again in a minute.'],
  ai_limit: [429, 'The assistant has reached its usage limit for now. Please try again later.'],
  failed: [500, 'The assistant is not working right now. Please try again later.'],
} as const

type ErrorCode = keyof typeof ERRORS

function errorResponse(code: ErrorCode): Response {
  const [status, message] = ERRORS[code]
  return Response.json({ error: code, message }, { status })
}

const AI_ERROR_CODES: Record<string, ErrorCode> = {
  busy: 'ai_busy',
  limit: 'ai_limit',
  unreadable: 'failed',
  not_configured: 'failed', // the GEMINI_API_KEY secret is missing: see the logs
  failed: 'failed',
}

// Checks the messages sent by the browser. Returns the last 10, ready for the
// AI, or an error code.
function readMessages(raw: unknown): ChatTurn[] | ErrorCode {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 100) return 'bad_request'

  let messages: ChatTurn[] = []
  for (const item of raw.slice(-MAX_MESSAGES)) {
    const role = item?.role
    const text = typeof item?.text === 'string' ? item.text.trim() : null
    if ((role !== 'user' && role !== 'assistant') || text === null || text === '') return 'bad_request'
    if (role === 'user' && text.length > MAX_QUESTION_CHARS) return 'too_long'
    messages.push({ role, text: text.slice(0, MAX_ANSWER_CHARS) })
  }

  // The conversation must start with a question and end with the new question.
  while (messages.length > 0 && messages[0].role !== 'user') messages = messages.slice(1)
  if (messages.length === 0 || messages[messages.length - 1].role !== 'user') return 'bad_request'
  return messages
}

// The user's calendar date, if the browser sent a sensible one (within a day
// of the server's date, since time zones differ). Otherwise the server's date.
function readToday(raw: unknown): string {
  const serverToday = new Date().toISOString().slice(0, 10)
  if (typeof raw !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return serverToday
  const difference = Math.abs(Date.parse(raw) - Date.parse(serverToday))
  return difference <= 24 * 60 * 60 * 1000 ? raw : serverToday
}

const POLICY_COLUMNS =
  'id, type, company, policy_number, effective_date, expiration_date, insured_name, ' +
  'additional_insured, company_phone, company_email, company_website, company_claims_phone, ' +
  'broker_agency_name, broker_agent_name, broker_phone, broker_email, premium, ' +
  'payment_frequency, payment_amount, payment_method_type, payment_method_last4, ' +
  'next_payment_date, renewed, covered_item, ' +
  'vehicles(year, make, model, vin), drivers(name, date_of_birth, license_number)'

export default {
  // withCors answers the browser's CORS checks; withSupabase checks the login.
  fetch: withCors(withSupabase({ auth: 'user', cors: 'disabled' }, async (req, ctx) => {
    if (req.method !== 'POST') return errorResponse('bad_request')

    const userId = ctx.userClaims?.id
    if (!userId) return errorResponse('bad_request') // can't happen with auth: 'user'

    // 1. Read and check the request.
    let body: { messages?: unknown; today?: unknown }
    try {
      body = await req.json()
    } catch {
      return errorResponse('bad_request')
    }
    const messages = readMessages(body?.messages)
    if (typeof messages === 'string') return errorResponse(messages)
    const today = readToday(body?.today)
    const question = messages[messages.length - 1].text

    // 2. Load the user's data AS THE USER (RLS limits it to their own rows).
    const [policiesResult, documentsResult, contactsResult] = await Promise.all([
      ctx.supabase.from('policies').select(POLICY_COLUMNS).eq('user_id', userId).order('expiration_date'),
      ctx.supabase
        .from('documents')
        .select('policy_id, category, file_name, extracted_summary')
        .eq('user_id', userId)
        .order('id'),
      ctx.supabase
        .from('contacts')
        .select('kind, name, agent_name, phone, email, address, website')
        .eq('user_id', userId)
        .order('id'),
    ])
    const loadError = policiesResult.error ?? documentsResult.error ?? contactsResult.error
    if (loadError) {
      console.error('Loading data failed', loadError)
      return errorResponse('load_failed')
    }
    const policies = policiesResult.data as unknown as PolicyRow[]

    // No policies: nothing to answer from. Reply without using the AI.
    if (policies.length === 0) return Response.json({ answer: NO_POLICIES_REPLY })

    // 3. Usage limits (supabase/chat_limits.sql). Checked only now, so the
    //    replies above don't count against them.
    const { data: limit, error: limitError } = await ctx.supabase.rpc('use_chat_request')
    if (limitError) {
      // Most likely supabase/chat_limits.sql hasn't been run yet.
      console.error('Usage limit check failed (has chat_limits.sql been run?)', limitError)
      return errorResponse('failed')
    }
    if (limit === 'minute_limit' || limit === 'day_limit') return errorResponse(limit)
    if (limit !== 'ok') return errorResponse('failed')

    // 4. Ask the AI, with the rules and the user's data.
    const context = buildContext(
      policies,
      documentsResult.data as DocumentRow[],
      contactsResult.data as ContactRow[],
      today,
      questionNeedsDriverDetails(question),
    )
    try {
      const answer = await askAiToChat(`${RULES}\n\n${context}`, messages)
      return Response.json({ answer: answer.slice(0, 4000) })
    } catch (error) {
      if (error instanceof AiError) {
        // The details go to the function's logs (Supabase dashboard), not to the user.
        console.error(`AI error (${error.kind}):`, error.message)
        return errorResponse(AI_ERROR_CODES[error.kind])
      }
      console.error('Unexpected error', error)
      return errorResponse('failed')
    }
  })),
}
