# Story 2.3: View Todo List with Loading & Empty States

Status: ready-for-dev

## Story

As a developer,
I want the TodoList component to fetch and display todos with loading and empty states,
so that users always know the status of their task list.

## Acceptance Criteria

1. While `GET /todos` is in flight, the `LoadingSpinner` component is displayed.
2. When `GET /todos` returns an empty array, `EmptyState` is displayed with a message indicating no todos exist.
3. When `GET /todos` returns todos, each is displayed as a `TodoItem` in `order` ascending sequence.
4. When `GET /todos` fails, `ErrorMessage` is displayed without raw error details.
5. `TodoList`, `LoadingSpinner`, `EmptyState`, and `ErrorMessage` each have a co-located `.test.tsx` file covering their states.

## Tasks / Subtasks

- [ ] Task 1: Set up Jest + React Testing Library (first test story — one-time setup) (AC: #5)
  - [ ] `npm install --save-dev jest @testing-library/react @testing-library/jest-dom @testing-library/user-event jest-environment-jsdom ts-jest identity-obj-proxy @types/jest`
  - [ ] Create `frontend/jest.config.ts`
  - [ ] Create `frontend/src/test/setup.ts` (imports `@testing-library/jest-dom`)
  - [ ] Add `"test": "jest"` and `"test:coverage": "jest --coverage"` scripts to `package.json`
  - [ ] Verify: `npm test` runs and exits (no tests yet = ok)

- [ ] Task 2: Create `src/hooks/useTodos.ts` (AC: #1–#4)
  - [ ] Use `useQuery` with `queryKey: ['todos']` and `queryFn: getTodos`
  - [ ] Return `{ todos, isLoading, error }` (destructured from `useQuery`)

- [ ] Task 3: Create `src/components/common/LoadingSpinner/` (AC: #1, #5)
  - [ ] `LoadingSpinner.tsx` — accessible spinner with `role="status"` and `aria-label="Loading"`
  - [ ] `LoadingSpinner.test.tsx` — renders, has correct aria attributes

- [ ] Task 4: Create `src/components/common/EmptyState/` (AC: #2, #5)
  - [ ] `EmptyState.tsx` — message "No todos yet. Add one above!"
  - [ ] `EmptyState.test.tsx` — renders with correct message text

- [ ] Task 5: Create `src/components/common/ErrorMessage/` (AC: #4, #5)
  - [ ] `ErrorMessage.tsx` — props: `message?: string`; renders generic "Something went wrong" if no message; never shows raw error objects
  - [ ] `ErrorMessage.test.tsx` — renders generic message; renders custom message prop

- [ ] Task 6: Create `src/components/TodoList/` (AC: #1–#5)
  - [ ] `TodoList.tsx` — uses `useTodos`, conditionally renders Spinner/Empty/Error/list
  - [ ] `TodoList.test.tsx` — mock `useTodos`; test all four states
  - [ ] `index.ts` — re-exports `TodoList`

- [ ] Task 7: Create `src/components/TodoItem/` stub (AC: #3)
  - [ ] `TodoItem.tsx` — minimal stub: renders `<li>{todo.text}</li>` (full impl in Story 2.5)
  - [ ] `index.ts`

- [ ] Task 8: Wire `TodoList` into `App.tsx` (AC: #1–#4)
  - [ ] Import and render `<TodoList />` in `App.tsx`
  - [ ] Verify against running backend: spinner appears briefly, then list renders

## Dev Notes

### `frontend/jest.config.ts` (complete)

```typescript
import type { Config } from 'jest'

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  setupFilesAfterFramework: ['<rootDir>/src/test/setup.ts'],
  moduleNameMapper: {
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
  },
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        tsconfig: {
          jsx: 'react-jsx',
        },
      },
    ],
  },
  testMatch: ['**/*.test.tsx', '**/*.test.ts'],
}

export default config
```

**Note:** The option `setupFilesAfterFramework` runs setup files after the Jest test framework is installed. If you see an error about this option name, the correct Jest v29 option is `setupFilesAfterEach` — check the Jest docs for your installed version and use the correct spelling. The intent is to run `src/test/setup.ts` before each test suite.

### `frontend/src/test/setup.ts`

```typescript
import '@testing-library/jest-dom'
```

### `src/hooks/useTodos.ts` (complete)

```typescript
import { useQuery } from '@tanstack/react-query'
import { getTodos } from '../api/todos'
import type { Todo } from '../types/todo'

export function useTodos() {
  const { data, isLoading, error } = useQuery<Todo[]>({
    queryKey: ['todos'],
    queryFn: getTodos,
  })

  return {
    todos: data ?? [],
    isLoading,
    error,
  }
}
```

### `src/components/common/LoadingSpinner/LoadingSpinner.tsx` (complete)

```tsx
import './LoadingSpinner.css'

export function LoadingSpinner() {
  return (
    <div role="status" aria-label="Loading" className="loading-spinner">
      <span className="spinner-ring" aria-hidden="true" />
    </div>
  )
}
```

### `src/components/common/EmptyState/EmptyState.tsx` (complete)

```tsx
import './EmptyState.css'

export function EmptyState() {
  return (
    <p className="empty-state">No todos yet. Add one above!</p>
  )
}
```

### `src/components/common/ErrorMessage/ErrorMessage.tsx` (complete)

```tsx
import './ErrorMessage.css'

interface ErrorMessageProps {
  message?: string
}

export function ErrorMessage({ message }: ErrorMessageProps) {
  return (
    <p role="alert" className="error-message">
      {message ?? 'Something went wrong. Please try again.'}
    </p>
  )
}
```

`role="alert"` announces the error to screen readers automatically when it mounts. Never pass raw error objects or stack traces as `message`.

### `src/components/TodoList/TodoList.tsx` (complete)

```tsx
import { TodoItem } from '../TodoItem'
import { EmptyState } from '../common/EmptyState'
import { ErrorMessage } from '../common/ErrorMessage'
import { LoadingSpinner } from '../common/LoadingSpinner'
import { useTodos } from '../../hooks/useTodos'
import './TodoList.css'

export function TodoList() {
  const { todos, isLoading, error } = useTodos()

  if (isLoading) return <LoadingSpinner />
  if (error) return <ErrorMessage />
  if (todos.length === 0) return <EmptyState />

  return (
    <ul className="todo-list" aria-label="Todo list">
      {todos.map((todo) => (
        <TodoItem key={todo.id} todo={todo} />
      ))}
    </ul>
  )
}
```

### `src/components/TodoList/TodoList.test.tsx` (complete)

```tsx
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { TodoList } from './TodoList'
import { useTodos } from '../../hooks/useTodos'

jest.mock('../../hooks/useTodos')
const mockUseTodos = useTodos as jest.MockedFunction<typeof useTodos>

function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      {children}
    </QueryClientProvider>
  )
}

test('shows loading spinner while fetching', () => {
  mockUseTodos.mockReturnValue({ todos: [], isLoading: true, error: null })
  render(<TodoList />, { wrapper })
  expect(screen.getByRole('status')).toBeInTheDocument()
})

test('shows empty state when no todos', () => {
  mockUseTodos.mockReturnValue({ todos: [], isLoading: false, error: null })
  render(<TodoList />, { wrapper })
  expect(screen.getByText(/no todos yet/i)).toBeInTheDocument()
})

test('renders todo list when todos exist', () => {
  const todos = [
    { id: '1', text: 'Buy milk', completed: false, order: 0, created_at: '' },
    { id: '2', text: 'Walk dog', completed: false, order: 1, created_at: '' },
  ]
  mockUseTodos.mockReturnValue({ todos, isLoading: false, error: null })
  render(<TodoList />, { wrapper })
  expect(screen.getByText('Buy milk')).toBeInTheDocument()
  expect(screen.getByText('Walk dog')).toBeInTheDocument()
})

test('shows error message on fetch failure', () => {
  mockUseTodos.mockReturnValue({ todos: [], isLoading: false, error: new Error('Network error') })
  render(<TodoList />, { wrapper })
  expect(screen.getByRole('alert')).toBeInTheDocument()
})
```

### `src/components/TodoItem/TodoItem.tsx` — Stub (Story 2.5 completes this)

```tsx
import type { Todo } from '../../types/todo'

interface TodoItemProps {
  todo: Todo
}

export function TodoItem({ todo }: TodoItemProps) {
  return <li>{todo.text}</li>
}
```

### CSS Placeholder Files

Create empty CSS files for each component — they'll be populated in Story 2.7:
- `LoadingSpinner.css`
- `EmptyState.css`
- `ErrorMessage.css`
- `TodoList.css`

### `src/components/common/index.ts` Barrel Exports

```typescript
export { LoadingSpinner } from './LoadingSpinner/LoadingSpinner'
export { EmptyState } from './EmptyState/EmptyState'
export { ErrorMessage } from './ErrorMessage/ErrorMessage'
```

### Updated `src/App.tsx`

```tsx
import { TodoList } from './components/TodoList'

function App() {
  return (
    <main className="app">
      <h1>TodoApp</h1>
      <TodoList />
    </main>
  )
}

export default App
```

### Files Created in This Story

| File | Action |
|------|--------|
| `frontend/jest.config.ts` | CREATE — Jest + RTL setup |
| `frontend/src/test/setup.ts` | CREATE — jest-dom import |
| `frontend/src/hooks/useTodos.ts` | CREATE |
| `frontend/src/components/common/LoadingSpinner/*` | CREATE (tsx + css + test) |
| `frontend/src/components/common/EmptyState/*` | CREATE (tsx + css + test) |
| `frontend/src/components/common/ErrorMessage/*` | CREATE (tsx + css + test) |
| `frontend/src/components/TodoList/*` | CREATE (tsx + css + test + index) |
| `frontend/src/components/TodoItem/TodoItem.tsx` | CREATE — stub only |
| `frontend/src/components/TodoItem/index.ts` | CREATE |
| `frontend/src/App.tsx` | UPDATE — add TodoList |

### References

- Architecture spec — co-located tests (`TodoList.test.tsx` alongside `TodoList.tsx`): [Source: _bmad-output/planning-artifacts/architecture.md#Structure Patterns]
- Architecture spec — TanStack Query state ownership (no parallel useState for remote data): [Source: _bmad-output/planning-artifacts/architecture.md#Process Patterns]
- Epics file — Story 2.3 acceptance criteria: [Source: _bmad-output/planning-artifacts/epics.md#Story 2.3]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

### File List
