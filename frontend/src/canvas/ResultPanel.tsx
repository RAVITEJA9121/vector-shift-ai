type Props = {
  open: boolean
  message: string
  variant: 'success' | 'error' | 'info'
  onClose: () => void
}

export function ResultPanel({ open, message, variant, onClose }: Props) {
  if (!open) return null
  return (
    <aside
      className={`result-panel result-panel--${variant}`}
      role="status"
      aria-live="polite"
    >
      <div className="result-panel__body">
        <strong className="result-panel__title">
          {variant === 'success'
            ? 'Success'
            : variant === 'error'
              ? 'Issue'
              : 'Status'}
        </strong>
        <p className="result-panel__message">{message}</p>
      </div>
      <button
        type="button"
        className="result-panel__close"
        onClick={onClose}
        aria-label="Close result"
      >
        Close
      </button>
    </aside>
  )
}
