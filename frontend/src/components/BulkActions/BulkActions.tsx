import { useBulkDelete } from '../../hooks/useBulkDelete'
import type { Todo } from '../../types/todo'
import { ErrorMessage } from '../common/ErrorMessage'
import './BulkActions.css'

interface BulkActionsProps {
  todos: Todo[]
}

export function BulkActions({ todos }: BulkActionsProps) {
  const { mutate, isPending, isError } = useBulkDelete()
  const completedCount = todos.filter((t) => t.completed).length

  if (completedCount === 0) return null

  return (
    <div className="bulk-actions">
      <button
        type="button"
        onClick={() => mutate()}
        disabled={isPending}
        aria-label={`Clear ${completedCount} completed todo${completedCount !== 1 ? 's' : ''}`}
        className="bulk-clear-btn"
      >
        Clear completed ({completedCount})
      </button>
      {isError && (
        <ErrorMessage message="Failed to clear completed todos. Please try again." />
      )}
    </div>
  )
}
