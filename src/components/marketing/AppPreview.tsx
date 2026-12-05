import { PRODUCT_NAME } from '../../brand'
import { ShieldCheckIcon, SparkleIcon } from './Icons'

// The picture on the right of the hero: a small, made-up dashboard and an AI
// chat bubble, built with HTML and CSS (no screenshot). All names and numbers
// are obviously fictional ("Sample", "Demo", "Example") and labeled as such.

const SAMPLE_POLICIES = [
  {
    type: 'Commercial Auto',
    company: 'Sample Casualty Co.',
    number: 'SAMPLE-1042',
    renews: 'Renews Aug 14, 2027',
    status: 'Active',
  },
  {
    type: 'Motor Truck Cargo',
    company: 'Demo Mutual',
    number: 'SAMPLE-2087',
    renews: 'Renews in 18 days',
    status: 'Expiring soon',
  },
  {
    type: 'General Liability',
    company: 'Example Insurance Co.',
    number: 'SAMPLE-3310',
    renews: 'Renews Nov 2, 2027',
    status: 'Active',
  },
]

function AppPreview() {
  return (
    // For screen readers, one sentence describes the whole picture.
    <div
      className="mk-preview"
      role="img"
      aria-label={`Preview of the ${PRODUCT_NAME} dashboard with three sample policies, and the AI assistant answering when a cargo policy renews.`}
    >
      <div className="mk-preview-window" aria-hidden="true">
        <div className="mk-preview-bar">
          <span className="mk-preview-dot" />
          <span className="mk-preview-dot" />
          <span className="mk-preview-dot" />
          <span className="mk-preview-sample">Sample data</span>
        </div>

        <div className="mk-preview-body">
          <div className="mk-preview-head">
            <div>
              <p className="mk-preview-kicker">Dashboard</p>
              <p className="mk-preview-title">Your policies</p>
            </div>
            <div className="mk-preview-stats">
              <span>
                <strong>2</strong> Active
              </span>
              <span>
                <strong>1</strong> Expiring soon
              </span>
            </div>
          </div>

          <ul className="mk-preview-list">
            {SAMPLE_POLICIES.map((policy) => (
              <li key={policy.number} className="mk-preview-row">
                <span className="mk-preview-icon">
                  <ShieldCheckIcon size={18} />
                </span>
                <span className="mk-preview-text">
                  <span className="mk-preview-type">{policy.type}</span>
                  <span className="mk-preview-meta">
                    {policy.company} · #{policy.number}
                  </span>
                </span>
                <span className="mk-preview-right">
                  <span
                    className={
                      'mk-badge ' + (policy.status === 'Active' ? 'mk-badge-active' : 'mk-badge-soon')
                    }
                  >
                    {policy.status}
                  </span>
                  <span className="mk-preview-renews">{policy.renews}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mk-preview-chat" aria-hidden="true">
        <p className="mk-chat-question">When does my cargo policy renew?</p>
        <div className="mk-chat-answer">
          <span className="mk-chat-avatar">
            <SparkleIcon size={16} />
          </span>
          <p>
            Your Motor Truck Cargo policy (Demo Mutual, #SAMPLE-2087) renews in 18 days. Your
            broker is Sample Agency.
          </p>
        </div>
      </div>
    </div>
  )
}

export default AppPreview
