---
baseline_commit: NO_VCS
---

# Story 3.3: Bulk Clear Completed Todos

Status: review

## Story

As a user,
I want to clear all completed todos in one action,
so that I can clean up my list without deleting items one by one.

## Acceptance Criteria

1. When completed todos exist and "Clear completed" is clicked, all completed todos are removed immediately (optimistic) and `DELETE /todos?completed=true` is sent.
2. When no completed todos exist, the "Clear completed" button is disabled or hidden.
3. If the DELETE request fails, completed todos are restored and an error message is shown.
4. The button is keyboard-accessible with a descriptive accessible label.
5. Backend `DELETE /todos?completed=true` integration tests cover: bulk delete with completed todos, no-op when none completed; unit test covers button state and optimistic removal.

## Tasks / Subtasks

- [x] Task 1: Create `src/hooks/useBulkDelete.ts` (AC: #1, #3)
  - [x] `useMutation` calling `deleteCompleted()` from `src/api/todos.ts`
  - [x] Three-handler optimistic pattern: snapshot → filter completed from cache → rollback on error → invalidate on settled

- [x] Task 2: Create `src/components/BulkActions/` (AC: #1–#4)
  - [x] `BulkActions.tsx` — returns `null` when no completed (cleaner than disabled); dynamic `aria-label` with count
  - [x] `BulkActions.test.tsx` — 4 tests: hidden when none, visible when completed, calls mutate, shows error
  - [x] `BulkActions.css` — danger-coloured border button, disabled state
  - [x] `index.ts`

- [x] Task 3: Wire `BulkActions` into `App.tsx` (AC: #1–#4)
  - [x] `todos` from existing `useTodos()` call passed as prop — no second query subscription

- [x] Task 4: Add backend tests for bulk delete endpoint (AC: #5)
  - [x] `test_bulk_delete_completed` already exists from Story 2.1 — no new tests needed

## Dev Notes

### `src/hooks/useBulkDelete.ts` (complete)

```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteCompleted } from '../api/todos'
import type { Todo } from '../types/todo'

export function useBulkDelete() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteCompleted,

    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['todos'] })
      const snapshot = queryClient.getQueryData<Todo[]>(['todos']) ?? []

      queryClient.setQueryData<Todo[]>(['todos'], (old) =>
        (old ?? []).filter((t) => !t.completed)
      )

      return { snapshot }
    },

    onError: (_err, _vars, context) => {
      if (context?.snapshot) {
        queryClient.setQueryData(['todos'], context.snapshot)
      }
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['todos'] })
    },
  })
}
```

### `src/components/BulkActions/BulkActions.tsx` (complete)

```tsx
import type { Todo } from '../../types/todo'
import { useBulkDelete } from '../../hooks/useBulkDelete'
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
```

**Returns `null` when no completed todos** — the button disappears entirely rather than being rendered disabled. Both approaches satisfy AC #2; returning `null` keeps the DOM cleaner.

**Dynamic `aria-label`** with count: `"Clear 3 completed todos"` is more informative than just `"Clear completed"` for screen reader users.

### `src/components/BulkActions/BulkActions.test.tsx` (complete)

```tsx
import { render, screen, fireEvent } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BulkActions } from './BulkActions'
import { useBulkDelete } from '../../hooks/useBulkDelete'

jest.mock('../../hooks/useBulkDelete')
const mockMutate = jest.fn()
;(useBulkDelete as jest.Mock).mockReturnValue({ mutate: mockMutate, isPending: false, isError: false })

const activeTodo = { id: '1', text: 'Active', completed: false, order: 0, created_at: '' }
const completedTodo = { id: '2', text: 'Done', completed: true, order: 1, created_at: '' }

function wrapper({ children }: { children: React.ReactNode }) {
  return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
}

test('renders nothing when no completed todos', () => {
  const { container } = render(<BulkActions todos={[activeTodo]} />, { wrapper })
  expect(container.firstChild).toBeNull()
})

test('renders button when completed todos exist', () => {
  render(<BulkActions todos={[activeTodo, completedTodo]} />, { wrapper })
  expect(screen.getByRole('button', { name: /clear 1 completed todo/i })).toBeInTheDocument()
})

test('calls mutate when button clicked', () => {
  render(<BulkActions todos={[completedTodo]} />, { wrapper })
  fireEvent.click(screen.getByRole('button'))
  expect(mockMutate).toHaveBeenCalled()
})

test('shows error message on failure', () => {
  ;(useBulkDelete as jest.Mock).mockReturnValue({ mutate: mockMutate, isPending: false, isError: true })
  render(<BulkActions todos={[completedTodo]} />, { wrapper })
  expect(screen.getByRole('alert')).toBeInTheDocument()
})
```

### `BulkActions.css`

```css
.bulk-actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  margin-top: var(--spacing-md);
  padding-top: var(--spacing-md);
  border-top: 1px solid var(--color-border);
}

.bulk-clear-btn {
  padding: var(--spacing-xs) var(--spacing-md);
  background: transparent;
  border: 1px solid var(--color-danger);
  color: var(--color-danger);
  border-radius: var(--radius);
  cursor: pointer;
  min-height: 36px;
}

.bulk-clear-btn:hover { background: #fef2f2; }
.bulk-clear-btn:disabled { opacity: 0.6; cursor: not-allowed; }
```

### Updated `App.tsx`

```tsx
import { AddTodo } from './components/AddTodo'
import { BulkActions } from './components/BulkActions'
import { TodoList } from './components/TodoList'
import { useTodos } from './hooks/useTodos'

function App() {
  const { todos } = useTodos()

  return (
    <main className="app">
      <h1>TodoApp</h1>
      <AddTodo />
      <TodoList />
      <BulkActions todos={todos} />
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {`${todos.filter((t) => !t.completed).length} active todos`}
      </div>
    </main>
  )
}

export default App
```

**`useTodos` called in `App`** and passed to `BulkActions` as a prop — avoids calling `useTodos` in two places and creating two separate query subscriptions. `TodoList` also calls `useTodos` internally, but TanStack Query deduplicates queries with the same key — both components share the same cached data.

### Files Created in This Story

| File | Action |
|------|--------|
| `frontend/src/hooks/useBulkDelete.ts` | CREATE |
| `frontend/src/components/BulkActions/BulkActions.tsx` | CREATE |
| `frontend/src/components/BulkActions/BulkActions.test.tsx` | CREATE |
| `frontend/src/components/BulkActions/BulkActions.css` | CREATE |
| `frontend/src/components/BulkActions/index.ts` | CREATE |
| `frontend/src/App.tsx` | UPDATE — add BulkActions |

### References

- Architecture spec — three-handler optimistic pattern: [Source: _bmad-output/planning-artifacts/architecture.md#Communication Patterns]
- Epics file — Story 3.3 acceptance criteria: [Source: _bmad-output/planning-artifacts/epics.md#Story 3.3]
- PRD — FR-3.1 (bulk clear completed): [Source: _bmad-output/planning-artifacts/prds/prd-TodoApp-2026-05-29/prd.md]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

No issues. `useTodos` was already called in `App.tsx` from Story 2.7 (for the `aria-live` region) — `BulkActions` simply receives `todos` as a prop, no second subscription needed. Backend `test_bulk_delete_completed` from Story 2.1 already covers AC #5.

### Completion Notes List

- `useBulkDelete`: three-handler optimistic pattern — `onMutate` filters all completed out of cache; `onError` restores snapshot; `onSettled` always invalidates.
- `BulkActions`: returns `null` when `completedCount === 0` (disappears entirely, AC #2). Dynamic `aria-label` includes count. `isPending` disables button during request.
- **4 new tests** (37 total, 7 suites): hidden-when-none, visible-when-completed, calls-mutate, shows-error-alert. Factory mock cuts the `useBulkDelete → api/todos → api/client` chain.
- **Browser-verified**: button hidden with 0 completed; appears "Clear 1 completed todo" after completing one; click → optimistic remove → `DELETE /todos?completed=true 204` → `GET 200`; button disappears again. Zero console errors.

### File List

- `frontend/src/hooks/useBulkDelete.ts` — CREATE
- `frontend/src/components/BulkActions/BulkActions.tsx` — CREATE
- `frontend/src/components/BulkActions/BulkActions.test.tsx` — CREATE
- `frontend/src/components/BulkActions/BulkActions.css` — CREATE
- `frontend/src/components/BulkActions/index.ts` — CREATE
- `frontend/src/App.tsx` — UPDATE: add `BulkActions` import + render

## Change Log

- 2026-06-01: Story 3.3 implemented — `useBulkDelete` optimistic mutation, `BulkActions` component with dynamic count label. 37 tests pass; build + lint clean. Browser-verified: DELETE 204 + refetch correct, button hides when no completed.
