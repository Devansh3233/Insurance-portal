import type { Policy } from '../types'
import { daysUntil, describeDaysLeft, formatDate, formatMoney, getPolicyStatus } from '../types'
import StatusBadge from './StatusBadge'
import PolicyTypeIcon from './PolicyTypeIcon'
import './PolicyCard.css'

type PolicyCardProps = {
  policy: Policy
  // Optional (the "?"). The Dashboard leaves it out, so its cards are not
  // clickable. My Policies passes it so clicking a card opens its details.
  onSelect?: () => void
}

function PolicyCard({ policy, onSelect }: PolicyCardProps) {
  const cardClassName = onSelect ? 'policy-card selectable' : 'policy-card'
  const daysLeft = daysUntil(policy.expirationDate)

  return (
    <article className={cardClassName}>
      <div className="policy-card-top">
        <PolicyTypeIcon type={policy.type} />
        <StatusBadge status={getPolicyStatus(policy)} />
      </div>

      <span className="policy-card-type">{policy.type}</span>
      <h3 className="policy-card-company">{policy.company}</h3>

      <p className="policy-card-number">Policy #{policy.policyNumber}</p>

      {/* <dl> is a "description list": good HTML for label/value pairs. */}
      <dl className="policy-card-details">
        <div>
          <dt>Expires</dt>
          <dd>
            {formatDate(policy.expirationDate)}
            <span className="policy-card-subvalue">{describeDaysLeft(daysLeft)}</span>
          </dd>
        </div>
        <div>
          <dt>Premium</dt>
          {/* What the policy costs and how often it's paid. */}
          {policy.payment ? (
            <dd>
              {formatMoney(policy.payment.premium)}
              <span className="policy-card-subvalue">{policy.payment.frequency}</span>
            </dd>
          ) : (
            <dd className="policy-card-missing">Not added</dd>
          )}
        </div>
      </dl>

      {/* Only shown when the card is selectable. CSS stretches this button's
          click area over the whole card, so clicking anywhere opens it,
          while keyboard users can still Tab to a real button. */}
      {onSelect && (
        <button
          type="button"
          className="policy-card-select"
          onClick={onSelect}
          aria-label={`View details for ${policy.company} ${policy.policyNumber}`}
        >
          View details →
        </button>
      )}
    </article>
  )
}

export default PolicyCard
