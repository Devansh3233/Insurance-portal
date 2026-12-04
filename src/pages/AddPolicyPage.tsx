import { useEffect, useRef, useState } from 'react'
import type { DecPageUpload, Policy } from '../types'
import { createBlankPolicy } from '../types'
import Sidebar from '../components/Sidebar'
import type { NavItem } from '../components/Sidebar'
import PolicyEditForm from '../components/PolicyEditForm'
import DecPageUploadBox from '../components/DecPageUploadBox'
import type { AutofillStatus } from '../components/DecPageUploadBox'
import { removeStoredFiles, uploadDecPage } from '../lib/documentsApi'
import { buildAutofill, readDecPage } from '../lib/decPageAutofill'
import type { Autofill } from '../lib/decPageAutofill'
// Reuse the Dashboard's layout and header styles so all pages match.
import './DashboardPage.css'

type AddPolicyPageProps = {
  // Saves to Supabase; throws an Error if saving failed (the form shows it).
  // decPage: the uploaded dec page, to attach to the new policy.
  onCreatePolicy: (newPolicy: Policy, decPage?: DecPageUpload) => Promise<void>
  onCancel: () => void
  onNavigate: (item: NavItem) => void
  onLogOutClick: () => void
}

// The Add Policy page is the same form as Edit Policy, started from an empty
// policy, or from what was read from an uploaded dec page (auto-fill).
function AddPolicyPage({ onCreatePolicy, onCancel, onNavigate, onLogOutClick }: AddPolicyPageProps) {
  // Created once when the page opens. Leaving the page (Cancel or the sidebar)
  // throws it away, so nothing is added to the policy list.
  const [blankPolicy] = useState<Policy>(createBlankPolicy)

  const [status, setStatus] = useState<AutofillStatus>('idle')
  const [errorMessage, setErrorMessage] = useState('')
  // The uploaded dec page (null = none).
  const [upload, setUpload] = useState<DecPageUpload | null>(null)
  // What auto-fill put in the form (null = nothing auto-filled).
  const [autofill, setAutofill] = useState<Autofill | null>(null)
  // The form only reads its starting values when it first appears, so
  // changing this "key" makes React build a fresh form with the new values.
  const [formKey, setFormKey] = useState(0)

  // Not shown on screen, so kept in a ref (changing it doesn't redraw):
  //  - path: the uploaded file that ISN'T saved with a policy yet. If the user
  //    leaves the page without saving, it's deleted so no unused file is left.
  //  - left: true once the page is closed.
  //  - readingId: counts readings, so an old, slow answer is ignored if the
  //    user has uploaded another file since.
  const pending = useRef({ path: null as string | null, left: false, readingId: 0 })

  useEffect(() => {
    const box = pending.current
    box.left = false
    // This runs when the page closes (Cancel, the sidebar, logging out...).
    return () => {
      box.left = true
      if (box.path) removeStoredFiles([box.path])
      box.path = null
    }
  }, [])

  async function readUploadedFile(uploaded: DecPageUpload) {
    const readingId = ++pending.current.readingId
    setStatus('reading')
    setErrorMessage('')
    try {
      const reading = await readDecPage(uploaded.storagePath)
      if (readingId !== pending.current.readingId) return // a newer file was chosen
      setAutofill(buildAutofill(reading.policy))
      setUpload({ ...uploaded, summary: reading.summary, extractionDone: true })
      setFormKey((key) => key + 1)
      setStatus('filled')
    } catch (error) {
      if (readingId !== pending.current.readingId) return
      setErrorMessage(error instanceof Error ? error.message : 'Something went wrong.')
      setStatus('failed')
    }
  }

  async function handleFileChosen(file: File) {
    // Replacing an earlier file: delete it, it won't be used.
    if (upload) removeStoredFiles([upload.storagePath])
    pending.current.path = null
    pending.current.readingId++ // ignore any reading still running
    setUpload(null)
    setErrorMessage('')
    setStatus('uploading')

    let uploaded: DecPageUpload
    try {
      uploaded = await uploadDecPage(file)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Something went wrong.')
      setStatus('failed')
      return
    }

    if (pending.current.left) {
      // The user left the page while it was uploading: don't keep the file.
      removeStoredFiles([uploaded.storagePath])
      return
    }
    pending.current.path = uploaded.storagePath
    setUpload(uploaded)
    await readUploadedFile(uploaded)
  }

  function handleRemove() {
    if (upload) removeStoredFiles([upload.storagePath])
    pending.current.path = null
    pending.current.readingId++
    setUpload(null)
    // The form keeps what was filled in (it still came from the dec page).
    setErrorMessage('')
    setStatus('idle')
  }

  async function handleSave(newPolicy: Policy) {
    if (status === 'uploading' || status === 'reading') {
      // Shown by the form next to the Create Policy button.
      throw new Error('Please wait until your dec page has been read, then click Create Policy.')
    }
    // From here the file belongs to the new policy, so leaving the page
    // must not delete it. If saving fails, it's pending again.
    const savedPath = pending.current.path
    pending.current.path = null
    try {
      await onCreatePolicy(newPolicy, upload ?? undefined)
    } catch (error) {
      pending.current.path = savedPath
      throw error
    }
  }

  return (
    <div className="dashboard-layout">
      <Sidebar activeItem="add-policy" onNavigate={onNavigate} onLogOutClick={onLogOutClick} />

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <h1 className="dashboard-title">Add Policy</h1>
            <p className="dashboard-subtitle">
              Enter the details of a policy you want to keep track of.
            </p>
          </div>
        </header>

        <div className="edit-form">
          <DecPageUploadBox
            status={status}
            fileName={upload?.fileName ?? ''}
            errorMessage={errorMessage}
            onFileChosen={handleFileChosen}
            onRetry={() => {
              if (upload) readUploadedFile(upload)
            }}
            onRemove={handleRemove}
          />

          {autofill && (
            <div className="autofill-banner" role="status">
              <strong>Auto-filled from your dec page. Please review before saving.</strong> The
              highlighted fields came from your file. Anything it didn&apos;t list is left blank.
              {upload && upload.summary !== '' && (
                <details className="autofill-summary">
                  <summary>What we read: coverage summary</summary>
                  <p>{upload.summary}</p>
                </details>
              )}
            </div>
          )}

          <PolicyEditForm
            key={formKey}
            policy={autofill ? autofill.policy : blankPolicy}
            initialPaymentText={autofill?.paymentText}
            autoFilled={autofill?.filledIds}
            mode="create"
            onSave={handleSave}
            onCancel={onCancel}
          />
        </div>
      </main>
    </div>
  )
}

export default AddPolicyPage
