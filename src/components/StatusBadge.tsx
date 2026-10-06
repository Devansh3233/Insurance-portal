import type { PolicyStatus } from '../data/mockPolicies'
import './StatusBadge.css'

type StatusBadgeProps = {
  status: PolicyStatus
}

// Coloured pill showing a policy's status. Used on policy cards and the details page.
function StatusBadge({ status }: StatusBadgeProps) {
  // e.g. 'Expiring Soon' -> 'status-expiring-soon'
  const className = 'status-' + status.toLowerCase().replace(' ', '-')

  return <span className={'status-badge ' + className}>{status}</span>
}

export default StatusBadge
