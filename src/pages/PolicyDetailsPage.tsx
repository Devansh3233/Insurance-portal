import { useState } from 'react'
import type { ReactNode } from 'react'
import type { Policy } from '../data/mockPolicies'
import { formatDate, getPolicyStatus, isVehiclePolicy } from '../data/mockPolicies'
import Sidebar from '../components/Sidebar'
import type { NavItem } from '../components/Sidebar'
import StatusBadge from '../components/StatusBadge'
import PolicyEditForm from '../components/PolicyEditForm'
// Reuse the Dashboard's layout and header styles so all pages match.
import './DashboardPage.css'
import './PolicyDetailsPage.css'

type PolicyDetailsPageProps = {
  policies: Policy[]
  // The page looks the policy up by id in the list from App.
  // Later this is where we'll load the policy from the backend by its id.
  policyId: number | null
  onUpdatePolicy: (updated: Policy) => void
  onBack: () => void
  onNavigate: (item: NavItem) => void
  onLogOutClick: () => void
}

type DetailRowProps = {
  label: string
  // ReactNode = anything React can display: text, a number, a link, a badge...
  children: ReactNode
}

// One "label: value" line inside a section. Used only on this page,
// so it lives here instead of in its own file.
function DetailRow({ label, children }: DetailRowProps) {
  return (
    <div className="detail-row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

// Shows only the last 4 characters of a license number, e.g. '•••• 0001'.
// The full number is only visible inside the Edit Policy form.
function maskLicenseNumber(licenseNumber: string): string {
  return '•••• ' + licenseNumber.slice(-4) // slice(-4) = the last 4 characters
}

// 'tel:' links need just the digits: '(312) 555-0100' -> 'tel:3125550100'.
function phoneHref(phone: string): string {
  return 'tel:' + phone.replace(/\D/g, '') // \D = "any character that is not a digit"
}

function PolicyDetailsPage({
  policies,
  policyId,
  onUpdatePolicy,
  onBack,
  onNavigate,
  onLogOutClick,
}: PolicyDetailsPageProps) {
  // find() returns undefined if no policy has this id.
  const policy = policies.find((item) => item.id === policyId)

  // true while the Edit Policy form is showing instead of the details.
  const [isEditing, setIsEditing] = useState(false)
  // Set when the form is opened with "+ Add Vehicle" or "+ Add Driver",
  // so it starts with a blank one of those. null for the normal Edit Policy button.
  const [startWithNew, setStartWithNew] = useState<'vehicle' | 'driver' | null>(null)

  function openEditForm(addNew: 'vehicle' | 'driver' | null) {
    setStartWithNew(addNew)
    setIsEditing(true)
  }

  function handleSave(updated: Policy) {
    onUpdatePolicy(updated) // App replaces the policy in its list
    setIsEditing(false)
    window.scrollTo(0, 0)
  }

  return (
    <div className="dashboard-layout">
      {/* Details are part of the My Policies section, so that link stays highlighted. */}
      <Sidebar activeItem="policies" onNavigate={onNavigate} onLogOutClick={onLogOutClick} />

      <main className="dashboard-main">
        <button type="button" className="back-button" onClick={onBack}>
          ← Back to My Policies
        </button>

        {policy === undefined ? (
          <section className="dashboard-empty">
            <h2>Policy not found</h2>
            <p>This policy may have been removed. Go back to see all your policies.</p>
          </section>
        ) : (
          <>
            <header className="details-header">
              <div>
                <p className="details-type">{policy.type}</p>
                <h1 className="dashboard-title">{policy.company}</h1>
                <p className="dashboard-subtitle">Policy {policy.policyNumber}</p>
              </div>
              <div className="details-header-actions">
                <StatusBadge status={getPolicyStatus(policy)} />
                {!isEditing && (
                  <button
                    type="button"
                    className="edit-policy-button"
                    onClick={() => openEditForm(null)}
                  >
                    Edit Policy
                  </button>
                )}
              </div>
            </header>

            {isEditing ? (
              // Cancel just hides the form; its unsaved draft is thrown away with it.
              <PolicyEditForm
                policy={policy}
                startWithNew={startWithNew}
                onSave={handleSave}
                onCancel={() => setIsEditing(false)}
              />
            ) : (
              <div className="details-grid">
                <section className="details-section">
                  <h2 className="details-section-title">Policy information</h2>
                  <dl className="details-list">
                    <DetailRow label="Policy type">{policy.type}</DetailRow>
                    <DetailRow label="Policy number">{policy.policyNumber}</DetailRow>
                    <DetailRow label="Effective date">{formatDate(policy.effectiveDate)}</DetailRow>
                    <DetailRow label="Expiration date">{formatDate(policy.expirationDate)}</DetailRow>
                    <DetailRow label="Status">
                      <StatusBadge status={getPolicyStatus(policy)} />
                    </DetailRow>
                  </dl>
                </section>

                <section className="details-section">
                  <h2 className="details-section-title">Insured</h2>
                  <dl className="details-list">
                    <DetailRow label="Insured name">{policy.insuredName}</DetailRow>
                    {/* ?? means "use the right side if the left side is missing" */}
                    <DetailRow label="Additional insured">
                      {policy.additionalInsured ?? 'None'}
                    </DetailRow>
                  </dl>
                </section>

                <section className="details-section">
                  <h2 className="details-section-title">Insurance company</h2>
                  <dl className="details-list">
                    <DetailRow label="Company">{policy.company}</DetailRow>
                    <DetailRow label="Phone">
                      <a href={phoneHref(policy.companyContact.phone)}>
                        {policy.companyContact.phone}
                      </a>
                    </DetailRow>
                    <DetailRow label="Claims phone">
                      {policy.companyContact.claimsPhone ? (
                        <a href={phoneHref(policy.companyContact.claimsPhone)}>
                          {policy.companyContact.claimsPhone}
                        </a>
                      ) : (
                        'Not listed'
                      )}
                    </DetailRow>
                    <DetailRow label="Email">
                      <a href={'mailto:' + policy.companyContact.email}>
                        {policy.companyContact.email}
                      </a>
                    </DetailRow>
                    <DetailRow label="Website">
                      {/* noopener noreferrer: the new tab can't control or see this page */}
                      <a
                        href={policy.companyContact.website}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {policy.companyContact.website}
                      </a>
                    </DetailRow>
                  </dl>
                </section>

                <section className="details-section">
                  <h2 className="details-section-title">Broker / Agent</h2>
                  {policy.broker ? (
                    <dl className="details-list">
                      <DetailRow label="Agency">{policy.broker.agencyName}</DetailRow>
                      <DetailRow label="Agent">{policy.broker.agentName}</DetailRow>
                      <DetailRow label="Phone">
                        <a href={phoneHref(policy.broker.phone)}>{policy.broker.phone}</a>
                      </DetailRow>
                      <DetailRow label="Email">
                        <a href={'mailto:' + policy.broker.email}>{policy.broker.email}</a>
                      </DetailRow>
                    </dl>
                  ) : (
                    <p className="details-empty">No broker or agent on file.</p>
                  )}
                </section>

                {/* Vehicle policies (Auto, Truck) list every covered vehicle. */}
                {isVehiclePolicy(policy.type) && (
                  <section className="details-section">
                    <h2 className="details-section-title">Vehicles Covered</h2>
                    {policy.vehicles && policy.vehicles.length > 0 ? (
                      <ol className="entry-list">
                        {policy.vehicles.map((vehicle, index) => (
                          <li key={vehicle.id} className="entry-list-item">
                            <p className="entry-list-number">Vehicle {index + 1}</p>
                            <p className="entry-list-name">
                              {vehicle.year} {vehicle.make} {vehicle.model}
                            </p>
                            <p className="entry-list-detail">VIN: {vehicle.vin}</p>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="details-empty">No vehicles on file.</p>
                    )}
                    {/* Opens Edit Policy with a new blank vehicle already added. */}
                    <button
                      type="button"
                      className="add-entry-button"
                      onClick={() => openEditForm('vehicle')}
                    >
                      + Add Vehicle
                    </button>
                  </section>
                )}

                {/* Vehicle policies (Auto, Truck) also list their drivers. */}
                {isVehiclePolicy(policy.type) && (
                  <section className="details-section">
                    <h2 className="details-section-title">Drivers</h2>
                    {policy.drivers && policy.drivers.length > 0 ? (
                      <ol className="entry-list">
                        {policy.drivers.map((driver, index) => (
                          <li key={driver.id} className="entry-list-item">
                            <p className="entry-list-number">Driver {index + 1}</p>
                            <p className="entry-list-name">{driver.name}</p>
                            <p className="entry-list-detail">
                              Date of birth: {formatDate(driver.dateOfBirth)}
                            </p>
                            <p className="entry-list-detail">
                              License: {maskLicenseNumber(driver.licenseNumber)}
                            </p>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="details-empty">No drivers on file.</p>
                    )}
                    {/* Opens Edit Policy with a new blank driver already added. */}
                    <button
                      type="button"
                      className="add-entry-button"
                      onClick={() => openEditForm('driver')}
                    >
                      + Add Driver
                    </button>
                  </section>
                )}

                {/* Auto keeps everything in its vehicle list, so it has nothing to show here.
                    Truck still shows its USDOT number. */}
                {(!isVehiclePolicy(policy.type) || policy.coveredItem.length > 0) && (
                  <section className="details-section">
                    <h2 className="details-section-title">What&apos;s covered</h2>
                    {/* The rows depend on the policy type (address for Home, plan for Health...),
                        so we just display whatever label/value pairs the policy has. */}
                    {policy.coveredItem.length > 0 ? (
                      <dl className="details-list">
                        {policy.coveredItem.map((detail) => (
                          <DetailRow key={detail.label} label={detail.label}>
                            {/* A field can be left blank in the edit form. */}
                            {detail.value || 'Not provided'}
                          </DetailRow>
                        ))}
                      </dl>
                    ) : (
                      <p className="details-empty">No coverage details on file.</p>
                    )}
                  </section>
                )}

                {/* Placeholder: real document storage comes in a later step. */}
                <section className="details-section details-documents">
                  <h2 className="details-section-title">Documents</h2>
                  <p className="details-empty">
                    No documents yet. Document upload is coming in a later step.
                  </p>
                </section>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}

export default PolicyDetailsPage
