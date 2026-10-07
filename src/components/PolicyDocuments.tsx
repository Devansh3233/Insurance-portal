import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import './PolicyDocuments.css'

export type DocumentCategory =
  | 'Policy Declaration'
  | 'Insurance Card'
  | 'Renewal Notice'
  | 'Proof of Insurance'
  | 'Other'

// One uploaded file. Only these details are kept in state: the file itself
// stays in the browser's memory, reachable through `url`.
export type PolicyDocument = {
  id: number
  policyId: number // which policy this document belongs to
  fileName: string
  fileType: string // MIME type, e.g. 'application/pdf'
  fileSize: number // in bytes
  uploadedAt: string // ISO date-time text
  category: DocumentCategory
  // Temporary link made by URL.createObjectURL. It only works in this browser
  // tab and is lost on refresh; real file storage needs a backend (later).
  url: string
}

type PolicyDocumentsProps = {
  documents: PolicyDocument[]
  onUpload: (file: File, category: DocumentCategory) => void
  onDelete: (documentId: number) => void
}

const CATEGORIES: DocumentCategory[] = [
  'Policy Declaration',
  'Insurance Card',
  'Renewal Notice',
  'Proof of Insurance',
  'Other',
]

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB in bytes

// The only file types we accept. PDFs and images can be shown safely in a
// new tab; DOCX files can't be shown by the browser, so they download instead.
// HTML or SVG files are NOT allowed: opened from a temporary link they could
// run scripts with this app's permissions.
const ALLOWED_TYPES = [
  { extension: 'pdf', mimeType: 'application/pdf', label: 'PDF', canOpen: true },
  { extension: 'png', mimeType: 'image/png', label: 'PNG', canOpen: true },
  { extension: 'jpg', mimeType: 'image/jpeg', label: 'JPG', canOpen: true },
  { extension: 'jpeg', mimeType: 'image/jpeg', label: 'JPG', canOpen: true },
  {
    extension: 'docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    label: 'DOCX',
    canOpen: false,
  },
]

// 'Card.PDF' -> 'pdf'. Returns '' if there's no dot.
function getExtension(fileName: string): string {
  const dotIndex = fileName.lastIndexOf('.')
  if (dotIndex === -1) return ''
  return fileName.slice(dotIndex + 1).toLowerCase()
}

function findAllowedType(fileName: string) {
  return ALLOWED_TYPES.find((type) => type.extension === getExtension(fileName))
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

// Only open in a new tab when both the name AND the browser's file type say
// it's a PDF or image. Anything else is offered as a download.
function canOpenInBrowser(doc: PolicyDocument): boolean {
  const allowed = findAllowedType(doc.fileName)
  return allowed !== undefined && allowed.canOpen && allowed.mimeType === doc.fileType
}

function PolicyDocuments({ documents, onUpload, onDelete }: PolicyDocumentsProps) {
  const [category, setCategory] = useState<DocumentCategory>('Policy Declaration')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [error, setError] = useState('')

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

  function handleUpload() {
    if (selectedFile === null) {
      setError('Choose a file to upload.')
      return
    }
    onUpload(selectedFile, category)
    clearFileInput()
    setCategory('Policy Declaration')
  }

  function handleDelete(doc: PolicyDocument) {
    // window.confirm shows the browser's OK / Cancel box and returns true for OK.
    const confirmed = window.confirm(`Delete "${doc.fileName}"? This can't be undone.`)
    if (confirmed) onDelete(doc.id)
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
            onChange={(event) => setCategory(event.target.value as DocumentCategory)}
          >
            {CATEGORIES.map((item) => (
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
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'doc-error' : undefined}
            onChange={handleFileChange}
          />
        </div>

        <button type="button" className="doc-upload-button" onClick={handleUpload}>
          Upload
        </button>
      </div>

      {error && (
        <p id="doc-error" className="doc-error" role="alert">
          {error}
        </p>
      )}

      {documents.length === 0 ? (
        <p className="details-empty">No documents uploaded for this policy yet.</p>
      ) : (
        <ul className="doc-list">
          {documents.map((doc) => {
            const typeLabel = findAllowedType(doc.fileName)?.label ?? 'File'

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
                    <a
                      className="doc-action"
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Open
                    </a>
                  )}
                  {/* The download attribute saves the file under its original name. */}
                  <a className="doc-action" href={doc.url} download={doc.fileName}>
                    Download
                  </a>
                  <button
                    type="button"
                    className="doc-action doc-delete"
                    onClick={() => handleDelete(doc)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <p className="doc-session-note">
        Documents are kept only while this browser tab is open. They are not saved yet and will be
        lost if you refresh the page.
      </p>
    </section>
  )
}

export default PolicyDocuments
