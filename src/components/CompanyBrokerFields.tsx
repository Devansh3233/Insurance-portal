import type { Broker, CompanyContact, Policy } from '../types'
import type { EditErrors } from './policyFormValidation'
import FormTextField from './FormTextField'

type CompanyBrokerFieldsProps = {
  draft: Policy
  // The broker the policy had before editing, so turning the checkbox off
  // and on again brings it back instead of starting empty.
  originalBroker?: Broker
  errors: EditErrors
  // Ids of the inputs filled in from a dec page (shown highlighted).
  autoFilled: ReadonlySet<string>
  // Like the list editors, this hands back the whole updated draft.
  onChange: (updated: Policy) => void
}

const BLANK_BROKER: Broker = { agencyName: '', agentName: '', phone: '', email: '' }

// The "Insurance company" and "Broker / Agent" sections of the policy form.
function CompanyBrokerFields({
  draft,
  originalBroker,
  errors,
  autoFilled,
  onChange,
}: CompanyBrokerFieldsProps) {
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
          <FormTextField
            id="edit-company"
            highlighted={autoFilled.has('edit-company')}
            label="Company name"
            value={draft.company}
            onChange={(value) => onChange({ ...draft, company: value })}
            error={errors.companyName}
          />
          <FormTextField
            id="edit-company-phone"
            highlighted={autoFilled.has('edit-company-phone')}
            label="Phone"
            type="tel"
            optional
            value={draft.companyContact.phone}
            onChange={(value) => updateContact('phone', value)}
            error={errors.companyPhone}
          />
          <FormTextField
            id="edit-company-email"
            highlighted={autoFilled.has('edit-company-email')}
            label="Email"
            type="email"
            optional
            value={draft.companyContact.email}
            onChange={(value) => updateContact('email', value)}
            error={errors.companyEmail}
          />
          <FormTextField
            id="edit-company-website"
            highlighted={autoFilled.has('edit-company-website')}
            label="Website"
            type="url"
            optional
            value={draft.companyContact.website}
            onChange={(value) => updateContact('website', value)}
          />
          <FormTextField
            id="edit-company-claims"
            highlighted={autoFilled.has('edit-company-claims')}
            label="Claims phone"
            type="tel"
            optional
            value={draft.companyContact.claimsPhone ?? ''}
            onChange={(value) => updateContact('claimsPhone', value)}
            error={errors.claimsPhone}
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
            <FormTextField
              id="edit-broker-agency"
              highlighted={autoFilled.has('edit-broker-agency')}
              label="Agency name"
              value={draft.broker.agencyName}
              onChange={(value) => updateBroker('agencyName', value)}
              error={errors.brokerAgencyName}
            />
            <FormTextField
              id="edit-broker-agent"
              highlighted={autoFilled.has('edit-broker-agent')}
              label="Agent name"
              value={draft.broker.agentName}
              onChange={(value) => updateBroker('agentName', value)}
              error={errors.brokerAgentName}
            />
            <FormTextField
              id="edit-broker-phone"
              highlighted={autoFilled.has('edit-broker-phone')}
              label="Phone"
              type="tel"
              optional
              value={draft.broker.phone}
              onChange={(value) => updateBroker('phone', value)}
              error={errors.brokerPhone}
            />
            <FormTextField
              id="edit-broker-email"
              highlighted={autoFilled.has('edit-broker-email')}
              label="Email"
              type="email"
              optional
              value={draft.broker.email}
              onChange={(value) => updateBroker('email', value)}
              error={errors.brokerEmail}
            />
          </div>
        )}
      </section>
    </>
  )
}

export default CompanyBrokerFields
