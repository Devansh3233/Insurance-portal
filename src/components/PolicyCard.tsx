import type { Policy } from '../data/mockPolicies'
import {
  describePaymentMethod,
  formatDate,
  formatMoney,
  getPolicyStatus,
} from '../data/mockPolicies'
import StatusBadge from './StatusBadge'
import './PolicyCard.css'

type PolicyCardProps = {
  policy: Policy
  // Optional (the "?"). The Dashboard leaves it out, so its cards are not
  // clickable. My Policies passes it so clicking a card opens its details.
  onSelect?: () => void
}

function PolicyCard({ policy, onSelect }: PolicyCardProps) {
  const cardClassName = onSelect ? 'policy-card selectable' : 'policy-card'

  return (
    <article className={cardClassName}>
      <div className="policy-card-top">
        <span className="policy-card-type">{policy.type}</span>
        <StatusBadge status={getPolicyStatus(policy)} />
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
        {/* What the policy costs and which payment method it's on. */}
        {policy.payment && (
          <>
            <div>
              <dt>Premium</dt>
              <dd>{formatMoney(policy.payment.premium)}</dd>
            </div>
            <div>
              <dt>Payment</dt>
              <dd>
                {describePaymentMethod(policy.payment)} · {policy.payment.frequency}
              </dd>
            </div>
          </>
        )}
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
          View details
        </button>
      )}
    </article>
  )
}

export default PolicyCard
