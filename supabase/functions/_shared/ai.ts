// THE ONLY FILE THAT TALKS TO THE AI PROVIDER (Google Gemini right now).
// Shared by both Edge Functions:
//   - extract-policy uses askAiToReadDocument() to read a dec page.
//   - policy-chat uses askAiToChat() to answer questions about policies.
// (Folders starting with "_" aren't functions themselves: Supabase includes
// this file in each function that imports it when deploying.)
//
// To switch to another provider later, rewrite this file for that provider's
// API and keep the two functions' inputs, outputs and AiError the same.
// Nothing else in the project needs to change.
//
// The API key is read from the Supabase secret GEMINI_API_KEY. It only exists
// on Supabase's servers: it is never sent to the browser, never in git, and
// never written to the logs.
import { encodeBase64 } from 'jsr:@std/encoding@1/base64'

// The models we try, in order. Both are on Gemini's free tier.
// (See https://ai.google.dev/gemini-api/docs/models)
//   1. gemini-3.8-flash: the main model, the most accurate Flash model.
//   2. gemini-3.5-flash-lite: a lighter, faster model, used only when the main
//      model is still overloaded (or out of free requests) after retrying.
// thinkingLevel: copying data off a page or looking up an answer in a list
// needs no deep reasoning, so each model gets its lowest thinking level.
// That makes answers faster. (gemini-3.8-flash's lowest is 'low';
// Flash-Lite goes down to 'minimal'.)
const MODELS = [
  { name: 'gemini-3.8-flash', thinkingLevel: 'low' },
  { name: 'gemini-3.5-flash-lite', thinkingLevel: 'minimal' },
]

// How long to wait before each retry of the same model, in milliseconds.
// 3 retries: wait 2s, then 5s, then 10s.
const RETRY_WAITS_MS = [2_000, 5_000, 10_000]

// TIME LIMITS. Supabase stops a function after 150 seconds (free plan), so
// all the AI work must be finished within TOTAL_BUDGET_MS. That leaves time
// for the work before (loading data) and after (checking the answer).
const TOTAL_BUDGET_MS = 125_000
// The most time one single request to Gemini may take.
const MAX_ATTEMPT_MS = 60_000
// Don't start a new request with less time than this left: it couldn't finish.
const MIN_ATTEMPT_MS = 15_000

// What went wrong, in a form the functions can turn into a friendly message.
//   busy           - the AI service is overloaded or down for a moment
//   limit          - our free-tier request limit was reached
//   unreadable     - the AI couldn't produce an answer for this input
//   not_configured - the GEMINI_API_KEY secret is missing or wrong
//   failed         - anything else
export type AiErrorKind = 'busy' | 'limit' | 'unreadable' | 'not_configured' | 'failed'

export class AiError extends Error {
  kind: AiErrorKind
  // True when the model didn't answer in time. Waiting for it again would use
  // up our time limit, so we move on to the next model instead of retrying.
  timedOut: boolean
  constructor(kind: AiErrorKind, detail: string, timedOut = false) {
    super(detail) // the detail is only logged on the server, never shown to users
    this.kind = kind
    this.timedOut = timedOut
  }
}

// ---------------------------------------------------------------------------
// 1. READ A DOCUMENT (extract-policy)
// ---------------------------------------------------------------------------

// Sends one file (PDF or image) plus instructions to the AI and asks for a
// JSON answer shaped like jsonSchema. Returns the parsed JSON (not yet
// checked: the caller validates it). Throws an AiError if anything goes wrong.
export async function askAiToReadDocument(
  file: Uint8Array,
  mimeType: string,
  instructions: string,
  jsonSchema: Record<string, unknown>,
): Promise<unknown> {
  const fileBase64 = encodeBase64(file) // done once, reused by every attempt
  const text = await generateWithRetries({
    systemInstruction: { parts: [{ text: instructions }] },
    contents: [
      {
        role: 'user',
        parts: [
          // The file goes first, then the request (Google's advice for documents).
          { inlineData: { mimeType, data: fileBase64 } },
          { text: 'Read this document and fill in the JSON exactly as instructed.' },
        ],
      },
    ],
    generationConfig: {
      // Makes the model answer with JSON that matches our schema.
      responseMimeType: 'application/json',
      responseJsonSchema: jsonSchema,
      temperature: 0, // no creativity: we want what's on the page
    },
  })

  try {
    return JSON.parse(text)
  } catch {
    throw new AiError('unreadable', 'Gemini answer was not valid JSON')
  }
}

// ---------------------------------------------------------------------------
// 2. CHAT (policy-chat)
// ---------------------------------------------------------------------------

export type ChatTurn = { role: 'user' | 'assistant'; text: string }

// Sends the instructions (which include the user's policy data) plus the
// conversation so far, and returns the AI's plain-text reply to the last
// message. Throws an AiError if anything goes wrong.
export async function askAiToChat(instructions: string, conversation: ChatTurn[]): Promise<string> {
  const text = await generateWithRetries({
    systemInstruction: { parts: [{ text: instructions }] },
    // Gemini calls the AI's own turns 'model'.
    contents: conversation.map((turn) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.text }],
    })),
    generationConfig: {
      temperature: 0.2, // a little natural wording, but stick to the facts
    },
  })
  return text.trim()
}

// ---------------------------------------------------------------------------
// Retries and fallback, shared by both
// ---------------------------------------------------------------------------

type GeminiRequest = {
  systemInstruction: unknown
  contents: unknown[]
  generationConfig: Record<string, unknown>
}

// Overloaded (503 and other 5xx), out of requests (429), timed out or
// couldn't connect: worth trying again, then trying the other model.
function isTemporary(error: AiError): boolean {
  return error.kind === 'busy' || error.kind === 'limit'
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// For each model in MODELS: try once, and on a temporary error retry up to 3
// times (waiting 2s, 5s, 10s). If it still fails, move on to the next model.
// Any other error (bad key, unreadable input) stops straight away, because
// trying again wouldn't help. Returns the answer's text.
async function generateWithRetries(request: GeminiRequest): Promise<string> {
  const apiKey = Deno.env.get('GEMINI_API_KEY')
  if (!apiKey) throw new AiError('not_configured', 'GEMINI_API_KEY secret is not set')

  const deadline = Date.now() + TOTAL_BUDGET_MS
  const timeLeft = () => deadline - Date.now()
  let lastError = new AiError('busy', 'No attempt was made')

  for (const model of MODELS) {
    for (let retry = 0; retry <= RETRY_WAITS_MS.length; retry++) {
      if (retry > 0) {
        const wait = RETRY_WAITS_MS[retry - 1]
        // Not enough time to wait AND still make a full request: stop retrying.
        if (timeLeft() - wait < MIN_ATTEMPT_MS) break
        console.log(`Waiting ${wait / 1000}s before retrying ${model.name}`)
        await sleep(wait)
      }
      if (timeLeft() < MIN_ATTEMPT_MS) break

      const attemptMs = Math.min(MAX_ATTEMPT_MS, timeLeft())
      const started = Date.now()
      try {
        const answer = await askOnce(model, apiKey, request, attemptMs)
        console.log(`Gemini answered: model=${model.name} attempt=${retry + 1} took=${Date.now() - started}ms`)
        return answer
      } catch (error) {
        if (!(error instanceof AiError)) throw error
        // The real reason, for the Supabase logs (Edge Functions → <function> → Logs).
        console.warn(
          `Gemini failed: model=${model.name} attempt=${retry + 1} took=${Date.now() - started}ms ` +
            `kind=${error.kind} ${error.message}`,
        )
        lastError = error
        if (!isTemporary(error)) throw error
        if (error.timedOut) break // try the next model straight away
      }
    }
    if (timeLeft() < MIN_ATTEMPT_MS) break
    console.log(`Giving up on ${model.name}`)
  }

  console.error(`All Gemini attempts failed. Last error: ${lastError.message}`)
  throw lastError
}

// ONE request to one model. Returns the answer's text, or throws an AiError.
async function askOnce(
  model: { name: string; thinkingLevel: string },
  apiKey: string,
  request: GeminiRequest,
  timeoutMs: number,
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model.name}:generateContent`
  const body = {
    ...request,
    generationConfig: {
      ...request.generationConfig,
      thinkingConfig: { thinkingLevel: model.thinkingLevel },
    },
  }

  let response: Response
  try {
    response = await fetch(url, {
      method: 'POST',
      // The key goes in a header (not the URL), so it can't end up in a log.
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      throw new AiError('busy', `no answer within ${Math.round(timeoutMs / 1000)}s`, true)
    }
    throw new AiError('busy', `could not connect (${error instanceof Error ? error.name : 'unknown error'})`)
  }

  if (!response.ok) {
    const detail = `HTTP ${response.status} ${await readGoogleError(response)}`
    if (response.status === 429) throw new AiError('limit', detail)
    if (response.status === 401 || response.status === 403) throw new AiError('not_configured', detail)
    if (response.status >= 500) throw new AiError('busy', detail) // 503 = overloaded
    // 400: usually input Gemini can't use (damaged PDF, password-protected...).
    throw new AiError('unreadable', detail)
  }

  const result = await response.json()
  const candidate = result?.candidates?.[0]
  // Join the answer's text parts, skipping the model's "thinking" parts.
  const parts: { text?: string; thought?: boolean }[] = candidate?.content?.parts ?? []
  const text = parts
    .filter((part) => !part.thought && typeof part.text === 'string')
    .map((part) => part.text)
    .join('')

  if (text.trim() === '') {
    // Blocked by a safety filter, or no answer at all.
    const reason = result?.promptFeedback?.blockReason ?? candidate?.finishReason ?? 'no answer'
    throw new AiError('unreadable', `Gemini returned no text (${reason})`)
  }
  return text
}

// Google's error status and message, e.g. 'UNAVAILABLE: The model is overloaded.'
// Only Google's own words are kept (never the request, so never the key).
async function readGoogleError(response: Response): Promise<string> {
  const raw = await response.text().catch(() => '')
  try {
    const error = JSON.parse(raw)?.error
    if (error) return `${error.status ?? ''}: ${String(error.message ?? '').slice(0, 300)}`
  } catch {
    // not JSON: fall through
  }
  return raw.slice(0, 300)
}
