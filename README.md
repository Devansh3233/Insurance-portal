# Insurance Portal

**A policy management portal for insured businesses and individuals, with AI dec page auto-fill, an AI policy assistant, and automatic renewal reminders.**

Built with React, TypeScript and Supabase. A personal project in active development.

**Live demo:** available on request.

<!-- Hero GIF: uncomment once docs/screenshots/autofill.gif exists.
![Uploading a dec page and watching the policy form fill itself in](docs/screenshots/autofill.gif)
-->

## Highlights

- **AI dec page auto-fill:** upload a declarations page (PDF or photo) and the policy form fills itself in for review.
- **AI policy assistant:** ask questions about your own policies in plain English ("When does my truck policy renew?").
- **Automatic renewal emails:** reminders 30 and 15 days before each policy expires, sent once by a daily scheduled job.
- **Row Level Security + private storage:** every user can only reach their own data and files, enforced by the database.
- **Hosted on AWS Amplify + Supabase:** a React frontend with a Postgres, Auth, Storage and Edge Functions backend.

---

## The problem

A small trucking company can easily have 5–10 insurance policies: auto liability, cargo, physical damage, general liability, workers' comp. Each one comes from a different carrier, with its own renewal date, payment schedule and paperwork. Most business owners don't keep track of all this themselves. They rely on their broker, so they end up:

- **Missing renewals and payments**, which can mean a lapse in coverage (for a motor carrier, that can mean trucks off the road).
- **Digging through email for their declarations page** when a shipper, lender or DOT officer asks for proof of coverage.
- **Calling their broker for simple facts**, like their liability limit or which trucks and drivers are listed.

**Who it's for:** insured businesses (especially trucking and commercial auto) and individuals who want all their policies, documents and deadlines in one place. I've spent 3+ years around trucking insurance, working closely with trucking customers and brokers, and this app is built around the questions I've seen customers ask over and over.

## Features

- **Accounts:** email and password sign-up through Supabase Auth, password reset by email link, and a Profile / Settings page for name, phone, business name and reminder preferences.
- **Policies:** 7 policy types (Auto, Home, Truck / Commercial Auto, Business, Life, Health and Other) with vehicles (year, make, model, VIN), drivers, insurer and broker contacts, premium and payment schedule; policies can be renewed in place and searched by number, company or type.
- **Documents:** PDF, PNG, JPG and DOCX files up to 10 MB, sorted into categories such as Policy Declaration, Insurance Card and Proof of Insurance.
- **Contacts:** a Brokers / Carriers directory, kept separate from policies so that editing a contact never changes a saved policy.
- **Dashboard:** summary cards for total, active, expiring soon and expired policies, plus charts by type and status; clicking a type filters the policy list.
- **AI dec page auto-fill:** reads policy details, insurer, broker, payment, vehicles and drivers; the server validates dates, VINs, amounts and phone numbers, and the file is attached to the new policy with a plain-English coverage summary.
- **AI policy assistant:** handles follow-up questions, says when something isn't in the saved data, and points the user to their broker or carrier with their contact details.
- **Renewal reminder emails:** sent at 8 AM Pacific through Resend with the broker's contact details, recorded so each reminder goes out only once, and caught up automatically if a day is missed.

<!-- Screenshots: uncomment once the images exist in docs/screenshots/.

## Screenshots

> Screenshots will be added soon.

| Dashboard | Policy details |
| --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Policy details](docs/screenshots/policy-details.png) |

| Dec page auto-fill | AI policy assistant |
| --- | --- |
| ![Dec page auto-fill](docs/screenshots/dec-page-autofill.png) | ![AI policy assistant](docs/screenshots/policy-assistant.png) |

| Renewal reminder email | Documents |
| --- | --- |
| ![Renewal reminder email](docs/screenshots/reminder-email.png) | ![Documents](docs/screenshots/documents.png) |

-->

## Tech stack

| Area | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite |
| Backend | Supabase: Postgres, Auth, Storage, Edge Functions (Deno), Cron (`pg_cron` + `pg_net`), Vault |
| AI | Google Gemini API (`gemini-3.8-flash`, falling back to `gemini-3.5-flash-lite`) |
| Email | Resend |
| Hosting | AWS Amplify |
| Code quality | ESLint, TypeScript type checking on every build |

## Architecture

```mermaid
flowchart LR
    subgraph browser["Browser (React app, hosted on AWS Amplify)"]
        app["React + TypeScript<br/>holds only the public (publishable) key"]
    end

    subgraph supabase["Supabase"]
        auth["Auth<br/>login, sessions, password reset"]
        db[("Postgres<br/>Row Level Security on every table")]
        storage[("Storage<br/>private bucket, one folder per user")]
        subgraph functions["Edge Functions (Deno)"]
            extract["extract-policy<br/>dec page auto-fill"]
            chat["policy-chat<br/>AI assistant"]
            remind["send-reminders<br/>renewal emails"]
        end
        secrets[["Supabase secrets<br/>GEMINI_API_KEY, RESEND_API_KEY,<br/>CRON_SECRET, REMINDER_FROM"]]
        cron["Supabase Cron<br/>daily, 8 AM Pacific"]
        vault[["Vault<br/>copy of the cron secret"]]
    end

    gemini["Google Gemini API"]
    resend["Resend email API"]

    app -->|"log in"| auth
    app -->|"read / write as the user"| db
    app -->|"upload, 60-second signed links"| storage
    app -->|"call with user's login token"| extract
    app -->|"call with user's login token"| chat

    extract -->|"download file as the user"| storage
    chat -->|"read data as the user"| db
    extract --> gemini
    chat --> gemini

    cron -->|"x-cron-secret header"| remind
    remind -->|"server permissions"| db
    remind --> resend

    secrets -.->|"read at runtime"| functions
    vault -.-> cron
```

- The browser only ever has the **public (publishable) key**. Every request carries the user's login token, and Postgres Row Level Security decides which rows that user can see.
- **AI calls and email sending happen only in Edge Functions**, so the AI and email API keys never reach the browser.
- `extract-policy` and `policy-chat` act **as the logged-in user** (RLS still applies). Only `send-reminders` uses server permissions, because it has to see every user's policies. It is locked behind a secret header that only the scheduler sends.
- All Gemini calls go through one shared file ([`supabase/functions/_shared/ai.ts`](supabase/functions/_shared/ai.ts)). It retries on overload (503) and rate-limit (429) errors with growing waits, falls back to a lighter model, and uses the lowest thinking level for speed. Switching AI providers means changing only that file.

## Security

- **Row Level Security on every table:** Users can only read and change their own policies, vehicles, drivers, contacts, documents and profile. Child rows (vehicles, drivers, documents) also have a database rule that they must belong to the same user as their policy.
- **Private file storage:** The documents bucket is private, with no public links. Storage rules only allow a user to touch files inside the folder named after their own user ID. Files open through **signed links that expire after 60 seconds**. The bucket itself enforces the 10 MB limit and allowed file types.
- **Secrets stay on the server:** The Gemini key, Resend key and cron secret are stored only as Supabase secrets (the cron secret is also in Vault for the scheduler). They are never in the frontend or in Git, and `.env.local` is ignored by Git.
- **No full card or bank numbers:** Only the payment method type and the last 4 digits are stored, and the database refuses anything that isn't exactly 4 digits. The auto-fill AI is told never to return full card or bank numbers, and the server removes long numbers from its summaries.
- **Limits on the AI assistant:** Questions can be at most 500 characters, only the last 10 messages are sent, and each user can ask at most 5 questions per minute and 50 per day, enforced in the database.
- **Less personal data sent to the AI:** The assistant leaves out driver license numbers and dates of birth unless the question is about them.
- **Locked-down reminder function:** It only runs with the correct secret header (compared in constant time), writes a record *before* sending so a reminder can never go out twice, and logs only counts, never email contents or addresses.

> **Note:** The app currently uses Gemini's free tier, where Google may use submitted data to improve its products. Use test data only until a paid AI tier is set up (see Roadmap).

## Run it yourself

See **[docs/SETUP.md](docs/SETUP.md)** for step-by-step setup: prerequisites, environment variables, database, secrets and deploying the Edge Functions.

## Project structure

```
├── src/
│   ├── pages/          # Full screens: Dashboard, My Policies, Add Policy, Policy Details,
│   │                   #   Profile, Login, Signup, Forgot / Reset Password
│   ├── components/     # Reusable UI: policy form sections, vehicle/driver editors,
│   │                   #   documents, charts, contacts dialog, dec page upload box, AI assistant
│   ├── lib/            # Talking to Supabase: policies, documents, contacts, profiles,
│   │                   #   dec page auto-fill and assistant calls, error messages
│   ├── data/           # Sample data from the early prototype
│   ├── types.ts        # Shared types (Policy, Vehicle, Driver...) and helpers (status, dates)
│   └── App.tsx         # Login state, data loading and page navigation
├── supabase/
│   ├── *.sql           # Database setup: tables, RLS, storage, profiles, limits, reminders, cron
│   └── functions/
│       ├── _shared/        # ai.ts: the one file that talks to Gemini
│       ├── extract-policy/ # Reads a dec page with AI and validates the result
│       ├── policy-chat/    # AI assistant over the user's own policies
│       └── send-reminders/ # Daily renewal reminder emails via Resend
└── public/             # Static files (favicon, icons)
```

## Roadmap

- **Paid AI provider tier:** move from Gemini's free tier to a paid tier (where customer data isn't used for training), with higher rate limits.
- **Custom email domain:** send reminders from a verified domain, so every user receives them, not just the test address.
- **Broker and carrier integrations:** import policies and documents directly from brokers and insurance companies instead of uploading them by hand.
- **Mobile-friendly improvements:** better layouts for phones, where customers most often need their proof of insurance.
- **Automated tests:** unit tests for validation and date logic, and end-to-end tests for the main flows (testing so far has been manual).

## Author

**Devansh Agarwal**, Computer Science student at California State University, Northridge (CSUN)

- GitHub: [github.com/Devansh3233](https://github.com/Devansh3233)
- LinkedIn: [linkedin.com/in/devansh-agarwal-ab803b306](https://www.linkedin.com/in/devansh-agarwal-ab803b306)
