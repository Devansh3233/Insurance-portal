import type { Policy, PolicyStatus } from '../data/mockPolicies'
import { getPolicyStatus, parseDate } from '../data/mockPolicies'
import './PolicyCard.css'

type PolicyCardProps = {
  policy: Policy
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

function PolicyCard({ policy }: PolicyCardProps) {
  const status = getPolicyStatus(policy)

  return (
    <article className="policy-card">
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
    </article>
  )
}

export default PolicyCard
