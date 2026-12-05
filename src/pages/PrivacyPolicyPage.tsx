// DRAFT PRIVACY POLICY for an early-stage app. It describes what the app
// really does today, but it has NOT been reviewed by a lawyer. Have it
// reviewed before real customers use the app, and update "Last updated"
// whenever it changes (for example when the AI moves to a paid tier, which
// changes the Google Gemini section).
import { CONTACT_EMAIL, PRODUCT_NAME } from '../brand'
import LegalLayout from '../components/marketing/LegalLayout'
import type { PublicNav } from '../components/marketing/publicNav'

const LAST_UPDATED = 'December 5, 2026'

function PrivacyPolicyPage({ nav }: { nav: PublicNav }) {
  const email = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>

  return (
    <LegalLayout
      nav={nav}
      title="Privacy Policy"
      lastUpdated={LAST_UPDATED}
      intro={
        <p>
          {PRODUCT_NAME} is an early-stage app for keeping track of your insurance policies. This
          page explains, in plain language, what information we collect, why, who helps us process
          it, and how you can have it deleted.
        </p>
      }
    >
      <h2>1. What we collect</h2>
      <p>We only collect what you give us to use the app:</p>
      <ul>
        <li>
          <strong>Account information:</strong> your email address and password. Passwords are
          handled by our login provider (Supabase) and stored in scrambled form; we never see them.
        </li>
        <li>
          <strong>Profile:</strong> your first and last name, phone number, business name (if any)
          and your reminder email setting.
        </li>
        <li>
          <strong>Policies:</strong> policy type, insurance company, policy number, dates, named
          and additional insured, company and broker contact details, premium and payment schedule.
          For payment methods we store only the type (for example Visa) and the last 4 digits.
          Never a full card or bank account number.
        </li>
        <li>
          <strong>Vehicles and drivers:</strong> vehicle year, make, model and VIN, and driver
          names, dates of birth and license numbers, if you enter them.
        </li>
        <li>
          <strong>Uploaded documents:</strong> files you upload, such as declarations pages and
          insurance cards, and a short summary of what the AI read from a dec page.
        </li>
        <li>
          <strong>Contacts:</strong> the brokers and insurance companies you add to your directory.
        </li>
        <li>
          <strong>Usage records:</strong> the time of each question you ask the AI assistant (to
          enforce fair-use limits) and a record of which reminder emails were sent. We don’t save
          the conversations you have with the assistant.
        </li>
      </ul>

      <h2>2. How we use it</h2>
      <ul>
        <li>To show you your policies, documents and contacts, and keep them up to date.</li>
        <li>To fill in policy details from a dec page you upload, and to answer your questions.</li>
        <li>To email you renewal reminders (you can turn these off in Profile / Settings).</li>
        <li>To keep the app secure and prevent abuse.</li>
      </ul>
      <p>
        <strong>We never sell your information</strong>, and we don’t use it for advertising.
      </p>

      <h2>3. Services that process your data for us</h2>
      <p>We use a few trusted providers to run the app. Each only gets what it needs:</p>
      <ul>
        <li>
          <strong>Supabase</strong> stores your account, policies and uploaded files, handles login,
          and runs our server functions.
        </li>
        <li>
          <strong>Google Gemini</strong> (AI). When you use dec page auto-fill, the document you
          upload is sent to Google Gemini to be read. When you use the AI assistant, your question,
          your recent messages in that chat, and a summary of your saved policies, vehicles,
          drivers, contacts and document summaries are sent to Gemini to write the answer. Driver
          license numbers and dates of birth are only included when your question is about them.
        </li>
        <li>
          <strong>Resend</strong> delivers our reminder emails. It receives your email address,
          your first name and the details of the policy in the reminder.
        </li>
        <li>
          <strong>Amazon Web Services (AWS Amplify)</strong> hosts the website and may keep
          standard technical logs, such as IP addresses.
        </li>
      </ul>
      <div className="mk-legal-callout">
        <p>
          <strong>Important during early access:</strong> our AI features currently use Google
          Gemini’s free tier. Under{' '}
          <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer">
            Google’s terms for that tier
          </a>
          , Google uses the content sent to it to improve its products and services, and human
          reviewers at Google may read it (Google separates it from our account first). Please
          don’t use the AI features with documents or details you aren’t comfortable sharing on
          those terms. We plan to move to a paid tier, where Google doesn’t use the content this
          way, and will update this policy when we do.
        </p>
      </div>

      <h2>4. Cookies and browser storage</h2>
      <p>
        We keep your login session in your browser’s storage so you stay logged in. We don’t use
        advertising or tracking cookies, and we don’t currently use any analytics service.
      </p>

      <h2>5. How we protect it</h2>
      <ul>
        <li>
          Rules in the database itself make sure each account can only read and change its own
          data.
        </li>
        <li>
          Uploaded files are kept in private storage, in a folder only your account can reach.
          Opening a file creates a link that stops working after 60 seconds.
        </li>
        <li>API keys for our providers are kept on our servers, never in your browser.</li>
      </ul>
      <p>
        No system is perfectly secure, but we work to protect your information and will tell you
        if a problem affects your data.
      </p>

      <h2>6. Keeping and deleting your data</h2>
      <p>
        We keep your information for as long as you have an account. You can delete individual
        policies and documents in the app at any time; deleting a policy also deletes its vehicles,
        drivers and files. To delete your whole account and everything in it, email us at {email}{' '}
        from your account’s email address, and we’ll delete it within 30 days.
      </p>

      <h2>7. Children</h2>
      <p>{PRODUCT_NAME} is meant for adults managing their own insurance and isn’t intended for anyone under 18.</p>

      <h2>8. Changes to this policy</h2>
      <p>
        If we change this policy, we’ll update the “Last updated” date at the top, and for big
        changes we’ll let you know by email or in the app.
      </p>

      <h2>9. Contact us</h2>
      <p>Questions about your privacy or your data? Email us at {email}.</p>
    </LegalLayout>
  )
}

export default PrivacyPolicyPage
