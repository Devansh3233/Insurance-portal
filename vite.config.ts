import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import type { Plugin } from 'vite'
import { META_DESCRIPTION, PRODUCT_NAME } from './src/brand.ts'

// Fills %PRODUCT_NAME% and %META_DESCRIPTION% in index.html from src/brand.ts,
// so the browser tab title and the search description follow the same
// constants as the rest of the app.
function brandHtml(): Plugin {
  const escape = (text: string) =>
    text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
  return {
    name: 'brand-html',
    transformIndexHtml: (html) =>
      html
        .replaceAll('%PRODUCT_NAME%', escape(PRODUCT_NAME))
        .replaceAll('%META_DESCRIPTION%', escape(META_DESCRIPTION)),
  }
}

// SECURITY RULES FOR THE BROWSER, added to index.html when the app is BUILT
// (npm run build / npm run preview, and on the live site).
//
// Our hosting (the newer AWS Amplify) can't send security headers for a
// static site, so the rules go in <meta> tags instead:
//
// - Content-Security-Policy: the browser only runs scripts from our own site,
//   and the page may only talk to our own site and our Supabase project. If
//   someone ever managed to inject a script, it couldn't load code from
//   elsewhere or send data anywhere else.
//     (frame-ancestors is ignored in a <meta> tag, so src/lib/frameGuard.ts
//     handles "don't show us inside another website" instead.)
// - Referrer: other sites we link to only see our domain, never full addresses.
//
// Not used during "npm run dev": Vite's development server needs inline
// scripts that these rules would block.
//
// The Supabase address comes from VITE_SUPABASE_URL (in .env.local, and in
// the Amplify environment variables), so it isn't written in this file.
function securityHtml(supabaseUrl: string | undefined): Plugin {
  return {
    name: 'security-html',
    apply: 'build',
    transformIndexHtml() {
      if (!supabaseUrl) {
        throw new Error(
          'VITE_SUPABASE_URL is not set. It is needed for the Content-Security-Policy (see vite.config.ts).',
        )
      }
      const supabase = new URL(supabaseUrl).origin // e.g. https://abc.supabase.co
      const supabaseRealtime = supabase.replace(/^https:/, 'wss:')

      const policy = [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self'",
        "img-src 'self' data: blob:",
        "font-src 'self' data:",
        `connect-src 'self' ${supabase} ${supabaseRealtime}`,
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; ')

      return [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: policy },
          injectTo: 'head-prepend',
        },
        {
          tag: 'meta',
          attrs: { name: 'referrer', content: 'strict-origin-when-cross-origin' },
          injectTo: 'head',
        },
      ]
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Reads VITE_ settings from .env files and from the build machine's
  // environment (Amplify's environment variables).
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return {
    plugins: [react(), brandHtml(), securityHtml(env.VITE_SUPABASE_URL)],
  }
})
