import { createClient } from '@supabase/supabase-js'

// The one Supabase client the whole app shares. Every login, signup, logout
// (and later, every database read/write) goes through it.
//
// The values come from .env.local. Vite only shares variables that start with
// VITE_ with the browser code, and reads them when `npm run dev` starts, so
// restart it after editing .env.local.
const supabaseUrl: string | undefined = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey: string | undefined = import.meta.env.VITE_SUPABASE_ANON_KEY

// Fail early with a clear message instead of a confusing error later.
// (Shows in the browser's developer console: press F12, open "Console".)
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Supabase is not set up: paste VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY ' +
      'into .env.local, then restart "npm run dev".',
  )
}

// The anon key is safe to have in browser code: on its own it can't read
// anything, because Row Level Security only lets a logged-in user reach
// their own rows.
//
// By default the client remembers the logged-in user in the browser's
// localStorage, which is what keeps them logged in after a page refresh.
export const supabase = createClient(supabaseUrl, supabaseAnonKey)
