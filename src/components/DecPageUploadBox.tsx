import { useEffect, useState } from 'react'
import type { ChangeEvent } from 'react'
import './DecPageUploadBox.css'

// Where auto-fill is up to. AddPolicyPage keeps this; the box only shows it.
export type AutofillStatus = 'idle' | 'uploading' | 'reading' | 'filled' | 'failed'

type DecPageUploadBoxProps = {
  status: AutofillStatus
  fileName: string // '' = no file uploaded
  errorMessage: string // shown when status is 'failed'
  onFileChosen: (file: File) => void
  onRetry: () => void // read the same uploaded file again
  onRemove: () => void // delete the uploaded file
}

// The "Upload dec page to auto-fill" box at the top of the Add Policy page.
function DecPageUploadBox({
  status,
  fileName,
  errorMessage,
  onFileChosen,
  onRetry,
  onRemove,
}: DecPageUploadBoxProps) {
  const busy = status === 'uploading' || status === 'reading'

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Clear the input so choosing the same file again still counts as a change.
    event.target.value = ''
    if (file) onFileChosen(file)
  }

  return (
    <section className="edit-section autofill-box">
      <h2 className="edit-section-title">Upload dec page to auto-fill</h2>
      <p className="edit-intro">
        Have your policy&apos;s declarations page? Upload it (PDF, PNG or JPG, up to 10 MB) and
        we&apos;ll fill in the form below for you. This replaces anything already typed in the form.
      </p>

      {!busy && (
        <div className="autofill-row">
          <label htmlFor="autofill-file" className="autofill-label">
            {fileName === '' ? 'Choose a file' : 'Choose a different file'}
          </label>
          <input
            id="autofill-file"
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
            onChange={handleChange}
          />
        </div>
      )}

      {/* role="status": screen readers announce these messages when they appear. */}
      {status === 'uploading' && (
        <p className="autofill-progress" role="status">
          <span className="autofill-spinner" aria-hidden="true" />
          Uploading your dec page…
        </p>
      )}
      {status === 'reading' && <ReadingMessage />}

      {status === 'failed' && (
        <div className="autofill-failed">
          <p className="save-error" role="alert">
            {errorMessage} You can still fill in the form yourself.
          </p>
          {fileName !== '' && (
            <div className="autofill-actions">
              <button type="button" className="autofill-button" onClick={onRetry}>
                Try again
              </button>
              <button type="button" className="autofill-button-secondary" onClick={onRemove}>
                Remove file
              </button>
            </div>
          )}
        </div>
      )}

      {status === 'filled' && fileName !== '' && (
        <div className="autofill-file">
          <span>
            Uploaded: <strong>{fileName}</strong>. It will be saved with this policy as its
            Policy Declaration.
          </span>
          <button type="button" className="autofill-button-secondary" onClick={onRemove}>
            Remove file
          </button>
        </div>
      )}
    </section>
  )
}

// "Reading…" message. After STILL_READING_AFTER_MS it changes, so the user
// knows the page hasn't frozen. It only exists while reading, so it starts
// fresh each time.
const STILL_READING_AFTER_MS = 15_000

function ReadingMessage() {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), STILL_READING_AFTER_MS)
    return () => clearTimeout(timer)
  }, [])
  return (
    // role="status": screen readers announce the message when it changes.
    <p className="autofill-progress" role="status">
      <span className="autofill-spinner" aria-hidden="true" />
      {slow
        ? 'Still reading… this can take up to a minute.'
        : 'Reading your dec page…'}
    </p>
  )
}

export default DecPageUploadBox
