import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { DOCUMENT_CATEGORIES, MAX_FILE_SIZE, findAllowedType } from '../types'
import type { DocumentCategory, PolicyDocument } from '../types'
import { getDocumentLink } from '../lib/documentsApi'
import './PolicyDocuments.css'

type PolicyDocumentsProps = {
  documents: PolicyDocument[] // only this policy's documents
  loading: boolean // true while the documents are still coming from Supabase
  loadError: string // message if loading failed ('' = no error)
  onRetryLoad: () => void
  // Both save to Supabase. They finish when it's done, or THROW an Error
  // (with a message for the screen) if it failed.
  onUpload: (file: File, category: DocumentCategory) => Promise<void>
  onDelete: (doc: PolicyDocument) => Promise<void>
}

// The message inside a thrown error, or a general one if there isn't one.
function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
}

// Returns an error message, or null if the file is OK to upload.
function checkFile(file: File): string | null {
  if (!findAllowedType(file.name)) {
    return 'Only PDF, PNG, JPG and DOCX files can be uploaded.'
  }
  if (file.size === 0) {
    return 'This file is empty.'
  }
  if (file.size > MAX_FILE_SIZE) {
    return `This file is too large (${formatFileSize(file.size)}). Files must be 10 MB or smaller.`
  }
  return null
}

// 2048 -> '2 KB', 3500000 -> '3.3 MB'
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatUploadDate(isoText: string): string {
  return new Date(isoText).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

// Only open in a new tab when both the name AND the saved file type say it's
// a PDF or image. Anything else is offered as a download only.
function canOpenInBrowser(doc: PolicyDocument): boolean {
  const allowed = findAllowedType(doc.fileName)
  return allowed !== undefined && allowed.canOpen && allowed.mimeType === doc.fileType
}

function PolicyDocuments({
  documents,
  loading,
  loadError,
  onRetryLoad,
  onUpload,
  onDelete,
}: PolicyDocumentsProps) {
  const [category, setCategory] = useState<DocumentCategory>('Policy Declaration')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  // One message for anything that went wrong in this section ('' = none).
  const [error, setError] = useState('')
  // true while a file is being uploaded.
  const [uploading, setUploading] = useState(false)
  // The document being deleted right now, or null.
  const [deletingId, setDeletingId] = useState<number | null>(null)

  // A ref lets us reach the real <input> element to clear it after an upload
  // (a file input's value can't be set from state like a text input's).
  const fileInputRef = useRef<HTMLInputElement>(null)

  function clearFileInput() {
    setSelectedFile(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null
    setError('')
    if (file === null) {
      setSelectedFile(null)
      return
    }

    const problem = checkFile(file)
    if (problem) {
      setError(problem)
      clearFileInput()
      return
    }
    setSelectedFile(file)
  }

  async function handleUpload() {
    if (uploading) return
    if (selectedFile === null) {
      setError('Choose a file to upload.')
      return
    }

    setError('')
    setUploading(true)
    try {
      await onUpload(selectedFile, category)
      // Uploaded: clear the form for the next file.
      clearFileInput()
      setCategory('Policy Declaration')
    } catch (uploadError) {
      // Not uploaded: keep the chosen file so the user can simply try again.
      setError(errorMessage(uploadError))
    } finally {
      setUploading(false)
    }
  }

  async function handleDelete(doc: PolicyDocument) {
    // window.confirm shows the browser's OK / Cancel box and returns true for OK.
    const confirmed = window.confirm(`Delete "${doc.fileName}"? This can't be undone.`)
    if (!confirmed) return

    setError('')
    setDeletingId(doc.id)
    try {
      await onDelete(doc)
    } catch (deleteError) {
      setError(errorMessage(deleteError))
    } finally {
      setDeletingId(null)
    }
  }

  // Open (in a new tab) or Download. Files are private, so we first ask
  // Supabase for a link that works for 60 seconds, then go to it.
  async function handleOpen(doc: PolicyDocument, asDownload: boolean) {
    setError('')

    // Browsers block new tabs that aren't opened right when the user clicks.
    // Asking Supabase takes a moment, so we open an empty tab NOW and send it
    // to the file once the link arrives.
    let newTab: Window | null = null
    if (!asDownload) {
      newTab = window.open('', '_blank')
      if (newTab === null) {
        setError('Your browser blocked the new tab. Allow pop-ups for this site, or use Download.')
        return
      }
      newTab.opener = null // the new tab can't control this page
    }

    try {
      const link = await getDocumentLink(doc, asDownload)
      if (newTab) {
        newTab.location.href = link
      } else {
        // A download link makes the browser save the file; this page stays open.
        window.location.assign(link)
      }
    } catch (openError) {
      newTab?.close()
      setError(errorMessage(openError))
    }
  }

  return (
    <section className="details-section details-documents">
      <h2 className="details-section-title">Documents</h2>

      <div className="doc-upload">
        <div className="doc-upload-field">
          <label htmlFor="doc-category">Category</label>
          <select
            id="doc-category"
            value={category}
            disabled={uploading}
            onChange={(event) => setCategory(event.target.value as DocumentCategory)}
          >
            {DOCUMENT_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="doc-upload-field doc-upload-file">
          <label htmlFor="doc-file">File (PDF, PNG, JPG or DOCX, up to 10 MB)</label>
          <input
            id="doc-file"
            ref={fileInputRef}
            type="file"
            // accept only filters the file picker; checkFile() is the real check.
            accept=".pdf,.png,.jpg,.jpeg,.docx"
            disabled={uploading}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'doc-error' : undefined}
            onChange={handleFileChange}
          />
        </div>

        <button
          type="button"
          className="doc-upload-button"
          onClick={handleUpload}
          disabled={uploading || loading || loadError !== ''}
        >
          {uploading ? 'Uploading…' : 'Upload'}
        </button>
      </div>

      {error && (
        <p id="doc-error" className="doc-error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="details-empty" role="status">
          Loading documents…
        </p>
      ) : loadError ? (
        // Say so, instead of an empty list that would look like "no documents".
        <div>
          <p className="doc-error" role="alert">
            {loadError}
          </p>
          <button type="button" className="doc-action" onClick={onRetryLoad}>
            Try again
          </button>
        </div>
      ) : documents.length === 0 ? (
        <p className="details-empty">No documents uploaded for this policy yet.</p>
      ) : (
        <ul className="doc-list">
          {documents.map((doc) => {
            const typeLabel = findAllowedType(doc.fileName)?.label ?? 'File'
            const isDeleting = deletingId === doc.id

            return (
              <li key={doc.id} className="doc-item">
                <div className="doc-info">
                  <p className="doc-name">{doc.fileName}</p>
                  <p className="doc-meta">
                    <span className="doc-category">{doc.category}</span>
                    {typeLabel} · {formatFileSize(doc.fileSize)} · Uploaded{' '}
                    {formatUploadDate(doc.uploadedAt)}
                  </p>
                </div>

                <div className="doc-actions">
                  {canOpenInBrowser(doc) && (
                    <button
                      type="button"
                      className="doc-action"
                      onClick={() => handleOpen(doc, false)}
                      disabled={isDeleting}
                    >
                      Open
                    </button>
                  )}
                  <button
                    type="button"
                    className="doc-action"
                    onClick={() => handleOpen(doc, true)}
                    disabled={isDeleting}
                  >
                    Download
                  </button>
                  <button
                    type="button"
                    className="doc-action doc-delete"
                    onClick={() => handleDelete(doc)}
                    disabled={deletingId !== null}
                  >
                    {isDeleting ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export default PolicyDocuments
