import type { Policy, PolicyStatus } from '../data/mockPolicies'
import { getPolicyStatus, parseDate } from '../data/mockPolicies'
import './PolicyCard.css'

type PolicyCardProps = {
  policy: Policy
  // Both optional (the "?"). The Dashboard leaves them out, so its cards
  // are not clickable. My Policies passes them to make cards selectable.
  onSelect?: () => void
  isSelected?: boolean
}

// Shows a date like 'Mar 15, 2027'.
function formatDate(dateText: string): string {
  return parseDate(dateText).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

// CSS class for the coloured status badge, e.g. 'Expiring Soon' -> 'status-expiring-soon'.
function statusClassName(status: PolicyStatus): string {
  return 'status-' + status.toLowerCase().replace(' ', '-')
}

function PolicyCard({ policy, onSelect, isSelected = false }: PolicyCardProps) {
  const status = getPolicyStatus(policy)

  let cardClassName = 'policy-card'
  if (onSelect) cardClassName += ' selectable'
  if (isSelected) cardClassName += ' selected'

  return (
    <article className={cardClassName}>
      <div className="policy-card-top">
        <span className="policy-card-type">{policy.type}</span>
        <span className={'status-badge ' + statusClassName(status)}>{status}</span>
      </div>

      <h3 className="policy-card-company">{policy.company}</h3>

      {/* <dl> is a "description list": good HTML for label/value pairs. */}
      <dl className="policy-card-details">
        <div>
          <dt>Policy number</dt>
          <dd>{policy.policyNumber}</dd>
        </div>
        <div>
          <dt>Effective</dt>
          <dd>{formatDate(policy.effectiveDate)}</dd>
        </div>
        <div>
          <dt>Expires</dt>
          <dd>{formatDate(policy.expirationDate)}</dd>
        </div>
      </dl>

      {/* Only shown when the card is selectable. CSS stretches this button's
          click area over the whole card, so clicking anywhere selects it,
          while keyboard users can still Tab to a real button. */}
      {onSelect && (
        <button
          type="button"
          className="policy-card-select"
          onClick={onSelect}
          aria-label={`View details for ${policy.company} ${policy.policyNumber}`}
        >
          View details
        </button>
      )}
    </article>
  )
}

export default PolicyCard
