import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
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

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), brandHtml()],
})
