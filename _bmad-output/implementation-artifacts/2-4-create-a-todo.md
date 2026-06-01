---
baseline_commit: NO_VCS
---

# Story 2.4: Create a Todo

Status: review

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

- [x] Task 1: Create `src/hooks/useCreateTodo.ts` (AC: #1–#3)
  - [x] `useMutation` calling `createTodo` from `src/api/todos.ts`
  - [x] `onMutate`: snapshot cache, optimistically add todo with temp UUID
  - [x] `onError`: rollback cache to snapshot
  - [x] `onSettled`: `queryClient.invalidateQueries({ queryKey: ['todos'] })`

- [x] Task 2: Create `src/components/AddTodo/` (AC: #1–#5)
  - [x] `AddTodo.tsx` — uncontrolled input via ref, Enter keydown + button submit, empty guard
  - [x] `AddTodo.test.tsx` — 4 tests: submit on Enter, empty guard, error message, disabled while pending
  - [x] `AddTodo.css` — placeholder (populated Story 2.7)
  - [x] `index.ts`

- [x] Task 3: Wire `AddTodo` into `App.tsx` above `TodoList` (AC: #1)

- [x] Task 4: Verify end-to-end (AC: #1–#5)
  - [x] With backend running: typed "Buy groceries", pressed Enter → appeared immediately (optimistic), then POST /todos 201 + GET /todos 200 confirmed in network tab
  - [x] Input cleared after successful submit
  - [x] Zero console errors or warnings in browser
  - [x] `npm test` — 12 tests pass, 5 suites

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

- **`ReturnType<typeof useCreateTodo>` cast error** — The `UseMutationResult` type from TanStack Query v5 is a large discriminated union. Casting a partial mock object `as ReturnType<typeof useCreateTodo>` fails (TS2352: insufficient overlap). Fixed with double-cast `as unknown as ReturnType<typeof useCreateTodo>`.
- **`toBeDisabled()` TS error** — `@testing-library/jest-dom` matchers weren't visible in the ts-jest program. Added `'@testing-library/jest-dom'` to the `types` array in `jest.config.ts` (alongside `vite/client`, `jest`, `node`).

### Completion Notes List

- `useCreateTodo` implements the mandatory three-handler optimistic pattern: `onMutate` snapshots and sets optimistic todo with `temp-${Date.now()}` id; `onError` rolls back to snapshot; `onSettled` always invalidates `['todos']`.
- `AddTodo` uses `useRef` (uncontrolled input) to avoid re-rendering on every keystroke. Empty guard keeps input focused without submitting. `onSuccess` clears the input value directly via ref.
- `.sr-only` utility added to `index.css` for the visually-hidden label.
- **4 new Jest tests** (12 total, 5 suites): Enter-to-submit, empty-guard, error state, disabled-while-pending. All use factory mock to avoid `import.meta.env` under ts-jest.
- **Browser-verified via Chrome DevTools**: typed "Buy groceries" → appeared immediately (optimistic); network showed `POST /todos 201` then `GET /todos 200`; zero console errors.

### File List

- `frontend/src/hooks/useCreateTodo.ts` — CREATE: three-handler optimistic mutation
- `frontend/src/components/AddTodo/AddTodo.tsx` — CREATE: input form with empty guard
- `frontend/src/components/AddTodo/AddTodo.test.tsx` — CREATE: 4 unit tests
- `frontend/src/components/AddTodo/AddTodo.css` — CREATE: placeholder
- `frontend/src/components/AddTodo/index.ts` — CREATE: barrel export
- `frontend/src/App.tsx` — UPDATE: render `<AddTodo />` above `<TodoList />`
- `frontend/src/index.css` — UPDATE: add `.sr-only` utility class
- `frontend/jest.config.ts` — UPDATE: add `@testing-library/jest-dom` to ts-jest types

## Change Log

- 2026-06-01: Story 2.4 implemented — `useCreateTodo` optimistic mutation, `AddTodo` component with Enter/button submit and empty guard. 12 tests pass; build + lint clean. Browser-verified: optimistic update, POST→GET refetch, zero console errors.
