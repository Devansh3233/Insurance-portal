# Setup: run Insurance Portal yourself

These steps set up your own copy of the app: a Supabase project for the backend and the React app on your computer. Back to the [README](../README.md).

## Prerequisites

- [Node.js](https://nodejs.org/) 20.19+ or 22.12+, and npm
- A free [Supabase](https://supabase.com/) project
- A [Google AI Studio](https://aistudio.google.com/) API key (for the AI features)
- A [Resend](https://resend.com/) account and API key (for reminder emails)
- No Docker needed: Edge Functions are deployed with the Supabase CLI's `--use-api` option

## 1. Install and configure

```bash
git clone https://github.com/Devansh3233/Insurance-portal.git
cd Insurance-portal
npm install
```

Create a file named `.env.local` in the project root (it's ignored by Git) with these two variables from your Supabase project's **Settings → API**: the project URL, and the public (publishable) key. The second variable keeps the name `VITE_SUPABASE_ANON_KEY` because the code reads it under that name.

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

## 2. Set up the database

In the Supabase dashboard, open **SQL Editor** and run the files in [`supabase/`](../supabase/) **in this order**:

1. `schema.sql`: tables (policies, vehicles, drivers, contacts, documents) and Row Level Security
2. `storage.sql`: private documents bucket and its rules
3. `profiles.sql`: user profiles, created automatically at signup
4. `chat_limits.sql`: per-user limits for the AI assistant
5. `reminders.sql`: reminder history table and the reminder setting
6. `autofill_limits.sql`: per-user limits for dec page auto-fill
7. `hardening.sql`: length and count limits, file limits per user, and no access for logged-out visitors
8. `reminders_cron.sql`: the daily reminder schedule
9. `cleanup_uploads.sql`: the daily cleanup of unused auto-fill uploads

Run the last two (8 and 9) **after** the secrets and functions below are set up, and first change the function URL in each to your own project's URL.

For password reset emails, add your app's address (for example `http://localhost:5173`) under **Authentication → URL Configuration**.

## 3. Set the secrets

Using the [Supabase CLI](https://supabase.com/docs/guides/cli) through npx:

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>

npx supabase secrets set GEMINI_API_KEY=<your-gemini-key>
npx supabase secrets set RESEND_API_KEY=<your-resend-key>
npx supabase secrets set CRON_SECRET=<a-long-random-string>
# The websites allowed to call the AI functions from a browser (comma-separated)
npx supabase secrets set "ALLOWED_ORIGINS=https://<your-site>,http://localhost:5173,http://localhost:4173"
# Optional: the sender address once your domain is verified in Resend
npx supabase secrets set "REMINDER_FROM=Your Name <reminders@yourdomain.com>"
```

Then store the same cron secret in Vault (SQL Editor), so the scheduler can send it:

```sql
select vault.create_secret('<the-same-cron-secret>', 'reminders_cron_secret');
```

If `ALLOWED_ORIGINS` isn't set, any website may call the AI functions (they still require a logged-in user), and the function logs show a warning.

Until `REMINDER_FROM` is set, reminders use Resend's test sender, which can only email the address you signed up to Resend with.

## 4. Deploy the Edge Functions

```bash
npx supabase functions deploy extract-policy --use-api
npx supabase functions deploy policy-chat --use-api
npx supabase functions deploy send-reminders --use-api --no-verify-jwt
npx supabase functions deploy cleanup-uploads --use-api --no-verify-jwt
```

`send-reminders` and `cleanup-uploads` have no user login (the scheduler calls them), so they skip the login-token check and are protected by `CRON_SECRET` instead.

## 5. Start the app

```bash
npm run dev       # development server at http://localhost:5173
npm run build     # type-check and build for production
npm run lint      # ESLint
```
