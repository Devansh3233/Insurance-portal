// DRAFT TERMS OF SERVICE for an early-stage app. Written in plain language
// to match what the app really does, but NOT reviewed by a lawyer. Have it
// reviewed before real customers use the app (it has no governing-law or
// dispute section yet), and update "Last updated" whenever it changes.
import type { MouseEvent } from 'react'
import { CONTACT_EMAIL, PRODUCT_NAME } from '../brand'
import LegalLayout from '../components/marketing/LegalLayout'
import type { PublicNav } from '../components/marketing/publicNav'

const LAST_UPDATED = 'December 5, 2026'

function TermsPage({ nav }: { nav: PublicNav }) {
  const email = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>

  function openPrivacy(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    nav.onPrivacy()
  }
  const privacyLink = (
    <a href="/privacy" onClick={openPrivacy}>
      Privacy Policy
    </a>
  )

  return (
    <LegalLayout
      nav={nav}
      title="Terms of Service"
      lastUpdated={LAST_UPDATED}
      intro={
        <p>
          These terms are the agreement between you and {PRODUCT_NAME} when you use the app. By
          creating an account or using the app, you agree to them. Please also read our{' '}
          {privacyLink}.
        </p>
      }
    >
      <h2>1. Early access</h2>
      <p>
        {PRODUCT_NAME} is an early-stage product, free during early access. Features may change,
        be added or be removed, and the app may sometimes be unavailable. If we ever start charging,
        we’ll tell you in advance, and nothing will be charged without your agreement.
      </p>

      <h2>2. We’re not an insurance company or broker</h2>
      <p>
        {PRODUCT_NAME} helps you organize information about insurance you already have. We don’t
        sell insurance, we aren’t an insurance company, agent or broker, and we don’t handle claims
        or process payments. Payment details in the app are for your own records only. For anything
        about your actual coverage, contact your broker or insurance company.
      </p>

      <h2>3. AI features give general information, not advice</h2>
      <ul>
        <li>
          Dec page auto-fill and the AI policy assistant use artificial intelligence, which can
          make mistakes. Always review auto-filled details before saving them, and check anything
          important against your actual policy documents.
        </li>
        <li>
          The AI assistant answers only from the information saved in your account. It provides
          general information, <strong>not insurance or legal advice</strong>, and it can’t tell
          you whether a claim will be covered.
        </li>
        <li>
          Using the AI features sends your content to our AI provider, as described in the{' '}
          {privacyLink}.
        </li>
      </ul>

      <h2>4. Reminders are a convenience</h2>
      <p>
        Renewal reminder emails are there to help, but they can be delayed, filtered as spam or
        missed. You remain responsible for renewing your policies and making your payments on time.
      </p>

      <h2>5. Your account</h2>
      <ul>
        <li>Keep your password private. You’re responsible for what happens in your account.</li>
        <li>Give accurate information, and keep your contact email up to date.</li>
        <li>Tell us right away at {email} if you think someone else has accessed your account.</li>
      </ul>

      <h2>6. Your content</h2>
      <p>
        Everything you add (policies, documents, contacts) stays yours. You give us permission to
        store and process it only as needed to run the app for you, including sending it to the
        service providers listed in the {privacyLink}. Only upload documents you have the right to
        use.
      </p>

      <h2>7. Acceptable use</h2>
      <p>Please don’t:</p>
      <ul>
        <li>use the app for anything illegal or to store content you don’t have the right to;</li>
        <li>try to access other people’s accounts or data, or get around our security;</li>
        <li>overload the app, misuse the AI features, or use automated tools to scrape it.</li>
      </ul>
      <p>We may suspend accounts that break these rules.</p>

      <h2>8. No warranty</h2>
      <p>
        The app is provided “as is” and “as available”, without warranties of any kind. We work
        hard to keep it accurate and running, but we can’t promise it will be error-free or always
        available.
      </p>

      <h2>9. Limitation of liability</h2>
      <p>
        To the fullest extent the law allows, {PRODUCT_NAME} isn’t liable for indirect or
        consequential losses, including lapses in coverage, missed renewals or payments, or
        decisions made based on information shown in the app or given by the AI assistant.
      </p>

      <h2>10. Ending your use</h2>
      <p>
        You can stop using the app at any time and ask us to delete your account at {email}. We may
        close accounts that break these terms, or end the service, with reasonable notice where
        possible.
      </p>

      <h2>11. Changes to these terms</h2>
      <p>
        If we change these terms, we’ll update the “Last updated” date above, and tell you about
        important changes by email or in the app. Continuing to use the app means you accept the
        updated terms.
      </p>

      <h2>12. Contact us</h2>
      <p>Questions about these terms? Email us at {email}.</p>
    </LegalLayout>
  )
}

export default TermsPage
