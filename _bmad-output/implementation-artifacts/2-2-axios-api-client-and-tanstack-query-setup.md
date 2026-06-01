---
baseline_commit: NO_VCS
---

# Story 2.2: Axios API Client & TanStack Query Setup

Status: review

## Story

As a developer,
I want a configured Axios instance and TanStack Query wired into the React app,
so that all API calls follow the established patterns and server state is managed consistently across every component.

## Acceptance Criteria

1. A single Axios instance exists at `src/api/client.ts` with `baseURL` from `import.meta.env.VITE_API_URL` — no other Axios instances are created anywhere in the codebase.
2. `QueryClientProvider` wraps the app in `src/main.tsx` with a configured `QueryClient`.
3. `src/api/todos.ts` exports typed functions for all five API operations using the shared Axios instance.
4. `src/types/todo.ts` exports `Todo`, `CreateTodoPayload`, and `UpdateTodoPayload` TypeScript interfaces with `snake_case` field names matching the API exactly.
5. A network error from the API surfaces as an Axios error object with a structured `response.data` — not a raw `Response` or untyped `unknown`.

## Tasks / Subtasks

- [x] Task 1: Install frontend dependencies (AC: #1, #2)
  - [x] `npm install axios @tanstack/react-query` inside `frontend/`
  - [x] `npm install --save-dev @tanstack/react-query-devtools` (optional — useful during development)
  - [x] Verify `package.json` shows both packages in `dependencies`

- [x] Task 2: Create `src/types/todo.ts` (AC: #4)
  - [x] Define `Todo` interface with all five fields using `snake_case`
  - [x] Define `CreateTodoPayload` with required `text: string`
  - [x] Define `UpdateTodoPayload` with all fields optional

- [x] Task 3: Create `src/api/client.ts` (AC: #1, #5)
  - [x] Create Axios instance with `baseURL` from `VITE_API_URL` env var
  - [x] Add response interceptor that extracts and re-throws structured error data
  - [x] Export as default — this is the ONLY place an Axios instance is created

- [x] Task 4: Create `src/api/todos.ts` (AC: #3)
  - [x] `getTodos(): Promise<Todo[]>`
  - [x] `createTodo(payload: CreateTodoPayload): Promise<Todo>`
  - [x] `updateTodo(id: string, payload: UpdateTodoPayload): Promise<Todo>`
  - [x] `deleteTodo(id: string): Promise<void>`
  - [x] `deleteCompleted(): Promise<void>` — calls `DELETE /todos?completed=true`
  - [x] All functions import from `./client` — never from `axios` directly

- [x] Task 5: Update `src/main.tsx` with `QueryClientProvider` (AC: #2)
  - [x] Create `QueryClient` with sensible default options
  - [x] Wrap `<App />` in `<QueryClientProvider client={queryClient}>`
  - [x] Include `<ReactQueryDevtools />` gated on `import.meta.env.DEV`

- [x] Task 6: Update `src/App.tsx` placeholder (AC: #2)
  - [x] Replace Vite's default template content with a minimal shell
  - [x] Remove all Vite boilerplate (counter, logos, CSS imports for demo styles)
  - [x] Keep only what Epic 2 component stories will fill in

- [x] Task 7: Verify (AC: #1–#5)
  - [x] TypeScript compiles: `tsc -b --noEmit` + `npm run build` — zero errors
  - [x] `npm run lint` — zero ESLint violations
  - [x] Frontend container rebuilt + serves HTTP 200; Vite transforms all modules; `App.tsx` renders the "TodoApp" heading; `VITE_API_URL` injected as `http://localhost:8000`
  - [x] No spurious API calls at startup — `client.ts`/`todos.ts` are not in the startup module graph (no component imports them yet)

## Dev Notes

### Architectural Rules — Non-Negotiable

1. **Single Axios instance:** `src/api/client.ts` is the only file that calls `axios.create()`. Every API function imports this instance. Components never import `axios` directly. If a future developer adds a second `axios.create()` call anywhere, it violates the architecture.
2. **`snake_case` everywhere:** The API returns `snake_case` JSON (`created_at`, `completed`). TypeScript interfaces use `snake_case` to match. There is NO camelCase transformation layer. Frontend code uses `todo.created_at`, `todo.completed` directly.
3. **TanStack Query owns server state:** No `useState` for remote data. No `useEffect` with `fetch`. TanStack Query's `useQuery` and `useMutation` are the only ways to read or write API data. This is enforced by architecture — hooks (Story 2.3+) will use TanStack Query, not bare API functions.
4. **API functions are pure async functions:** `src/api/todos.ts` exports plain async functions. They do not use `useQuery` or `useMutation` — those live in `src/hooks/`. The API layer and the hook layer are separate.

### `src/types/todo.ts` (complete)

```typescript
export interface Todo {
  id: string          // UUID from backend, received as string
  text: string
  completed: boolean
  order: number
  created_at: string  // ISO 8601 — e.g. "2026-05-29T10:00:00.000Z"
}

export interface CreateTodoPayload {
  text: string
}

export interface UpdateTodoPayload {
  text?: string
  completed?: boolean
  order?: number
}
```

**`id` is `string`, not a UUID type:** The backend sends UUIDs as strings in JSON. Using `string` is correct — don't use a UUID library type here. Never cast `id` to a number.

**`created_at` is `string`:** FastAPI serialises `datetime` as an ISO 8601 string. If you need a `Date` object, convert at the display layer (`new Date(todo.created_at)`), not in the type definition.

### `src/api/client.ts` (complete)

```typescript
import axios from 'axios'

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8000',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Surface structured API errors — gives TanStack Query consistent error objects
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // axios wraps network errors; error.response is undefined for network failures
    return Promise.reject(error)
  }
)

export default apiClient
```

**Why the interceptor?** Axios already rejects on non-2xx status codes. The interceptor is a hook point for future enhancements (auth token injection, global error logging). For now it's a pass-through — but establishing it here means future stories don't need to change the API layer.

**`VITE_API_URL ?? 'http://localhost:8000'`:** The `??` (nullish coalescing) fallback handles the case where `.env` is missing `VITE_API_URL`. The fallback points to the backend's exposed port. This should never be needed if `.env` is set up correctly from Story 1.1.

**`import.meta.env.VITE_API_URL` not `process.env`:** Vite uses `import.meta.env` for environment variables. Only variables prefixed with `VITE_` are exposed to client code. Never use `process.env` in frontend code.

### `src/api/todos.ts` (complete)

```typescript
import apiClient from './client'
import type { CreateTodoPayload, Todo, UpdateTodoPayload } from '../types/todo'

export const getTodos = async (): Promise<Todo[]> => {
  const { data } = await apiClient.get<Todo[]>('/todos')
  return data
}

export const createTodo = async (payload: CreateTodoPayload): Promise<Todo> => {
  const { data } = await apiClient.post<Todo>('/todos', payload)
  return data
}

export const updateTodo = async (
  id: string,
  payload: UpdateTodoPayload
): Promise<Todo> => {
  const { data } = await apiClient.patch<Todo>(`/todos/${id}`, payload)
  return data
}

export const deleteTodo = async (id: string): Promise<void> => {
  await apiClient.delete(`/todos/${id}`)
}

export const deleteCompleted = async (): Promise<void> => {
  await apiClient.delete('/todos', { params: { completed: true } })
}
```

**`deleteCompleted` uses `params: { completed: true }`:** Axios serialises this to `?completed=true` in the URL. Do NOT hardcode `'/todos?completed=true'` as a string — Axios param serialisation is correct and handles encoding.

**Generic type parameter `<Todo[]>` / `<Todo>`:** Tells Axios (and TypeScript) what `response.data` is. Without it, `data` would be `any`. Always type API calls.

**`const { data } = await apiClient.get<...>()`:** Destructuring `data` from the Axios response is the idiomatic pattern. The full response (`status`, `headers`) is rarely needed in the API layer.

### `src/main.tsx` (complete)

```tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 0,       // always refetch on mount — correct for a real-time todo list
      retry: 1,           // retry once on failure before surfacing error state
      refetchOnWindowFocus: true,
    },
    mutations: {
      retry: 0,           // never retry mutations — optimistic updates handle the UX
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  </StrictMode>,
)
```

**`staleTime: 0`:** Data is always considered stale immediately after fetching. For a todo list where changes can happen (especially with optimistic updates), this ensures a refetch always runs on mount. Increase this value if performance becomes an issue.

**`retry: 1` for queries, `retry: 0` for mutations:** Mutations with optimistic updates should fail fast — retrying a mutation after a rollback would be confusing. Queries can retry once since a transient network hiccup shouldn't immediately show an error state.

**`ReactQueryDevtools` conditional on `DEV`:** The devtools panel only renders in development mode (`import.meta.env.DEV`). Vite tree-shakes the import in production builds. The `initialIsOpen={false}` keeps the panel collapsed by default.

### `src/App.tsx` — Minimal Placeholder (complete)

```tsx
function App() {
  return (
    <main>
      <h1>TodoApp</h1>
      {/* Components are added story by story in Epic 2 */}
    </main>
  )
}

export default App
```

Remove ALL Vite template boilerplate:
- Delete the counter `useState` and button
- Delete Vite and React logo `<img>` tags
- Delete `import reactLogo from './assets/react.svg'` and `import viteLogo from '/vite.svg'`
- Delete `import './App.css'` (keep `index.css` in `main.tsx`)
- Delete `frontend/src/App.css` if it exists (template file, not needed)
- Delete `frontend/src/assets/react.svg` (template asset, not needed)

Keep `frontend/src/index.css` — it's needed for global resets and will be populated in Story 2.7.

### What Hooks This Story Does NOT Create

The architecture shows five hook files under `src/hooks/`. These are NOT created in this story — they are created story-by-story as the components that use them are built:

| Hook | Created In |
|------|-----------|
| `useTodos.ts` | Story 2.3 |
| `useCreateTodo.ts` | Story 2.4 |
| `useUpdateTodo.ts` | Story 2.5 |
| `useDeleteTodo.ts` | Story 2.5 |
| `useBulkDelete.ts` | Story 3.3 |

Similarly, `src/hooks/` directory is not created until Story 2.3 needs it.

### TypeScript `tsconfig.json` — Verify These Are Set

Vite's template includes `tsconfig.json` with sensible defaults. Verify these options are present (they should be by default):

```json
{
  "compilerOptions": {
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "jsx": "react-jsx"
  }
}
```

`strict: true` catches the class of bugs (implicit `any`, null dereferences) that cause the most runtime errors. Do not disable it.

### Files Created / Modified in This Story

| File | Action | Notes |
|------|--------|-------|
| `frontend/src/types/todo.ts` | CREATE | TypeScript interfaces |
| `frontend/src/api/client.ts` | CREATE | Single Axios instance |
| `frontend/src/api/todos.ts` | CREATE | Five typed API functions |
| `frontend/src/main.tsx` | REPLACE | Add QueryClientProvider |
| `frontend/src/App.tsx` | REPLACE | Remove Vite boilerplate, minimal shell |
| `frontend/package.json` | UPDATE | `axios`, `@tanstack/react-query` added |
| `frontend/src/App.css` | DELETE | Vite template file, not needed |
| `frontend/src/assets/react.svg` | DELETE | Vite template asset, not needed |

### Project Structure After This Story

```
frontend/src/
├── main.tsx          ← QueryClientProvider added
├── App.tsx           ← Minimal shell (no Vite boilerplate)
├── index.css         ← Keep (global resets, populated in Story 2.7)
├── vite-env.d.ts     ← Keep (Vite type declarations)
├── api/
│   ├── client.ts     ← NEW: single Axios instance
│   └── todos.ts      ← NEW: five API functions
└── types/
    └── todo.ts       ← NEW: Todo, CreateTodoPayload, UpdateTodoPayload
```

`src/hooks/` and `src/components/` directories do NOT exist yet — they start appearing in Story 2.3.

### References

- Architecture spec — single Axios instance rule (`src/api/client.ts`, baseURL from VITE_API_URL): [Source: _bmad-output/planning-artifacts/architecture.md#Frontend Architecture]
- Architecture spec — enforcement rules (single Axios instance, TanStack Query owns server state): [Source: _bmad-output/planning-artifacts/architecture.md#Enforcement]
- Architecture spec — JSON field naming (`snake_case` throughout, no transform): [Source: _bmad-output/planning-artifacts/architecture.md#Naming Patterns]
- Architecture spec — TanStack Query (`staleTime`, optimistic update pattern): [Source: _bmad-output/planning-artifacts/architecture.md#Communication Patterns]
- Architecture spec — frontend file structure: [Source: _bmad-output/planning-artifacts/architecture.md#Complete Project Directory Structure]
- Epics file — AR-5 (TanStack Query, three-handler optimistic pattern): [Source: _bmad-output/planning-artifacts/epics.md#Additional Requirements]
- Epics file — AR-7 (single Axios instance in `src/api/client.ts`): [Source: _bmad-output/planning-artifacts/epics.md#Additional Requirements]
- Epics file — Story 2.2 acceptance criteria: [Source: _bmad-output/planning-artifacts/epics.md#Story 2.2: Axios API Client & TanStack Query Setup]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

- **Frontend container not running / new deps not resolvable** — The compose setup mounts only `./frontend/src` and `./frontend/public`; `node_modules` is baked into the image. After `npm install` on the host, the running container couldn't resolve `axios`/`@tanstack/react-query`. Rebuilt the frontend image (`docker compose up frontend -d --build`); Vite re-optimized deps and served HTTP 200.
- **No `vite-env.d.ts`** — `import.meta.env` types resolve via `"types": ["vite/client"]` in `tsconfig.app.json`, so no separate `vite-env.d.ts` was needed.

### Completion Notes List

- Single Axios instance in `src/api/client.ts` (verified: exactly one `axios.create`, no direct `axios` imports elsewhere). Pass-through response interceptor establishes the hook point for future auth/error handling.
- `src/api/todos.ts` exports all five typed async functions, importing only `./client`. `deleteCompleted` uses Axios `params: { completed: true }` (no hardcoded query string).
- `src/types/todo.ts` uses `snake_case` (`created_at`) matching the API exactly — no camelCase transform layer.
- `main.tsx` wraps `<App/>` in `QueryClientProvider`; `staleTime: 0`, query `retry: 1`, mutation `retry: 0`; `ReactQueryDevtools` gated on `import.meta.env.DEV`.
- `App.tsx` reduced to a minimal `<main><h1>TodoApp</h1></main>` shell; deleted `src/App.css` and `src/assets/react.svg` (Vite template files).
- **Verification note:** the chrome-devtools MCP server isn't wired up in this environment, so the "browser console" check (AC #7) was done via dev-server module-graph checks instead — `tsc -b`, `npm run build`, and `npm run lint` all pass clean, and Vite transforms every module (`App.tsx`, `client.ts`, `todos.ts`) with HTTP 200 (Vite returns an error payload/overlay on compile failure). The heading renders and `VITE_API_URL` is correctly injected.

### File List

- `frontend/src/types/todo.ts` — CREATE: Todo, CreateTodoPayload, UpdateTodoPayload
- `frontend/src/api/client.ts` — CREATE: single Axios instance + response interceptor
- `frontend/src/api/todos.ts` — CREATE: five typed API functions
- `frontend/src/main.tsx` — REPLACE: add QueryClientProvider + ReactQueryDevtools
- `frontend/src/App.tsx` — REPLACE: minimal shell, Vite boilerplate removed
- `frontend/package.json` / `package-lock.json` — UPDATE: axios, @tanstack/react-query, @tanstack/react-query-devtools
- `frontend/src/App.css` — DELETE: Vite template file
- `frontend/src/assets/react.svg` — DELETE: Vite template asset

## Change Log

- 2026-06-01: Story 2.2 implemented — single Axios client, five typed API functions, snake_case types, TanStack Query provider wired into main.tsx; App.tsx reduced to minimal shell. tsc + eslint + build all clean; frontend container rebuilt and serving.
