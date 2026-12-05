import type { Policy } from '../types'
import { EXPIRING_SOON_DAYS, daysUntil, describeDaysLeft, formatDate } from '../types'
import PolicyTypeIcon from './PolicyTypeIcon'
import { CalendarIcon } from './marketing/Icons'
import './UpcomingRenewals.css'

// How many policies the panel lists.
const MAX_SHOWN = 5

// Under 15 days left: red. Up to 30 days (the same window as the
// "Expiring Soon" badge): amber. Later than that: calm grey.
const URGENT_DAYS = 15

function urgencyClass(daysLeft: number): string {
  if (daysLeft < URGENT_DAYS) return 'renewal-days urgent'
  if (daysLeft <= EXPIRING_SOON_DAYS) return 'renewal-days soon'
  return 'renewal-days later'
}

type UpcomingRenewalsProps = {
  policies: Policy[]
  onViewAll: () => void // opens My Policies
}

// The Dashboard panel listing the next policies to expire, soonest first.
// Policies that have already expired are left out: they're counted on the
// "Expired" card instead.
function UpcomingRenewals({ policies, onViewAll }: UpcomingRenewalsProps) {
  const upcoming = policies
    .map((policy) => ({ policy, daysLeft: daysUntil(policy.expirationDate) }))
    .filter((item) => item.daysLeft >= 0)
    .sort((a, b) => a.daysLeft - b.daysLeft)

  const shown = upcoming.slice(0, MAX_SHOWN)

  return (
    <section className="renewals-card" aria-labelledby="renewals-title">
      <div className="renewals-header">
        <div>
          <h2 id="renewals-title" className="chart-title">
            Upcoming renewals
          </h2>
          <p className="chart-hint">Your next policies to expire, soonest first.</p>
        </div>
        <button type="button" className="renewals-view-all" onClick={onViewAll}>
          View all
        </button>
      </div>

      {shown.length === 0 ? (
        <div className="renewals-empty">
          <CalendarIcon size={28} />
          <p>No upcoming renewals. Policies you add will appear here as they get closer to expiring.</p>
        </div>
      ) : (
        <ul className="renewals-list">
          {shown.map(({ policy, daysLeft }) => (
            <li key={policy.id} className="renewal-row">
              <PolicyTypeIcon type={policy.type} />
              <div className="renewal-text">
                <span className="renewal-company">{policy.company}</span>
                <span className="renewal-meta">
                  {policy.type} · Expires {formatDate(policy.expirationDate)}
                </span>
              </div>
              <span className={urgencyClass(daysLeft)}>
                {daysLeft === 0 || daysLeft === 1
                  ? describeDaysLeft(daysLeft)
                  : `${daysLeft} days left`}
              </span>
            </li>
          ))}
        </ul>
      )}

      {upcoming.length > MAX_SHOWN && (
        <p className="renewals-more">
          Showing the next {MAX_SHOWN} of {upcoming.length} upcoming renewals.
        </p>
      )}
    </section>
  )
}

export default UpcomingRenewals
