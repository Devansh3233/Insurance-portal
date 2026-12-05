// Supabase Edge Function "extract-policy": reads an uploaded declarations page
// with AI and returns the policy details, so the Add Policy form can fill itself in.
//
// How it's called (see src/lib/decPageApi.ts):
//   POST  { "storage_path": "<user id>/autofill/<random>.pdf" }
// What it returns:
//   200   { "policy": { ...fields... }, "summary": "plain-English coverage summary" }
//   4xx/5xx { "error": "<code>", "message": "<friendly message to show>" }
//
// Security:
//   - withSupabase({ auth: 'user' }) refuses anyone who isn't logged in
//     (Supabase also checks the login token before this code even runs).
//   - The file is downloaded with ctx.supabase, which acts AS THE USER, so the
//     storage rules (supabase/storage.sql) only let them read their own files.
//   - Per-user limits (supabase/autofill_limits.sql): 10 reads per hour and
//     30 per day, so one account can't use up the AI for everyone.
//   - Only our own website may call it from a browser (../_shared/cors.ts).
//   - The AI key stays on the server (see ../_shared/ai.ts).
//   - Nothing is saved here. The browser saves the policy only when the user
//     clicks Create Policy.
import { withSupabase } from 'npm:@supabase/server@1'
import { AiError, askAiToReadDocument } from '../_shared/ai.ts'
import { withCors } from '../_shared/cors.ts'
import { EXTRACTION_SCHEMA, INSTRUCTIONS } from './prompt.ts'
import { NotADecPageError, validateExtraction } from './validate.ts'

const BUCKET = 'policy-documents'
const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB, same as the bucket

// Auto-fill reads PDFs and images (not DOCX). The type comes from the
// extension, which the upload code also uses.
const MIME_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
}

// Every error the browser can get, with the message it shows.
const ERRORS = {
  bad_request: [400, 'Something went wrong sending your file. Please try again.'],
  unsupported_file: [415, 'Auto-fill can read PDF, PNG and JPG files only.'],
  file_not_found: [404, "We couldn't find your uploaded file. Please upload it again."],
  file_too_large: [413, 'Files must be 10 MB or smaller.'],
  not_dec_page: [
    422,
    "This doesn't look like an insurance declarations page. Check the file, or fill in the form yourself.",
  ],
  unreadable: [
    422,
    "We couldn't read this file. Try a clearer scan or a PDF, or fill in the form yourself.",
  ],
  hour_limit: [
    429,
    "You've used auto-fill a lot in the last hour. Please try again later, or fill in the form yourself.",
  ],
  day_limit: [
    429,
    "You've reached today's auto-fill limit. Please try again tomorrow, or fill in the form yourself.",
  ],
  ai_busy: [503, 'The auto-fill service is busy right now. Please try again in a minute.'],
  ai_limit: [
    429,
    "Auto-fill has reached its usage limit for now. Please try again later, or fill in the form yourself.",
  ],
  failed: [500, 'Auto-fill is not working right now. Please try again, or fill in the form yourself.'],
} as const

type ErrorCode = keyof typeof ERRORS

function errorResponse(code: ErrorCode): Response {
  const [status, message] = ERRORS[code]
  return Response.json({ error: code, message }, { status })
}

// AI problems -> our error codes.
const AI_ERROR_CODES: Record<string, ErrorCode> = {
  busy: 'ai_busy',
  limit: 'ai_limit',
  unreadable: 'unreadable',
  not_configured: 'failed', // the GEMINI_API_KEY secret is missing: see the logs
  failed: 'failed',
}

export default {
  // withCors answers the browser's CORS checks; withSupabase checks the login.
  fetch: withCors(withSupabase({ auth: 'user', cors: 'disabled' }, async (req, ctx) => {
    if (req.method !== 'POST') return errorResponse('bad_request')

    const userId = ctx.userClaims?.id
    if (!userId) return errorResponse('bad_request') // can't happen with auth: 'user'

    // 1. Read and check the request.
    let storagePath: unknown
    try {
      storagePath = (await req.json())?.storage_path
    } catch {
      return errorResponse('bad_request')
    }
    // Must be a file inside the user's own folder. (Storage rules enforce this
    // too; checking here gives a clearer error and stops odd paths early.)
    if (
      typeof storagePath !== 'string' ||
      !storagePath.startsWith(`${userId}/`) ||
      storagePath.includes('..') ||
      storagePath.length > 300
    ) {
      return errorResponse('bad_request')
    }
    const extension = storagePath.slice(storagePath.lastIndexOf('.') + 1).toLowerCase()
    const mimeType = MIME_TYPES[extension]
    if (!mimeType) return errorResponse('unsupported_file')

    // 2. Download the file AS THE USER (ctx.supabase follows their security rules).
    const { data: blob, error: downloadError } = await ctx.supabase.storage
      .from(BUCKET)
      .download(storagePath)
    if (downloadError || !blob) {
      console.error('Download failed', downloadError)
      return errorResponse('file_not_found')
    }
    if (blob.size > MAX_FILE_SIZE) return errorResponse('file_too_large')
    const file = new Uint8Array(await blob.arrayBuffer())

    // 3. Usage limits (supabase/autofill_limits.sql). Checked only now, so a
    //    wrong path or a missing file doesn't count against them.
    const { data: limit, error: limitError } = await ctx.supabase.rpc('use_autofill_request')
    if (limitError) {
      // Most likely supabase/autofill_limits.sql hasn't been run yet.
      console.error('Usage limit check failed (has autofill_limits.sql been run?)', limitError)
      return errorResponse('failed')
    }
    if (limit === 'hour_limit' || limit === 'day_limit') return errorResponse(limit)
    if (limit !== 'ok') return errorResponse('failed')

    // 4. Ask the AI, then 5. check its answer.
    try {
      const raw = await askAiToReadDocument(file, mimeType, INSTRUCTIONS, EXTRACTION_SCHEMA)
      const { policy, summary } = validateExtraction(raw)
      return Response.json({ policy, summary })
    } catch (error) {
      if (error instanceof NotADecPageError) return errorResponse('not_dec_page')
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
