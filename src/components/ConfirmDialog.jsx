import { useEffect, useRef } from 'react'
import './ConfirmDialog.css'

const TITLE_ID = 'confirm-dialog-title'
const DESCRIPTION_ID = 'confirm-dialog-description'

// React state (`task`) is the source of truth; the <dialog> element only reflects it.
export default function ConfirmDialog({ task, onConfirm, onCancel }) {
  const dialogRef = useRef(null)
  const cancelButtonRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (task && !dialog.open) {
      dialog.showModal()
      cancelButtonRef.current?.focus()
    } else if (!task && dialog.open) {
      dialog.close()
    }
  }, [task])

  // Escape fires `cancel`; suppress the browser's own close so the state change drives it.
  function handleCancelEvent(event) {
    event.preventDefault()
    if (task) onCancel()
  }

  // Safety net for any close the browser performs on its own.
  function handleCloseEvent() {
    if (task) onCancel()
  }

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget) onCancel()
  }

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      aria-labelledby={TITLE_ID}
      aria-describedby={DESCRIPTION_ID}
      onCancel={handleCancelEvent}
      onClose={handleCloseEvent}
      onClick={handleBackdropClick}
    >
      {task && (
        <div className="confirm-dialog__content">
          <h2 id={TITLE_ID} className="confirm-dialog__title">
            Delete this task?
          </h2>
          <p id={DESCRIPTION_ID} className="confirm-dialog__description">
            “{task.title}” will be permanently removed.
          </p>
          <div className="confirm-dialog__actions">
            <button
              type="button"
              className="confirm-dialog__cancel"
              ref={cancelButtonRef}
              onClick={onCancel}
            >
              Cancel
            </button>
            <button type="button" className="confirm-dialog__confirm" onClick={onConfirm}>
              Delete
            </button>
          </div>
        </div>
      )}
    </dialog>
  )
}
