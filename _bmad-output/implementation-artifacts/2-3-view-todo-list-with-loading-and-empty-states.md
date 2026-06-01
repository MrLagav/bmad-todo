---
baseline_commit: NO_VCS
---

# Story 2.3: View Todo List with Loading & Empty States

Status: review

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

- [x] Task 1: Set up Jest + React Testing Library (first test story — one-time setup) (AC: #5)
  - [x] `npm install --save-dev jest @testing-library/react @testing-library/jest-dom @testing-library/user-event jest-environment-jsdom ts-jest identity-obj-proxy @types/jest`
  - [x] Create `frontend/jest.config.ts`
  - [x] Create `frontend/src/test/setup.ts` (imports `@testing-library/jest-dom`)
  - [x] Add `"test": "jest"` and `"test:coverage": "jest --coverage"` scripts to `package.json`
  - [x] Verify: `npm test` runs and exits (no tests yet = ok)

- [x] Task 2: Create `src/hooks/useTodos.ts` (AC: #1–#4)
  - [x] Use `useQuery` with `queryKey: ['todos']` and `queryFn: getTodos`
  - [x] Return `{ todos, isLoading, error }` (destructured from `useQuery`)

- [x] Task 3: Create `src/components/common/LoadingSpinner/` (AC: #1, #5)
  - [x] `LoadingSpinner.tsx` — accessible spinner with `role="status"` and `aria-label="Loading"`
  - [x] `LoadingSpinner.test.tsx` — renders, has correct aria attributes

- [x] Task 4: Create `src/components/common/EmptyState/` (AC: #2, #5)
  - [x] `EmptyState.tsx` — message "No todos yet. Add one above!"
  - [x] `EmptyState.test.tsx` — renders with correct message text

- [x] Task 5: Create `src/components/common/ErrorMessage/` (AC: #4, #5)
  - [x] `ErrorMessage.tsx` — props: `message?: string`; renders generic "Something went wrong" if no message; never shows raw error objects
  - [x] `ErrorMessage.test.tsx` — renders generic message; renders custom message prop

- [x] Task 6: Create `src/components/TodoList/` (AC: #1–#5)
  - [x] `TodoList.tsx` — uses `useTodos`, conditionally renders Spinner/Empty/Error/list
  - [x] `TodoList.test.tsx` — mock `useTodos`; test all four states
  - [x] `index.ts` — re-exports `TodoList`

- [x] Task 7: Create `src/components/TodoItem/` stub (AC: #3)
  - [x] `TodoItem.tsx` — minimal stub: renders `<li>{todo.text}</li>` (full impl in Story 2.5)
  - [x] `index.ts`

- [x] Task 8: Wire `TodoList` into `App.tsx` (AC: #1–#4)
  - [x] Import and render `<TodoList />` in `App.tsx`
  - [x] Verify against running backend: frontend serves the module chain (App → TodoList → useTodos → client) and `GET /todos` returns data the list renders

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

- **Jest config option name** — The story's `setupFilesAfterEach` (and the suggested fallback `setupFilesAfterFramework`) are both invalid in Jest 30. The correct key is **`setupFilesAfterEnv`** (confirmed via `require('jest-config').defaults`). Used that.
- **ts-jest + CSS side-effect imports (TS2882)** — ts-jest type-checks `import './X.css'` and failed because its TS program (merged over the root `tsconfig.json`, which has no `types`) lacked the `*.css` ambient declaration. Fixed by adding `types: ['vite/client', 'jest', 'node']` to the ts-jest inline tsconfig (`vite/client` declares `*.css`; `jest`/`node` restore globals that get dropped once `types` is set explicitly).
- **ts-jest interop warning** — Added `esModuleInterop: true` and `verbatimModuleSyntax: false` to the ts-jest inline tsconfig (CJS transform needs them; the app build keeps `verbatimModuleSyntax: true`).
- **`import.meta.env` under Jest** — ts-jest's CommonJS transform can't handle `import.meta` (used in `api/client.ts`). `TodoList.test.tsx` therefore mocks `useTodos` with a **factory** (`jest.mock(path, () => ({ useTodos: jest.fn() }))`) instead of the story's bare automock, so the real `useTodos → api/todos → api/client` chain is never loaded.

### Completion Notes List

- Jest 30 + ts-jest 29.4.11 (peer `typescript >=4.3 <7`, so TS 6.0 is supported) + jsdom 30 + RTL 16. One-time test infra established for the frontend.
- `useTodos` wraps `useQuery(['todos'], getTodos)`, returns `{ todos: data ?? [], isLoading, error }`.
- `TodoList` renders the four states in order: loading → error → empty → list. Common components are accessible (`role="status"` + `aria-label` spinner; `role="alert"` error). `ErrorMessage` never renders raw error objects — generic fallback text only.
- Added `index.ts` barrels to each common component subdirectory (LoadingSpinner/EmptyState/ErrorMessage) so `TodoList`'s directory-style imports (`'../common/EmptyState'`) resolve under `moduleResolution: bundler`. Also created the story's `common/index.ts` barrel.
- **8 Jest tests pass** (Spinner 1, Empty 1, ErrorMessage 2, TodoList 4). `tsc -b --force` clean (test files are in the app program and type-check). `npm run build` succeeds. `npm run lint` clean.
- **Runtime verification:** frontend serves HTTP 200 and Vite transforms the full chain (`App.tsx`, `TodoList.tsx`, `useTodos.ts`, `api/client.ts`) without error; backend `GET /todos` returns a seeded todo the list renders. As in 2.2, the literal in-browser console check is not possible here (chrome-devtools MCP not wired up) — verified via dev-server module transforms + unit tests covering all four states instead.

### File List

- `frontend/jest.config.ts` — CREATE: Jest + ts-jest + jsdom config
- `frontend/src/test/setup.ts` — CREATE: imports `@testing-library/jest-dom`
- `frontend/src/hooks/useTodos.ts` — CREATE: TanStack Query hook
- `frontend/src/components/common/LoadingSpinner/LoadingSpinner.tsx` / `.css` / `.test.tsx` / `index.ts` — CREATE
- `frontend/src/components/common/EmptyState/EmptyState.tsx` / `.css` / `.test.tsx` / `index.ts` — CREATE
- `frontend/src/components/common/ErrorMessage/ErrorMessage.tsx` / `.css` / `.test.tsx` / `index.ts` — CREATE
- `frontend/src/components/common/index.ts` — CREATE: barrel
- `frontend/src/components/TodoList/TodoList.tsx` / `.css` / `.test.tsx` / `index.ts` — CREATE
- `frontend/src/components/TodoItem/TodoItem.tsx` / `index.ts` — CREATE: stub (full impl Story 2.5)
- `frontend/src/App.tsx` — UPDATE: render `<TodoList />`
- `frontend/package.json` / `package-lock.json` — UPDATE: test deps + `test`/`test:coverage` scripts

## Change Log

- 2026-06-01: Story 2.3 implemented — Jest+RTL test infra, `useTodos` hook, `TodoList` with loading/empty/error/list states, common components (LoadingSpinner/EmptyState/ErrorMessage), TodoItem stub. 8 tests pass; build + lint clean. Resolved Jest 30 config (`setupFilesAfterEnv`), ts-jest CSS/import.meta/interop friction.
