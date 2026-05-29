# Story 2.4: Create a Todo

Status: ready-for-dev

## Story

As a user,
I want to type a task description and submit it to add a new todo,
so that I can capture tasks quickly without friction.

## Acceptance Criteria

1. Typing a description and pressing Enter (or clicking submit) adds the new todo to the list immediately via optimistic update, and sends `POST /todos`.
2. When the API confirms, the list reflects the server-persisted todo (with real `id` and `created_at`).
3. If the API call fails, the optimistic todo is removed and an error message is shown.
4. Submitting an empty input sends no request and keeps the input focused.
5. `AddTodo` has an accessible `<input>` with a label and a submit `<button>` with descriptive text; unit tests cover all four scenarios.

## Tasks / Subtasks

- [ ] Task 1: Create `src/hooks/useCreateTodo.ts` (AC: #1–#3)
  - [ ] `useMutation` calling `createTodo` from `src/api/todos.ts`
  - [ ] `onMutate`: snapshot cache, optimistically add todo with temp UUID
  - [ ] `onError`: rollback cache to snapshot
  - [ ] `onSettled`: `queryClient.invalidateQueries({ queryKey: ['todos'] })`

- [ ] Task 2: Create `src/components/AddTodo/` (AC: #1–#5)
  - [ ] `AddTodo.tsx` — controlled input, Enter keydown + form submit, empty guard
  - [ ] `AddTodo.test.tsx` — 4 tests: submit, empty guard, optimistic appears, rollback on error
  - [ ] `AddTodo.css` — placeholder (populated Story 2.7)
  - [ ] `index.ts`

- [ ] Task 3: Wire `AddTodo` into `App.tsx` above `TodoList` (AC: #1)

- [ ] Task 4: Verify end-to-end (AC: #1–#5)
  - [ ] With backend running: type a todo, press Enter → appears immediately, persists after refresh
  - [ ] Kill backend mid-request (or use DevTools to block network) → optimistic todo disappears, error shown
  - [ ] `npm test` passes

## Dev Notes

### Three-Handler Optimistic Update Pattern (MANDATORY)

Every mutation follows this pattern. Do not deviate:

```
onMutate  → snapshot cache → optimistically update cache
onError   → rollback cache to snapshot
onSettled → invalidateQueries (always refetch to sync with server)
```

### `src/hooks/useCreateTodo.ts` (complete)

```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createTodo } from '../api/todos'
import type { CreateTodoPayload, Todo } from '../types/todo'

export function useCreateTodo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: CreateTodoPayload) => createTodo(payload),

    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: ['todos'] })
      const snapshot = queryClient.getQueryData<Todo[]>(['todos']) ?? []

      const optimisticTodo: Todo = {
        id: `temp-${Date.now()}`,
        text: payload.text,
        completed: false,
        order: snapshot.length,
        created_at: new Date().toISOString(),
      }

      queryClient.setQueryData<Todo[]>(['todos'], [...snapshot, optimisticTodo])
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

**`cancelQueries` before optimistic update:** Prevents an in-flight GET from overwriting the optimistic state immediately after we set it.

**Temp ID prefixed `temp-`:** The TodoItem's `key` prop uses `todo.id`. The temp ID is replaced by the real UUID on `onSettled` → `invalidateQueries` refetch. Never use `Math.random()` for temp IDs — `Date.now()` is deterministic enough for a single-user app.

### `src/components/AddTodo/AddTodo.tsx` (complete)

```tsx
import { useRef } from 'react'
import { useCreateTodo } from '../../hooks/useCreateTodo'
import { ErrorMessage } from '../common/ErrorMessage'
import './AddTodo.css'

export function AddTodo() {
  const inputRef = useRef<HTMLInputElement>(null)
  const { mutate, isPending, isError } = useCreateTodo()

  const submit = () => {
    const text = inputRef.current?.value.trim() ?? ''
    if (!text) {
      inputRef.current?.focus()
      return
    }
    mutate({ text }, {
      onSuccess: () => {
        if (inputRef.current) inputRef.current.value = ''
      },
    })
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') submit()
  }

  return (
    <div className="add-todo">
      <label htmlFor="new-todo" className="sr-only">
        New todo
      </label>
      <input
        id="new-todo"
        ref={inputRef}
        type="text"
        placeholder="What needs to be done?"
        onKeyDown={handleKeyDown}
        disabled={isPending}
        aria-label="New todo"
        className="add-todo-input"
      />
      <button
        type="button"
        onClick={submit}
        disabled={isPending}
        className="add-todo-button"
      >
        Add todo
      </button>
      {isError && <ErrorMessage message="Failed to add todo. Please try again." />}
    </div>
  )
}
```

**Uncontrolled input via `ref`:** Using `useRef` instead of `useState` for the input value avoids a re-render on every keystroke. The value is only read on submit. This is intentional and idiomatic for simple text inputs.

**`sr-only` class for label:** The `<label>` is visually hidden but present for screen readers. `aria-label` is also set on the input as a belt-and-suspenders approach. Add the `sr-only` utility class to `index.css`:

```css
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border-width: 0;
}
```

### `src/components/AddTodo/AddTodo.test.tsx` (complete)

```tsx
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AddTodo } from './AddTodo'
import { useCreateTodo } from '../../hooks/useCreateTodo'

jest.mock('../../hooks/useCreateTodo')
const mockUseCreateTodo = useCreateTodo as jest.MockedFunction<typeof useCreateTodo>

const mockMutate = jest.fn()

function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      {children}
    </QueryClientProvider>
  )
}

beforeEach(() => {
  mockUseCreateTodo.mockReturnValue({
    mutate: mockMutate,
    isPending: false,
    isError: false,
  } as any)
})

test('calls mutate with text when Enter pressed', async () => {
  const user = userEvent.setup()
  render(<AddTodo />, { wrapper })
  const input = screen.getByRole('textbox')
  await user.type(input, 'Buy milk')
  await user.keyboard('{Enter}')
  expect(mockMutate).toHaveBeenCalledWith({ text: 'Buy milk' }, expect.any(Object))
})

test('does not call mutate when input is empty', async () => {
  const user = userEvent.setup()
  render(<AddTodo />, { wrapper })
  await user.keyboard('{Enter}')
  expect(mockMutate).not.toHaveBeenCalled()
})

test('shows error message when isError is true', () => {
  mockUseCreateTodo.mockReturnValue({ mutate: mockMutate, isPending: false, isError: true } as any)
  render(<AddTodo />, { wrapper })
  expect(screen.getByRole('alert')).toBeInTheDocument()
})

test('disables input and button while pending', () => {
  mockUseCreateTodo.mockReturnValue({ mutate: mockMutate, isPending: true, isError: false } as any)
  render(<AddTodo />, { wrapper })
  expect(screen.getByRole('textbox')).toBeDisabled()
  expect(screen.getByRole('button', { name: /add todo/i })).toBeDisabled()
})
```

### Updated `src/App.tsx`

```tsx
import { AddTodo } from './components/AddTodo'
import { TodoList } from './components/TodoList'

function App() {
  return (
    <main className="app">
      <h1>TodoApp</h1>
      <AddTodo />
      <TodoList />
    </main>
  )
}

export default App
```

### Files Created in This Story

| File | Action |
|------|--------|
| `frontend/src/hooks/useCreateTodo.ts` | CREATE |
| `frontend/src/components/AddTodo/AddTodo.tsx` | CREATE |
| `frontend/src/components/AddTodo/AddTodo.test.tsx` | CREATE |
| `frontend/src/components/AddTodo/AddTodo.css` | CREATE (empty) |
| `frontend/src/components/AddTodo/index.ts` | CREATE |
| `frontend/src/App.tsx` | UPDATE |
| `frontend/src/index.css` | UPDATE — add `.sr-only` utility |

### References

- Architecture spec — three-handler optimistic pattern: [Source: _bmad-output/planning-artifacts/architecture.md#Communication Patterns]
- Architecture spec — TanStack Query owns server state, no parallel useState: [Source: _bmad-output/planning-artifacts/architecture.md#Process Patterns]
- Epics file — Story 2.4 acceptance criteria: [Source: _bmad-output/planning-artifacts/epics.md#Story 2.4]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

### File List
