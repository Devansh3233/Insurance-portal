import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { Contact, ContactKind } from '../data/mockContacts'
import { phoneHref, websiteHref } from '../data/mockPolicies'
import FormTextField from './FormTextField'
import { checkEmail, checkPhone, formatPhone } from './policyFormValidation'
// FormTextField's look (.edit-field, .edit-grid, buttons) comes from here.
import './PolicyEditForm.css'
import './ContactsDialog.css'

type ContactsDialogProps = {
  kind: ContactKind
  contacts: Contact[] // all contacts; this pop-up shows only the ones of `kind`
  onAdd: (newContact: Omit<Contact, 'id'>) => void // App gives it an id
  onDelete: (contactId: number) => void
  onClose: () => void
}

// One optional message per field of the "Add new" form.
type ContactErrors = {
  name?: string
  phone?: string
  email?: string
}

// The "Add new" form's fields as typed.
type ContactForm = {
  name: string
  agentName: string
  phone: string
  email: string
  address: string
  website: string
}

const EMPTY_FORM: ContactForm = {
  name: '',
  agentName: '',
  phone: '',
  email: '',
  address: '',
  website: '',
}

// Pop-up listing brokers OR carriers, with an "Add new" form.
// App only shows it while it's open, so it opens as soon as it appears.
function ContactsDialog({ kind, contacts, onAdd, onDelete, onClose }: ContactsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<ContactForm>(EMPTY_FORM)
  const [errors, setErrors] = useState<ContactErrors>({})
  // The card asking "Delete …?" right now, or null if none is.
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)

  const isBroker = kind === 'broker'
  const title = isBroker ? 'Brokers' : 'Carriers'
  const singular = isBroker ? 'Broker' : 'Carrier'

  // Only this kind, sorted A–Z by name. filter() makes a new array, so
  // sort() reorders that copy and never the contacts list in App.
  const visibleContacts = contacts
    .filter((contact) => contact.kind === kind)
    .sort((a, b) => a.name.localeCompare(b.name))

  // Open as a modal once the <dialog> element exists on the page.
  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    // Name is required; phone and email are optional but must be valid if filled in.
    const newErrors: ContactErrors = {}
    if (form.name.trim() === '') {
      newErrors.name = isBroker ? 'Agency name is required.' : 'Company name is required.'
    }
    newErrors.phone = checkPhone(form.phone)
    newErrors.email = checkEmail(form.email)
    setErrors(newErrors)
    if (newErrors.name || newErrors.phone || newErrors.email) return

    onAdd({
      kind,
      name: form.name.trim(),
      // Only brokers have an agent; only carriers have a website.
      agentName: isBroker && form.agentName.trim() !== '' ? form.agentName.trim() : undefined,
      phone: formatPhone(form.phone), // saved as '(312) 555-0100'
      email: form.email.trim(),
      address: form.address.trim(),
      website: !isBroker && form.website.trim() !== '' ? form.website.trim() : undefined,
    })

    // Back to the list, with an empty form ready for next time.
    setForm(EMPTY_FORM)
    setErrors({})
    setShowForm(false)
  }

  function handleCancelForm() {
    setForm(EMPTY_FORM)
    setErrors({})
    setShowForm(false)
  }

  function handleConfirmDelete(contactId: number) {
    onDelete(contactId)
    setConfirmDeleteId(null)
  }

  return (
    <dialog
      ref={dialogRef}
      className="contacts-dialog"
      aria-labelledby="contacts-dialog-title"
      // Esc: let App close it, so App's state stays in sync.
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <div className="contacts-header">
        <h2 id="contacts-dialog-title" className="contacts-title">
          {title} <span className="contacts-count">({visibleContacts.length})</span>
        </h2>
        <button
          type="button"
          className="contacts-close"
          onClick={onClose}
          aria-label={`Close ${title}`}
        >
          ✕
        </button>
      </div>

      {showForm ? (
        <form className="contacts-form" onSubmit={handleSubmit} noValidate>
          <h3 className="contacts-form-title">Add New {singular}</h3>
          <div className="edit-grid">
            <FormTextField
              id="contact-name"
              label={isBroker ? 'Agency name' : 'Company name'}
              value={form.name}
              onChange={(value) => setForm({ ...form, name: value })}
              error={errors.name}
            />
            {isBroker && (
              <FormTextField
                id="contact-agent"
                label="Agent name"
                optional
                value={form.agentName}
                onChange={(value) => setForm({ ...form, agentName: value })}
              />
            )}
            <FormTextField
              id="contact-phone"
              placeholder="e.g. (312) 555-0100"
              label="Phone"
              type="tel"
              optional
              value={form.phone}
              onChange={(value) => setForm({ ...form, phone: value })}
              error={errors.phone}
            />
            <FormTextField
              id="contact-email"
              placeholder="e.g. name@company.com"
              label="Email"
              type="email"
              optional
              value={form.email}
              onChange={(value) => setForm({ ...form, email: value })}
              error={errors.email}
            />
            <FormTextField
              id="contact-address"
              label="Address"
              optional
              value={form.address}
              onChange={(value) => setForm({ ...form, address: value })}
            />
            {!isBroker && (
              <FormTextField
                id="contact-website"
                label="Website"
                type="url"
                optional
                value={form.website}
                onChange={(value) => setForm({ ...form, website: value })}
              />
            )}
          </div>

          <div className="edit-actions">
            <button type="button" className="edit-cancel-button" onClick={handleCancelForm}>
              Cancel
            </button>
            <button type="submit" className="edit-save-button">
              Save {singular}
            </button>
          </div>
        </form>
      ) : (
        <>
          <button
            type="button"
            className="contacts-add-button"
            onClick={() => setShowForm(true)}
          >
            + Add New {singular}
          </button>

          {visibleContacts.length === 0 ? (
            <p className="contacts-empty">No {title.toLowerCase()} yet.</p>
          ) : (
            <ul className="contacts-list">
              {visibleContacts.map((contact) => (
                <li key={contact.id} className="contacts-card">
                  <div className="contacts-card-header">
                    <p className="contacts-name">{contact.name}</p>
                    {/* Only asks first; nothing is deleted until "Delete" below is pressed. */}
                    {confirmDeleteId !== contact.id && (
                      <button
                        type="button"
                        className="contacts-delete-button"
                        onClick={() => setConfirmDeleteId(contact.id)}
                        aria-label={`Delete ${contact.name}`}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                  {contact.agentName && <p className="contacts-agent">Agent: {contact.agentName}</p>}

                  {/* Every field is optional, so blanks show "Not listed". */}
                  <dl className="contacts-details">
                    <div>
                      <dt>Phone</dt>
                      <dd>
                        {contact.phone ? (
                          <a href={phoneHref(contact.phone)}>{contact.phone}</a>
                        ) : (
                          'Not listed'
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt>Email</dt>
                      <dd>
                        {contact.email ? (
                          <a href={'mailto:' + contact.email}>{contact.email}</a>
                        ) : (
                          'Not listed'
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt>Address</dt>
                      <dd>{contact.address || 'Not listed'}</dd>
                    </div>
                    {!isBroker && (
                      <div>
                        <dt>Website</dt>
                        <dd>
                          {contact.website ? (
                            <a
                              href={websiteHref(contact.website)}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {contact.website}
                            </a>
                          ) : (
                            'Not listed'
                          )}
                        </dd>
                      </div>
                    )}
                  </dl>

                  {confirmDeleteId === contact.id && (
                    // role="alert" makes screen readers read the question out.
                    <div className="contacts-confirm" role="alert">
                      <p className="contacts-confirm-text">
                        Delete {contact.name}? This can&apos;t be undone. Your policies
                        are not affected.
                      </p>
                      <div className="contacts-confirm-actions">
                        <button
                          type="button"
                          className="edit-cancel-button"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="contacts-confirm-delete"
                          onClick={() => handleConfirmDelete(contact.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </dialog>
  )
}

export default ContactsDialog
