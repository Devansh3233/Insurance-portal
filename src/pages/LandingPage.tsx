import { useEffect, useRef } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { PRODUCT_NAME } from '../brand'
import SiteHeader from '../components/marketing/SiteHeader'
import SiteFooter from '../components/marketing/SiteFooter'
import AppPreview from '../components/marketing/AppPreview'
import { useRevealOnScroll } from '../components/marketing/publicNav'
import type { PublicNav } from '../components/marketing/publicNav'
import {
  ArrowRightIcon,
  BellIcon,
  CardIcon,
  ChatIcon,
  CheckIcon,
  ClipboardCheckIcon,
  ContactsIcon,
  FamilyIcon,
  FolderIcon,
  HeartHandIcon,
  LinkClockIcon,
  LockIcon,
  ShieldCheckIcon,
  SparkleIcon,
  StoreIcon,
  SteeringIcon,
  TruckIcon,
  UploadIcon,
} from '../components/marketing/Icons'
import '../components/marketing/marketing.css'

type LandingPageProps = {
  nav: PublicNav
  // Scroll to this section when the page opens (e.g. "Security" was clicked
  // in the footer of the Privacy Policy page).
  scrollToSection?: string
}

// HONESTY RULE for this page: no made-up testimonials, customer counts,
// ratings, partner logos or statistics. Everything here describes what the
// app really does today.

const AUDIENCES = [
  { icon: <TruckIcon />, label: 'Trucking companies' },
  { icon: <StoreIcon />, label: 'Small businesses' },
  { icon: <FamilyIcon />, label: 'Families & individuals' },
]

const PROBLEMS = [
  {
    problem: 'Missed renewals and payments',
    problemDetail:
      'Every policy renews on a different date, and a lapse in coverage can stop your business cold.',
    solution:
      'Reminder emails 30 and 15 days before every renewal, a dashboard that flags what is expiring soon, and each policy’s next payment date on file.',
  },
  {
    problem: 'Dec pages lost in email',
    problemDetail:
      'When a shipper, lender or officer asks for proof of coverage, you’re searching old inboxes.',
    solution:
      'Every declarations page lives with its policy, ready to open or download in seconds.',
  },
  {
    problem: 'Calling your broker for simple facts',
    problemDetail: 'What’s my liability limit? Is the new trailer listed? Who’s my agent again?',
    solution:
      'Ask the AI assistant and get an answer from your own policies, with your broker’s contact details when you do need them.',
  },
]

const STEPS = [
  {
    icon: <UploadIcon size={26} />,
    title: 'Upload your dec page',
    text: 'Add the declarations page your insurer sent you, as a PDF or a photo.',
  },
  {
    icon: <ClipboardCheckIcon size={26} />,
    title: 'Review the auto-filled details',
    text: 'AI fills in the policy, vehicles and drivers for you. Check the highlighted fields, fix anything, and save.',
  },
  {
    icon: <BellIcon size={26} />,
    title: 'Get reminders before renewals',
    text: 'We email you 30 and 15 days before each policy renews, so nothing slips through.',
  },
]

const FEATURES = [
  {
    icon: <SparkleIcon />,
    title: 'AI dec page auto-fill',
    text: 'Upload a declarations page and the policy form fills itself in: dates, company, broker, payment, vehicles and drivers.',
  },
  {
    icon: <ChatIcon />,
    title: 'AI policy assistant',
    text: 'Ask questions in plain English. Answers come only from your saved policies and name the policy they’re from.',
  },
  {
    icon: <BellIcon />,
    title: 'Renewal reminder emails',
    text: 'Automatic emails 30 and 15 days before each renewal, sent once. Turn them off anytime in Settings.',
  },
  {
    icon: <FolderIcon />,
    title: 'All documents in one place',
    text: 'Dec pages, insurance cards and proof of insurance, stored privately with the policy they belong to.',
  },
  {
    icon: <SteeringIcon />,
    title: 'Vehicles and drivers on file',
    text: 'Every truck and car with its VIN, and every driver, listed on the right policy.',
  },
  {
    icon: <ContactsIcon />,
    title: 'Brokers and carriers directory',
    text: 'Phone numbers, emails and websites for your agents and insurance companies, all in one list.',
  },
]

const SECURITY_POINTS = [
  {
    icon: <ShieldCheckIcon />,
    title: 'Only you can see your data',
    text: 'Every table is protected by rules in the database itself, so each account can only ever reach its own policies and files.',
  },
  {
    icon: <LinkClockIcon />,
    title: 'Private files, expiring links',
    text: 'Documents sit in private storage in your own folder. Opening one creates a link that stops working after 60 seconds.',
  },
  {
    icon: <CardIcon />,
    title: 'No full card numbers',
    text: 'We only ever store the payment method type and the last 4 digits. The database refuses anything more.',
  },
  {
    icon: <HeartHandIcon />,
    title: 'Your data is never sold',
    text: 'We don’t sell your information or use it for advertising. Ever.',
  },
]

// One section heading block (small label, big title, optional intro).
function SectionHeading({ eyebrow, title, intro }: { eyebrow: string; title: string; intro?: ReactNode }) {
  return (
    <div className="mk-section-heading mk-reveal">
      <p className="mk-eyebrow">{eyebrow}</p>
      <h2 className="mk-h2">{title}</h2>
      {intro && <p className="mk-lead">{intro}</p>}
    </div>
  )
}

function LandingPage({ nav, scrollToSection }: LandingPageProps) {
  const pageRef = useRef<HTMLDivElement>(null)
  useRevealOnScroll(pageRef)

  // Opened from another page's "Features" / "Security" link: go to that section.
  useEffect(() => {
    if (scrollToSection) {
      document.getElementById(scrollToSection)?.scrollIntoView()
    } else {
      window.scrollTo(0, 0)
    }
  }, [scrollToSection])

  // The Privacy Policy link inside the Security section.
  function openPrivacy(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    nav.onPrivacy()
  }

  return (
    <div className="mk-site" ref={pageRef}>
      <a href="#main" className="mk-skip-link">
        Skip to content
      </a>
      <SiteHeader nav={nav} onLandingPage />

      <main id="main">
        {/* ---------------- Hero ---------------- */}
        <section className="mk-hero">
          <div className="mk-container mk-hero-grid">
            <div className="mk-hero-copy">
              <p className="mk-pill">
                <span className="mk-pill-dot" aria-hidden="true" />
                Free during early access
              </p>
              <h1 className="mk-h1">
                All your insurance policies. <span className="mk-h1-accent">One secure place.</span>
              </h1>
              <p className="mk-hero-text">
                AI reads your declarations page and fills in your policy for you, then reminds you
                before every renewal.
              </p>
              <div className="mk-hero-actions">
                <button
                  type="button"
                  className="mk-button mk-button-primary mk-button-large"
                  onClick={nav.onGetStarted}
                >
                  Get started free
                  <ArrowRightIcon size={18} />
                </button>
                <a href="#how-it-works" className="mk-button mk-button-ghost mk-button-large">
                  See how it works
                </a>
              </div>
              <p className="mk-hero-note">
                <CheckIcon size={16} /> No credit card needed
              </p>
            </div>

            <div className="mk-hero-visual">
              <AppPreview />
            </div>
          </div>
        </section>

        {/* ---------------- Built for ---------------- */}
        <section className="mk-audience" aria-label="Who it's built for">
          <div className="mk-container mk-audience-inner mk-reveal">
            <p className="mk-audience-label">Built for</p>
            <ul className="mk-audience-list">
              {AUDIENCES.map((audience) => (
                <li key={audience.label} className="mk-audience-item">
                  <span className="mk-audience-icon">{audience.icon}</span>
                  {audience.label}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---------------- Problem → solution ---------------- */}
        <section className="mk-section" aria-labelledby="problems-title">
          <div className="mk-container">
            <div className="mk-section-heading mk-reveal">
              <p className="mk-eyebrow">Why {PRODUCT_NAME}</p>
              <h2 id="problems-title" className="mk-h2">
                Insurance paperwork shouldn’t be a second job
              </h2>
              <p className="mk-lead">
                Business owners juggle policies from different carriers, each with its own dates and
                paperwork. Here’s what we fix.
              </p>
            </div>

            <div className="mk-problem-grid">
              {PROBLEMS.map((item) => (
                <article key={item.problem} className="mk-problem-card mk-reveal">
                  <div className="mk-problem-top">
                    <p className="mk-problem-label">The problem</p>
                    <h3 className="mk-h3">{item.problem}</h3>
                    <p className="mk-muted">{item.problemDetail}</p>
                  </div>
                  <div className="mk-problem-bottom">
                    <p className="mk-solution-label">
                      <CheckIcon size={16} /> With {PRODUCT_NAME}
                    </p>
                    <p>{item.solution}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- How it works ---------------- */}
        <section id="how-it-works" className="mk-section mk-section-tint">
          <div className="mk-container">
            <SectionHeading
              eyebrow="How it works"
              title="From paperwork to peace of mind in three steps"
            />
            <ol className="mk-steps">
              {STEPS.map((step, index) => (
                <li key={step.title} className="mk-step mk-reveal">
                  <div className="mk-step-top">
                    <span className="mk-step-icon">{step.icon}</span>
                    <span className="mk-step-number" aria-hidden="true">
                      {index + 1}
                    </span>
                  </div>
                  <h3 className="mk-h3">
                    <span className="mk-visually-hidden">Step {index + 1}: </span>
                    {step.title}
                  </h3>
                  <p className="mk-muted">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------------- Features ---------------- */}
        <section id="features" className="mk-section">
          <div className="mk-container">
            <SectionHeading
              eyebrow="Features"
              title="Everything about your coverage, organized"
              intro="Built around the questions insured businesses ask their brokers every day."
            />
            <div className="mk-feature-grid">
              {FEATURES.map((feature) => (
                <article key={feature.title} className="mk-feature-card mk-reveal">
                  <span className="mk-feature-icon">{feature.icon}</span>
                  <h3 className="mk-h3">{feature.title}</h3>
                  <p className="mk-muted">{feature.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- Security ---------------- */}
        <section id="security" className="mk-section mk-security">
          <div className="mk-container mk-security-grid">
            <div className="mk-security-copy mk-reveal">
              <p className="mk-eyebrow mk-eyebrow-light">Security</p>
              <h2 className="mk-h2 mk-h2-light">Your policies are private. We keep them that way.</h2>
              <p className="mk-lead mk-lead-light">
                Insurance documents hold personal details. Security is built into how the app stores
                and serves them, not added on later.
              </p>
              <div className="mk-security-visual" aria-hidden="true">
                <span className="mk-security-ring mk-security-ring-outer" />
                <span className="mk-security-ring mk-security-ring-inner" />
                <span className="mk-security-badge">
                  <LockIcon size={44} />
                </span>
              </div>
            </div>

            <div>
              <ul className="mk-security-list">
                {SECURITY_POINTS.map((point) => (
                  <li key={point.title} className="mk-security-item mk-reveal">
                    <span className="mk-security-icon">{point.icon}</span>
                    <div>
                      <h3 className="mk-h3 mk-h3-light">{point.title}</h3>
                      <p>{point.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mk-security-note mk-reveal">
                AI features send your document and policy details to Google Gemini to be processed.
                Read exactly how in our{' '}
                <a href="/privacy" onClick={openPrivacy}>
                  Privacy Policy
                </a>
                .
              </p>
            </div>
          </div>
        </section>

        {/* ---------------- Final call to action ---------------- */}
        <section className="mk-cta">
          <div className="mk-container">
            <div className="mk-cta-band mk-reveal">
              <div>
                <h2 className="mk-h2 mk-h2-light">Take control of your coverage</h2>
                <p className="mk-lead mk-lead-light">
                  Free during early access. Add your first policy in minutes.
                </p>
              </div>
              <button
                type="button"
                className="mk-button mk-button-primary mk-button-large mk-button-on-dark"
                onClick={nav.onGetStarted}
              >
                Get started free
                <ArrowRightIcon size={18} />
              </button>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter nav={nav} onLandingPage />
    </div>
  )
}

export default LandingPage
