import { useState } from 'react'
import type { ReactNode } from 'react'
import type { DocumentCategory, Policy, PolicyDocument } from '../types'
import {
  describePaymentMethod,
  formatDate,
  formatMoney,
  getPolicyStatus,
  getRenewalStatus,
  isVehiclePolicy,
  phoneHref,
  websiteHref,
} from '../types'
import Sidebar from '../components/Sidebar'
import type { NavItem } from '../components/Sidebar'
import StatusBadge from '../components/StatusBadge'
import PolicyEditForm from '../components/PolicyEditForm'
import RenewalForm from '../components/RenewalForm'
import ConfirmDialog from '../components/ConfirmDialog'
import PolicyDocuments from '../components/PolicyDocuments'
// Reuse the Dashboard's layout and header styles so all pages match.
import './DashboardPage.css'
import './PolicyDetailsPage.css'

type PolicyDetailsPageProps = {
  policies: Policy[]
  // The page looks the policy up by id in the list App loaded from Supabase.
  policyId: number | null
  documents: PolicyDocument[] // only this policy's documents
  documentsLoading: boolean
  documentsLoadError: string // '' = no error
  onRetryDocuments: () => void
  // These save to Supabase and throw an Error if that fails.
  onUpdatePolicy: (updated: Policy) => Promise<void>
  onDeletePolicy: (policyId: number) => Promise<void>
  onAddDocument: (policyId: number, file: File, category: DocumentCategory) => Promise<void>
  onDeleteDocument: (doc: PolicyDocument) => Promise<void>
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

function PolicyDetailsPage({
  policies,
  policyId,
  documents,
  documentsLoading,
  documentsLoadError,
  onRetryDocuments,
  onUpdatePolicy,
  onDeletePolicy,
  onAddDocument,
  onDeleteDocument,
  onBack,
  onNavigate,
  onLogOutClick,
}: PolicyDetailsPageProps) {
  // find() returns undefined if no policy has this id.
  const policy = policies.find((item) => item.id === policyId)
  const renewalStatus = policy ? getRenewalStatus(policy) : 'Upcoming'

  // true while the Edit Policy form is showing instead of the details.
  const [isEditing, setIsEditing] = useState(false)
  // Set when the form is opened with "+ Add Vehicle" or "+ Add Driver",
  // so it starts with a blank one of those. null for the normal Edit Policy button.
  const [startWithNew, setStartWithNew] = useState<'vehicle' | 'driver' | null>(null)

  // true while the Renew Policy form is showing instead of the details.
  const [isRenewing, setIsRenewing] = useState(false)
  // Confirmation shown after a renewal is saved ('' = nothing to show).
  const [savedMessage, setSavedMessage] = useState('')
  // true while the "Delete this policy?" box is open. Nothing is deleted
  // until the customer presses Delete Policy inside that box.
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  // true while Supabase is deleting the policy.
  const [deleting, setDeleting] = useState(false)
  // Shown if deleting failed ('' = no error).
  const [deleteError, setDeleteError] = useState('')

  function openEditForm(addNew: 'vehicle' | 'driver' | null) {
    setStartWithNew(addNew)
    setSavedMessage('')
    setIsEditing(true)
  }

  function openRenewalForm() {
    setSavedMessage('')
    setIsRenewing(true)
    window.scrollTo(0, 0)
  }

  // If saving fails, onUpdatePolicy throws, the lines after it don't run, and
  // the form (which called us) stays open and shows the error.
  async function handleSave(updated: Policy) {
    await onUpdatePolicy(updated) // App saves it to Supabase, then updates its list
    setIsEditing(false)
    window.scrollTo(0, 0)
  }

  // Same update path as Edit: the SAME policy (same id) is replaced, never duplicated.
  async function handleRenewalSave(renewed: Policy) {
    await onUpdatePolicy(renewed)
    setIsRenewing(false)
    setSavedMessage('Policy renewal information saved.')
    window.scrollTo(0, 0)
  }

  async function handleConfirmDelete(policyId: number) {
    setShowDeleteConfirm(false)
    setDeleteError('')
    setDeleting(true)
    try {
      // On success App leaves this page, so there's nothing more to do.
      await onDeletePolicy(policyId)
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : 'Something went wrong. Please try again.',
      )
      setDeleting(false)
      window.scrollTo(0, 0)
    }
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
                {!isEditing && !isRenewing && (
                  <>
                    <button
                      type="button"
                      className="edit-policy-button"
                      onClick={() => openEditForm(null)}
                    >
                      Edit Policy
                    </button>
                    {/* Secondary on purpose: it only opens the confirmation box. */}
                    <button
                      type="button"
                      className="delete-policy-button"
                      onClick={() => setShowDeleteConfirm(true)}
                      disabled={deleting}
                    >
                      {deleting ? 'Deleting…' : 'Delete Policy'}
                    </button>
                  </>
                )}
              </div>
            </header>

            <ConfirmDialog
              open={showDeleteConfirm}
              title="Delete this policy?"
              message="This will remove this policy and its associated information from your policy list. This action cannot be undone."
              confirmLabel="Delete Policy"
              onConfirm={() => handleConfirmDelete(policy.id)}
              onCancel={() => setShowDeleteConfirm(false)}
            />

            {deleteError && (
              <p className="save-error" role="alert">
                {deleteError}
              </p>
            )}

            {/* The page shows ONE of: the edit form, the renewal form, or the details.
                Cancel just hides a form; its unsaved changes are thrown away with it. */}
            {isEditing && (
              <PolicyEditForm
                policy={policy}
                startWithNew={startWithNew}
                onSave={handleSave}
                onCancel={() => setIsEditing(false)}
              />
            )}

            {isRenewing && (
              <RenewalForm
                policy={policy}
                onSave={handleRenewalSave}
                onCancel={() => setIsRenewing(false)}
              />
            )}

            {savedMessage && !isEditing && !isRenewing && (
              // role="status" lets screen readers announce the message.
              <p className="details-saved-message" role="status">
                {savedMessage}
              </p>
            )}

            {!isEditing && !isRenewing && (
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
                    {/* Contact details are optional, so each shows "Not listed" when blank. */}
                    <DetailRow label="Phone">
                      {policy.companyContact.phone ? (
                        <a href={phoneHref(policy.companyContact.phone)}>
                          {policy.companyContact.phone}
                        </a>
                      ) : (
                        'Not listed'
                      )}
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
                      {policy.companyContact.email ? (
                        <a href={'mailto:' + policy.companyContact.email}>
                          {policy.companyContact.email}
                        </a>
                      ) : (
                        'Not listed'
                      )}
                    </DetailRow>
                    <DetailRow label="Website">
                      {policy.companyContact.website ? (
                        // noopener noreferrer: the new tab can't control or see this page
                        <a
                          href={websiteHref(policy.companyContact.website)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {policy.companyContact.website}
                        </a>
                      ) : (
                        'Not listed'
                      )}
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
                        {policy.broker.phone ? (
                          <a href={phoneHref(policy.broker.phone)}>{policy.broker.phone}</a>
                        ) : (
                          'Not listed'
                        )}
                      </DetailRow>
                      <DetailRow label="Email">
                        {policy.broker.email ? (
                          <a href={'mailto:' + policy.broker.email}>{policy.broker.email}</a>
                        ) : (
                          'Not listed'
                        )}
                      </DetailRow>
                    </dl>
                  ) : (
                    <p className="details-empty">No broker or agent on file.</p>
                  )}
                </section>

                {/* Payment INFORMATION only: what the policy costs and how it's paid. */}
                <section className="details-section">
                  <h2 className="details-section-title">Premium &amp; Payment</h2>
                  {policy.payment ? (
                    <dl className="details-list">
                      <DetailRow label="Premium">{formatMoney(policy.payment.premium)}</DetailRow>
                      <DetailRow label="Payment frequency">{policy.payment.frequency}</DetailRow>
                      <DetailRow label="Payment amount">
                        {formatMoney(policy.payment.paymentAmount)}
                      </DetailRow>
                      <DetailRow label="Payment method">
                        {describePaymentMethod(policy.payment)}
                      </DetailRow>
                      <DetailRow label="Next payment">
                        {policy.payment.nextPaymentDate
                          ? formatDate(policy.payment.nextPaymentDate)
                          : '—'}
                      </DetailRow>
                    </dl>
                  ) : (
                    <p className="details-empty">No payment information on file.</p>
                  )}
                  {/* Opens the Edit Policy form, which includes the payment fields. */}
                  <button
                    type="button"
                    className="edit-policy-button details-section-button"
                    onClick={() => openEditForm(null)}
                  >
                    Edit Payment Information
                  </button>
                </section>

                {/* A record of the customer's renewal. It does not renew with the insurer. */}
                <section className="details-section">
                  <h2 className="details-section-title">Renewal</h2>
                  <dl className="details-list">
                    <DetailRow label="Current expiration">
                      {formatDate(policy.expirationDate)}
                    </DetailRow>
                    <DetailRow label="Renewal status">
                      <span className={'renewal-badge renewal-' + renewalStatus.toLowerCase()}>
                        {renewalStatus}
                      </span>
                    </DetailRow>
                  </dl>
                  {/* Already renewed for this term? Then there's nothing to renew yet. */}
                  {renewalStatus !== 'Renewed' && (
                    <button
                      type="button"
                      className="edit-policy-button details-section-button"
                      onClick={openRenewalForm}
                    >
                      Renew Policy
                    </button>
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

                {/* Documents are saved separately from the policy (Supabase Storage
                    + the documents table), and App loads them on their own. */}
                <PolicyDocuments
                  documents={documents}
                  loading={documentsLoading}
                  loadError={documentsLoadError}
                  onRetryLoad={onRetryDocuments}
                  onUpload={(file, category) => onAddDocument(policy.id, file, category)}
                  onDelete={onDeleteDocument}
                />
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}

export default PolicyDetailsPage
