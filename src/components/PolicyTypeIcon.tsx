import type { ComponentType } from 'react'
import type { PolicyType } from '../types'
import {
  BriefcaseIcon,
  CarIcon,
  DocumentIcon,
  HeartHandIcon,
  HomeIcon,
  MedicalIcon,
  TruckIcon,
} from './marketing/Icons'

// One picture per policy type. Record<PolicyType, ...> means TypeScript
// reminds us to pick an icon if a new policy type is ever added.
const TYPE_ICONS: Record<PolicyType, ComponentType<{ size?: number }>> = {
  Auto: CarIcon,
  Home: HomeIcon,
  'Truck / Commercial Auto': TruckIcon,
  Business: BriefcaseIcon,
  Life: HeartHandIcon,
  Health: MedicalIcon,
  Other: DocumentIcon,
}

// The icon for a policy type, inside a soft blue rounded square.
// Decorative: the type is always written next to it.
function PolicyTypeIcon({ type, size = 20 }: { type: PolicyType; size?: number }) {
  const Icon = TYPE_ICONS[type]
  return (
    <span className="policy-type-icon" aria-hidden="true">
      <Icon size={size} />
    </span>
  )
}

export default PolicyTypeIcon
