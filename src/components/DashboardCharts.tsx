import type { Policy, PolicyStatus, PolicyType } from '../types'
import { countByStatus } from '../types'
import './DashboardCharts.css'

// One colour per policy type, from the brand's navy/blue/teal/slate family.
// Record<PolicyType, string> forces us to give every type a colour.
const TYPE_COLORS: Record<PolicyType, string> = {
  Auto: '#1e3a8a',
  Home: '#3b82f6',
  'Truck / Commercial Auto': '#0f766e',
  Business: '#2dd4bf',
  Life: '#93c5fd',
  Health: '#64748b',
  Other: '#cbd5e1',
}

const ALL_TYPES = Object.keys(TYPE_COLORS) as PolicyType[]

// ---------------------------------------------------------------------------
// Donut chart: policies by type
// ---------------------------------------------------------------------------

type PolicyTypeChartProps = {
  policies: Policy[]
  selectedType: PolicyType | null
  onSelectType: (type: PolicyType | null) => void
}

// A circle with this radius has a circumference of (almost exactly) 100,
// so a slice's stroke length can simply be its percentage.
const DONUT_RADIUS = 15.915

export function PolicyTypeChart({
  policies,
  selectedType,
  onSelectType,
}: PolicyTypeChartProps) {
  const total = policies.length

  // Count each type, keeping only types the user actually has.
  const typeCounts = ALL_TYPES.map((type) => ({
    type,
    count: policies.filter((policy) => policy.type === type).length,
  })).filter((item) => item.count > 0)

  // Work out where each slice starts and how long it is (both in percent).
  const slices: { type: PolicyType; count: number; percent: number; start: number }[] = []
  let percentSoFar = 0
  for (const item of typeCounts) {
    const percent = total === 0 ? 0 : (item.count / total) * 100
    slices.push({ ...item, percent, start: percentSoFar })
    percentSoFar += percent
  }

  // Text version of the chart for screen readers.
  const chartLabel =
    'Policies by type: ' +
    typeCounts.map((item) => `${item.type} ${item.count}`).join(', ')

  return (
    <section className="chart-card">
      <div className="chart-header">
        <h2 className="chart-title">Policies by type</h2>
        <p className="chart-hint">Click a type to filter your policies.</p>
      </div>

      <div className="donut-layout">
        <svg className="donut" viewBox="0 0 42 42" role="img" aria-label={chartLabel}>
          {/* Grey background ring */}
          <circle cx="21" cy="21" r={DONUT_RADIUS} fill="none" stroke="#f1f5f9" strokeWidth="5" />

          {/* Each slice is the same circle, but only part of its outline is drawn:
              strokeDasharray = "drawn length, gap length"
              strokeDashoffset moves the start so slices sit end to end,
              beginning at 12 o'clock (the +25). */}
          {slices.map((slice) => (
            <circle
              key={slice.type}
              cx="21"
              cy="21"
              r={DONUT_RADIUS}
              fill="none"
              stroke={TYPE_COLORS[slice.type]}
              strokeWidth="5"
              strokeDasharray={`${slice.percent} ${100 - slice.percent}`}
              strokeDashoffset={25 - slice.start}
              // Fade the other slices while one type is selected.
              opacity={selectedType === null || selectedType === slice.type ? 1 : 0.25}
            />
          ))}

          <text x="21" y="22" className="donut-total">
            {total}
          </text>
          <text x="21" y="27" className="donut-caption">
            {total === 1 ? 'policy' : 'policies'}
          </text>
        </svg>

        {/* Clicking a type filters "Your Policies". Clicking it again clears the filter. */}
        <ul className="chart-legend">
          {typeCounts.map((item) => (
            <li key={item.type}>
              <button
                type="button"
                className={
                  item.type === selectedType ? 'legend-button selected' : 'legend-button'
                }
                aria-pressed={item.type === selectedType}
                onClick={() => onSelectType(item.type === selectedType ? null : item.type)}
              >
                <span
                  className="legend-swatch"
                  style={{ backgroundColor: TYPE_COLORS[item.type] }}
                  aria-hidden="true"
                />
                <span className="legend-label">{item.type}</span>
                <span className="legend-count">{item.count}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Bar chart: policies by status
// ---------------------------------------------------------------------------

type PolicyStatusChartProps = {
  policies: Policy[]
}

const STATUSES: { status: PolicyStatus; className: string }[] = [
  { status: 'Active', className: 'bar-active' },
  { status: 'Expiring Soon', className: 'bar-expiring-soon' },
  { status: 'Expired', className: 'bar-expired' },
]

export function PolicyStatusChart({ policies }: PolicyStatusChartProps) {
  const total = policies.length

  return (
    <section className="chart-card">
      <div className="chart-header">
        <h2 className="chart-title">Policy status</h2>
        <p className="chart-hint">How many policies are in each stage.</p>
      </div>

      <ul className="status-bars">
        {STATUSES.map(({ status, className }) => {
          const count = countByStatus(policies, status)
          // Guard against dividing by zero when there are no policies.
          const percent = total === 0 ? 0 : (count / total) * 100

          return (
            <li key={status} className="status-row">
              <div className="status-row-label">
                <span className="status-row-name">
                  <span className={'status-dot ' + className} aria-hidden="true" />
                  {status}
                </span>
                <span className="status-row-count">
                  {count}
                  <span className="status-row-percent"> · {Math.round(percent)}%</span>
                </span>
              </div>
              {/* The bar is purely visual; the number above carries the meaning. */}
              <div className="bar-track" aria-hidden="true">
                <div className={'bar-fill ' + className} style={{ width: `${percent}%` }} />
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
