import { AlertTriangle } from 'lucide-react';
import Modal from './Modal.jsx';
import LoadingSpinner from './LoadingSpinner.jsx';

export default function ConfirmDialog({
  open,
  title = 'Delete this item?',
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  onConfirm,
  onClose,
  loading = false,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      closeDisabled={loading}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading && <LoadingSpinner size="sm" label="Working" />}
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="confirm-content">
        <span className="confirm-icon" aria-hidden="true">
          <AlertTriangle size={22} />
        </span>
        <div>{typeof message === 'string' ? <p>{message}</p> : message}</div>
      </div>
    </Modal>
  );
}
