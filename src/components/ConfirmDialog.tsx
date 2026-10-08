import { useEffect, useRef } from 'react'
import './ConfirmDialog.css'

type ConfirmDialogProps = {
  open: boolean
  title: string
  message: string
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}

// A "Are you sure?" box for destructive actions, built on the browser's own
// <dialog> element. When opened with showModal(), the browser dims the page
// behind it, keeps keyboard focus inside it, and closes it with the Esc key.
function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const cancelButtonRef = useRef<HTMLButtonElement>(null)

  // useEffect runs after React has drawn the page, which is when the real
  // <dialog> element exists and can be opened or closed.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
      // Focus Cancel first, so pressing Enter can't delete by accident.
      cancelButtonRef.current?.focus()
    }
    if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-message"
      // Esc fires "cancel". We stop the browser closing it by itself and let
      // the parent close it instead, so the parent's state stays in sync.
      onCancel={(event) => {
        event.preventDefault()
        onCancel()
      }}
    >
      <h2 id="confirm-dialog-title" className="confirm-dialog-title">
        {title}
      </h2>
      <p id="confirm-dialog-message" className="confirm-dialog-message">
        {message}
      </p>

      <div className="confirm-dialog-actions">
        <button
          ref={cancelButtonRef}
          type="button"
          className="confirm-dialog-cancel"
          onClick={onCancel}
        >
          Cancel
        </button>
        <button type="button" className="confirm-dialog-confirm" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}

export default ConfirmDialog
