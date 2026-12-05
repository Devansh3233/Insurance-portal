// Supabase Edge Function "cleanup-uploads": deletes dec pages that were
// uploaded for auto-fill but never saved with a policy.
//
// Why: on the Add Policy page, a dec page is uploaded first (to
// '<user id>/autofill/...') so the AI can read it. If the user then closes
// the tab without saving, nothing points to that file any more, and it would
// stay in Storage forever. Dec pages contain personal information, so we
// shouldn't keep them longer than needed.
//
// Which files: in an 'autofill' folder, uploaded more than 24 hours ago, and
// not attached to any document (saved dec pages keep their autofill path, so
// they're never touched). The database function stale_autofill_uploads()
// (supabase/cleanup_uploads.sql) finds them, up to 1,000 per run.
//
// Who can run it: ONLY our daily Supabase Cron job, which sends the
// CRON_SECRET (same lock as send-reminders). Deployed with --no-verify-jwt.
//
// How it's called:
//   POST  {}                   delete the files now
//   POST  { "dry_run": true }  only COUNT them (nothing is deleted)
// Logs and answers contain counts only, never file names or user ids.
import { withSupabase } from 'npm:@supabase/server@1'
import { checkCronSecret } from '../_shared/cronSecret.ts'

const BUCKET = 'policy-documents'
// Storage removes files in batches.
const BATCH_SIZE = 100

export default {
  // auth: 'none' because there's no user login here: the CRON_SECRET check
  // is the lock. ctx.supabaseAdmin uses the project's secret key.
  fetch: withSupabase({ auth: 'none', cors: 'disabled' }, async (req, ctx) => {
    const refused = await checkCronSecret(req)
    if (refused) return refused

    let body: { dry_run?: unknown } = {}
    try {
      body = await req.json()
    } catch {
      // no body: use the defaults
    }
    const dryRun = body?.dry_run === true
    const db = ctx.supabaseAdmin

    const { data, error } = await db.rpc('stale_autofill_uploads')
    if (error) {
      // Most likely supabase/cleanup_uploads.sql hasn't been run yet.
      console.error('Finding old uploads failed (has cleanup_uploads.sql been run?)', error.code)
      return Response.json({ error: 'load_failed' }, { status: 500 })
    }
    const paths = ((data ?? []) as { name: string }[]).map((row) => row.name)

    const summary = { dry_run: dryRun, found: paths.length, removed: 0, failed: 0 }
    if (!dryRun) {
      for (let i = 0; i < paths.length; i += BATCH_SIZE) {
        const batch = paths.slice(i, i + BATCH_SIZE)
        const { data: removed, error: removeError } = await db.storage.from(BUCKET).remove(batch)
        if (removeError) {
          summary.failed += batch.length
          console.error('Removing a batch failed', removeError.message)
        } else {
          summary.removed += removed?.length ?? 0
        }
      }
    }

    console.log('Cleanup summary', JSON.stringify(summary))
    return Response.json(summary)
  }),
}
