import './LoadingSpinner.css'

export function LoadingSpinner() {
  return (
    <div role="status" aria-label="Loading" className="loading-spinner">
      <span className="spinner-ring" aria-hidden="true" />
    </div>
  )
}
