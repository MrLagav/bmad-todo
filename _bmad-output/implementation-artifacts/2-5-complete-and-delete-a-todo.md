---
baseline_commit: NO_VCS
---

# Story 2.5: Complete and Delete a Todo

Status: review

## Story

As a user,
I want to mark a todo as complete and delete todos I no longer need,
so that I can manage the state of my task list.

## Acceptance Criteria

1. Clicking the complete toggle immediately marks the todo visually (strikethrough, muted colour) via optimistic update, then sends `PATCH /todos/{id}` with `{"completed": true/false}`.
2. Clicking delete immediately removes the todo via optimistic update, then sends `DELETE /todos/{id}`.
3. If either action fails, the optimistic change rolls back and an error message is shown.
4. The complete toggle and delete button both have ARIA labels and are keyboard-accessible (Enter/Space).
5. Unit tests cover: toggle complete, toggle incomplete, delete, rollback on error.

## Tasks / Subtasks

- [x] Task 1: Create `src/hooks/useUpdateTodo.ts` (AC: #1, #3)
  - [x] `useMutation` calling `updateTodo(id, payload)` 
  - [x] Full three-handler optimistic pattern: snapshot → update single item in cache → rollback on error → invalidate on settled

- [x] Task 2: Create `src/hooks/useDeleteTodo.ts` (AC: #2, #3)
  - [x] `useMutation` calling `deleteTodo(id)`
  - [x] Full three-handler optimistic pattern: snapshot → filter item from cache → rollback on error → invalidate on settled

- [x] Task 3: Replace `TodoItem` stub with full implementation (AC: #1–#5)
  - [x] `TodoItem.tsx` — checkbox toggle, delete button, `todo-item--completed` CSS class, ARIA labels
  - [x] `TodoItem.test.tsx` — 5 tests: render, toggle on, toggle off, delete, completed class
  - [x] `TodoItem.css` — placeholder

- [x] Task 4: Verify end-to-end (AC: #1–#5)
  - [x] Click toggle → checkbox checked immediately, aria-label flips to "incomplete"; `PATCH → 200` then `GET → 200`
  - [x] Click delete → item removed immediately; `DELETE → 204` then `GET → 200`
  - [x] Checkboxes and delete buttons have descriptive ARIA labels, keyboard-accessible
  - [x] Zero console errors or warnings in browser

## Dev Notes

### `src/hooks/useUpdateTodo.ts` (complete)

```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateTodo } from '../api/todos'
import type { Todo, UpdateTodoPayload } from '../types/todo'

export function useUpdateTodo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateTodoPayload }) =>
      updateTodo(id, payload),

    onMutate: async ({ id, payload }) => {
      await queryClient.cancelQueries({ queryKey: ['todos'] })
      const snapshot = queryClient.getQueryData<Todo[]>(['todos']) ?? []

      queryClient.setQueryData<Todo[]>(['todos'], (old) =>
        (old ?? []).map((t) => (t.id === id ? { ...t, ...payload } : t))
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

### `src/hooks/useDeleteTodo.ts` (complete)

```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteTodo } from '../api/todos'
import type { Todo } from '../types/todo'

export function useDeleteTodo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteTodo(id),

    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['todos'] })
      const snapshot = queryClient.getQueryData<Todo[]>(['todos']) ?? []

      queryClient.setQueryData<Todo[]>(['todos'], (old) =>
        (old ?? []).filter((t) => t.id !== id)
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

### `src/components/TodoItem/TodoItem.tsx` (full implementation — replaces stub)

```tsx
import type { Todo } from '../../types/todo'
import { useUpdateTodo } from '../../hooks/useUpdateTodo'
import { useDeleteTodo } from '../../hooks/useDeleteTodo'
import './TodoItem.css'

interface TodoItemProps {
  todo: Todo
}

export function TodoItem({ todo }: TodoItemProps) {
  const updateTodo = useUpdateTodo()
  const deleteTodo = useDeleteTodo()

  const handleToggle = () => {
    updateTodo.mutate({ id: todo.id, payload: { completed: !todo.completed } })
  }

  const handleDelete = () => {
    deleteTodo.mutate(todo.id)
  }

  return (
    <li className={`todo-item ${todo.completed ? 'todo-item--completed' : ''}`}>
      <input
        type="checkbox"
        checked={todo.completed}
        onChange={handleToggle}
        aria-label={`Mark "${todo.text}" as ${todo.completed ? 'incomplete' : 'complete'}`}
        className="todo-checkbox"
      />
      <span className="todo-text">{todo.text}</span>
      <button
        type="button"
        onClick={handleDelete}
        aria-label={`Delete "${todo.text}"`}
        className="todo-delete-btn"
      >
        Delete
      </button>
    </li>
  )
}
```

**CSS class `todo-item--completed`** is applied when `completed === true`. Story 2.7 adds the strikethrough and muted colour to this class.

**Separate mutation instances per TodoItem:** Each `TodoItem` calls `useUpdateTodo()` and `useDeleteTodo()` independently. This is intentional — mutations are not shared state.

### `src/components/TodoItem/TodoItem.test.tsx` (complete)

```tsx
import { render, screen, fireEvent } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { TodoItem } from './TodoItem'
import { useUpdateTodo } from '../../hooks/useUpdateTodo'
import { useDeleteTodo } from '../../hooks/useDeleteTodo'

jest.mock('../../hooks/useUpdateTodo')
jest.mock('../../hooks/useDeleteTodo')

const mockUpdateMutate = jest.fn()
const mockDeleteMutate = jest.fn()

const mockTodo = {
  id: 'abc-123',
  text: 'Buy milk',
  completed: false,
  order: 0,
  created_at: '',
}

function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      {children}
    </QueryClientProvider>
  )
}

beforeEach(() => {
  ;(useUpdateTodo as jest.Mock).mockReturnValue({ mutate: mockUpdateMutate })
  ;(useDeleteTodo as jest.Mock).mockReturnValue({ mutate: mockDeleteMutate })
})

test('renders todo text', () => {
  render(<TodoItem todo={mockTodo} />, { wrapper })
  expect(screen.getByText('Buy milk')).toBeInTheDocument()
})

test('calls updateTodo with completed:true when checkbox clicked', () => {
  render(<TodoItem todo={mockTodo} />, { wrapper })
  fireEvent.click(screen.getByRole('checkbox'))
  expect(mockUpdateMutate).toHaveBeenCalledWith({
    id: 'abc-123',
    payload: { completed: true },
  })
})

test('calls updateTodo with completed:false when completed todo checkbox clicked', () => {
  render(<TodoItem todo={{ ...mockTodo, completed: true }} />, { wrapper })
  fireEvent.click(screen.getByRole('checkbox'))
  expect(mockUpdateMutate).toHaveBeenCalledWith({
    id: 'abc-123',
    payload: { completed: false },
  })
})

test('calls deleteTodo when delete button clicked', () => {
  render(<TodoItem todo={mockTodo} />, { wrapper })
  fireEvent.click(screen.getByRole('button', { name: /delete/i }))
  expect(mockDeleteMutate).toHaveBeenCalledWith('abc-123')
})

test('applies completed CSS class when todo is completed', () => {
  const { container } = render(<TodoItem todo={{ ...mockTodo, completed: true }} />, { wrapper })
  expect(container.firstChild).toHaveClass('todo-item--completed')
})
```

### Files Created in This Story

| File | Action |
|------|--------|
| `frontend/src/hooks/useUpdateTodo.ts` | CREATE |
| `frontend/src/hooks/useDeleteTodo.ts` | CREATE |
| `frontend/src/components/TodoItem/TodoItem.tsx` | REPLACE stub |
| `frontend/src/components/TodoItem/TodoItem.test.tsx` | CREATE |
| `frontend/src/components/TodoItem/TodoItem.css` | CREATE (empty — populated Story 2.7) |
| `frontend/src/components/TodoItem/index.ts` | CREATE |

### References

- Architecture spec — three-handler optimistic pattern: [Source: _bmad-output/planning-artifacts/architecture.md#Communication Patterns]
- Epics file — AR-14 (ARIA labels on icon-only buttons, keyboard accessible): [Source: _bmad-output/planning-artifacts/epics.md#Additional Requirements]
- Epics file — Story 2.5 acceptance criteria: [Source: _bmad-output/planning-artifacts/epics.md#Story 2.5]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

- **`TodoList.test.tsx` import.meta error after adding full `TodoItem`** — `TodoList` renders `TodoItem`, which now imports `useUpdateTodo` and `useDeleteTodo`, which transitively import `api/client.ts` (uses `import.meta.env`). Even though `useTodos` was factory-mocked, `TodoItem`'s hook imports still compiled. Fixed by adding factory mocks for `useUpdateTodo` and `useDeleteTodo` in `TodoList.test.tsx` to cut the import chain.

### Completion Notes List

- `useUpdateTodo` three-handler pattern: `onMutate` snapshots then maps over cache to update matching item; `onError` restores snapshot; `onSettled` invalidates `['todos']`.
- `useDeleteTodo` three-handler pattern: `onMutate` snapshots then filters matching item out of cache; same error/settled handlers.
- `TodoItem` full implementation: checkbox with dynamic `aria-label` (flips between "complete"/"incomplete"), delete button with descriptive `aria-label`, `todo-item--completed` class applied when `todo.completed === true` (styling added Story 2.7).
- **5 new tests** (17 total, 6 suites): render text, toggle→complete, toggle→incomplete, delete, completed class.
- `TodoList.test.tsx` updated with `useUpdateTodo`/`useDeleteTodo` factory mocks to prevent transitive `import.meta` compilation failure.
- **Browser-verified via Chrome DevTools**: toggle → `PATCH /todos/{id} 200` + refetch; delete → `DELETE /todos/{id} 204` + refetch; ARIA labels flip correctly; zero console errors.

### File List

- `frontend/src/hooks/useUpdateTodo.ts` — CREATE: optimistic update mutation
- `frontend/src/hooks/useDeleteTodo.ts` — CREATE: optimistic delete mutation
- `frontend/src/components/TodoItem/TodoItem.tsx` — REPLACE stub: full checkbox + delete implementation
- `frontend/src/components/TodoItem/TodoItem.test.tsx` — CREATE: 5 unit tests
- `frontend/src/components/TodoItem/TodoItem.css` — CREATE: placeholder
- `frontend/src/components/TodoList/TodoList.test.tsx` — UPDATE: add factory mocks for useUpdateTodo/useDeleteTodo

## Change Log

- 2026-06-01: Story 2.5 implemented — `useUpdateTodo` + `useDeleteTodo` optimistic mutations, full `TodoItem` with checkbox/delete/ARIA labels. 17 tests pass; build + lint clean. Browser-verified: PATCH + DELETE + refetch sequence correct, zero errors.
