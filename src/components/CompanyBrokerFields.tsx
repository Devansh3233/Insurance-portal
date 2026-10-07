import type { Broker, CompanyContact, Policy } from '../data/mockPolicies'
import type { EditErrors } from './policyFormValidation'

type CompanyBrokerFieldsProps = {
  draft: Policy
  // The broker the policy had before editing, so turning the checkbox off
  // and on again brings it back instead of starting empty.
  originalBroker?: Broker
  errors: EditErrors
  // Like the list editors, this hands back the whole updated draft.
  onChange: (updated: Policy) => void
}

type TextFieldProps = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  type?: string
  optional?: boolean
  error?: string
}

// One labelled input with an optional error message. Used only in this file,
// so it lives here instead of in its own file.
function TextField({ id, label, value, onChange, type = 'text', optional, error }: TextFieldProps) {
  return (
    <div className="edit-field">
      <label htmlFor={id}>
        {label} {optional && <span className="edit-optional">(optional)</span>}
      </label>
      <input
        id={id}
        type={type}
        className={error ? 'input-error' : ''}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? id + '-error' : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && (
        <p id={id + '-error'} className="edit-error">
          {error}
        </p>
      )}
    </div>
  )
}

const BLANK_BROKER: Broker = { agencyName: '', agentName: '', phone: '', email: '' }

// The "Insurance company" and "Broker / Agent" sections of the policy form.
function CompanyBrokerFields({ draft, originalBroker, errors, onChange }: CompanyBrokerFieldsProps) {
  function updateContact(field: keyof CompanyContact, value: string) {
    onChange({ ...draft, companyContact: { ...draft.companyContact, [field]: value } })
  }

  function updateBroker(field: keyof Broker, value: string) {
    if (!draft.broker) return
    onChange({ ...draft, broker: { ...draft.broker, [field]: value } })
  }

  function handleBrokerToggle(hasBroker: boolean) {
    // undefined = "no broker on this policy"
    onChange({ ...draft, broker: hasBroker ? (originalBroker ?? BLANK_BROKER) : undefined })
  }

  return (
    <>
      <section className="edit-section">
        <h2 className="edit-section-title">Insurance company</h2>
        <div className="edit-grid">
          <TextField
            id="edit-company"
            label="Company name"
            value={draft.company}
            onChange={(value) => onChange({ ...draft, company: value })}
            error={errors.companyName}
          />
          <TextField
            id="edit-company-phone"
            label="Phone"
            type="tel"
            optional
            value={draft.companyContact.phone}
            onChange={(value) => updateContact('phone', value)}
          />
          <TextField
            id="edit-company-email"
            label="Email"
            type="email"
            optional
            value={draft.companyContact.email}
            onChange={(value) => updateContact('email', value)}
          />
          <TextField
            id="edit-company-website"
            label="Website"
            type="url"
            optional
            value={draft.companyContact.website}
            onChange={(value) => updateContact('website', value)}
          />
          <TextField
            id="edit-company-claims"
            label="Claims phone"
            type="tel"
            optional
            value={draft.companyContact.claimsPhone ?? ''}
            onChange={(value) => updateContact('claimsPhone', value)}
          />
        </div>
      </section>

      <section className="edit-section">
        <h2 className="edit-section-title">Broker / Agent</h2>
        <label className="edit-checkbox">
          <input
            type="checkbox"
            checked={draft.broker !== undefined}
            onChange={(event) => handleBrokerToggle(event.target.checked)}
          />
          This policy has a broker or agent
        </label>

        {draft.broker && (
          <div className="edit-grid edit-broker-grid">
            <TextField
              id="edit-broker-agency"
              label="Agency name"
              value={draft.broker.agencyName}
              onChange={(value) => updateBroker('agencyName', value)}
              error={errors.brokerAgencyName}
            />
            <TextField
              id="edit-broker-agent"
              label="Agent name"
              value={draft.broker.agentName}
              onChange={(value) => updateBroker('agentName', value)}
              error={errors.brokerAgentName}
            />
            <TextField
              id="edit-broker-phone"
              label="Phone"
              type="tel"
              optional
              value={draft.broker.phone}
              onChange={(value) => updateBroker('phone', value)}
            />
            <TextField
              id="edit-broker-email"
              label="Email"
              type="email"
              optional
              value={draft.broker.email}
              onChange={(value) => updateBroker('email', value)}
            />
          </div>
        )}
      </section>
    </>
  )
}

export default CompanyBrokerFields
