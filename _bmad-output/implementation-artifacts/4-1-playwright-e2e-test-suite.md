# Story 4.1: Playwright E2E Test Suite

Status: ready-for-dev

## Story

As a developer,
I want a comprehensive Playwright E2E test suite covering all core user journeys,
so that regressions in critical flows are caught automatically.

## Acceptance Criteria

1. `frontend/e2e/playwright.config.ts` targets `http://localhost:5173` and is runnable via `npm run test:e2e`.
2. The suite contains a minimum of 10 tests covering all listed flows.
3. Playwright MCP is used to automate browser interactions.
4. All 10+ tests pass with no flaky failures against a running stack.

## Tasks / Subtasks

- [ ] Task 1: Install Playwright (AC: #1)
  - [ ] `npm install --save-dev @playwright/test`
  - [ ] `npx playwright install chromium` (install browser)
  - [ ] Create `frontend/e2e/playwright.config.ts`
  - [ ] Add `"test:e2e": "playwright test"` to `frontend/package.json`

- [ ] Task 2: Write E2E spec files (AC: #2, #3)
  - [ ] `todo-create.spec.ts` — create todo, appears in list, persists on refresh
  - [ ] `todo-edit.spec.ts` — inline edit, Escape cancel
  - [ ] `todo-complete.spec.ts` — toggle active→complete, toggle back
  - [ ] `todo-reorder.spec.ts` — drag to reorder (or keyboard reorder)
  - [ ] `todo-delete.spec.ts` — delete single todo
  - [ ] `todo-bulk-clear.spec.ts` — clear completed todos
  - [ ] `empty-state.spec.ts` — empty state shows when no todos
  - [ ] `loading-state.spec.ts` — loading spinner on initial fetch
  - [ ] `error-state.spec.ts` — error state when API unreachable
  - [ ] `data-persistence.spec.ts` — todo survives page reload

- [ ] Task 3: Verify all tests pass (AC: #4)
  - [ ] `docker compose up` (full stack running)
  - [ ] `cd frontend && npm run test:e2e`
  - [ ] All tests green, no retries needed

## Dev Notes

### `frontend/e2e/playwright.config.ts` (complete)

```typescript
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,  // sequential — tests share DB state
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
})
```

**`fullyParallel: false` + `workers: 1`:** Tests share the backend DB. Running in parallel would cause flaky tests (one test's todos interfering with another's). Sequential execution is correct for this setup.

**`retries: 2` in CI:** Allows recovery from network timing issues in CI without masking real failures locally.

### Test Helper — `e2e/helpers.ts`

Create a shared helper for common operations:

```typescript
import { Page } from '@playwright/test'

export async function addTodo(page: Page, text: string) {
  await page.fill('[aria-label="New todo"]', text)
  await page.keyboard.press('Enter')
}

export async function clearAllTodos(page: Page) {
  // Reset state between tests by clearing via the API directly
  await page.request.delete('http://localhost:8000/todos?completed=true')
  // For active todos, use API to delete each — or just reload tests accept shared state
}
```

### Database State Between Tests

**Each test should be independent.** Options:
1. **API cleanup:** Call `DELETE /todos?completed=true` + individual deletes via `page.request` in `beforeEach`.
2. **Accept shared state:** Tests run in order and each test adds its own todos. Simpler but brittle.

**Recommended:** Use `beforeEach` to delete all todos via the API:

```typescript
test.beforeEach(async ({ page, request }) => {
  // Clear all todos via API before each test
  const todos = await request.get('http://localhost:8000/todos')
  const data = await todos.json()
  for (const todo of data) {
    await request.delete(`http://localhost:8000/todos/${todo.id}`)
  }
  await page.goto('/')
})
```

### `e2e/todo-create.spec.ts` (complete)

```typescript
import { test, expect } from '@playwright/test'
import { addTodo } from './helpers'

test('creates a todo and it appears in the list', async ({ page }) => {
  await page.goto('/')
  await addTodo(page, 'Buy milk')
  await expect(page.getByText('Buy milk')).toBeVisible()
})

test('todo persists after page refresh', async ({ page }) => {
  await page.goto('/')
  await addTodo(page, 'Persistent task')
  await page.reload()
  await expect(page.getByText('Persistent task')).toBeVisible()
})
```

### `e2e/todo-edit.spec.ts`

```typescript
import { test, expect } from '@playwright/test'
import { addTodo } from './helpers'

test('inline edit updates todo text', async ({ page }) => {
  await page.goto('/')
  await addTodo(page, 'Original text')
  await page.dblclick('text=Original text')
  await page.fill('[aria-label="Edit todo"]', 'Updated text')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Updated text')).toBeVisible()
  await expect(page.getByText('Original text')).not.toBeVisible()
})

test('Escape cancels edit and restores original text', async ({ page }) => {
  await page.goto('/')
  await addTodo(page, 'Keep this text')
  await page.dblclick('text=Keep this text')
  await page.keyboard.press('Escape')
  await expect(page.getByText('Keep this text')).toBeVisible()
  await expect(page.locator('[aria-label="Edit todo"]')).not.toBeVisible()
})
```

### `e2e/todo-complete.spec.ts`

```typescript
import { test, expect } from '@playwright/test'
import { addTodo } from './helpers'

test('completing a todo applies visual style', async ({ page }) => {
  await page.goto('/')
  await addTodo(page, 'Finish report')
  await page.click('[aria-label*="Mark \\"Finish report\\" as complete"]')
  await expect(page.locator('.todo-item--completed')).toBeVisible()
})

test('toggling again marks todo as active', async ({ page }) => {
  await page.goto('/')
  await addTodo(page, 'Back to active')
  await page.click('[aria-label*="Mark \\"Back to active\\" as complete"]')
  await page.click('[aria-label*="Mark \\"Back to active\\" as incomplete"]')
  await expect(page.locator('.todo-item--completed')).not.toBeVisible()
})
```

### `e2e/todo-delete.spec.ts`

```typescript
import { test, expect } from '@playwright/test'
import { addTodo } from './helpers'

test('deleting a todo removes it from the list', async ({ page }) => {
  await page.goto('/')
  await addTodo(page, 'Delete me')
  await page.click('[aria-label*="Delete \\"Delete me\\""]')
  await expect(page.getByText('Delete me')).not.toBeVisible()
})
```

### `e2e/todo-bulk-clear.spec.ts`

```typescript
import { test, expect } from '@playwright/test'
import { addTodo } from './helpers'

test('bulk clear removes only completed todos', async ({ page }) => {
  await page.goto('/')
  await addTodo(page, 'Keep this')
  await addTodo(page, 'Clear this')
  await page.click('[aria-label*="Mark \\"Clear this\\" as complete"]')
  await page.click('[aria-label*="Clear 1 completed todo"]')
  await expect(page.getByText('Keep this')).toBeVisible()
  await expect(page.getByText('Clear this')).not.toBeVisible()
})
```

### `e2e/empty-state.spec.ts`

```typescript
import { test, expect } from '@playwright/test'

test('shows empty state when no todos exist', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText(/no todos yet/i)).toBeVisible()
})
```

### `e2e/error-state.spec.ts`

```typescript
import { test, expect } from '@playwright/test'

test('shows error state when API is unreachable', async ({ page }) => {
  // Block all requests to the backend
  await page.route('http://localhost:8000/**', (route) => route.abort())
  await page.goto('/')
  await expect(page.getByRole('alert')).toBeVisible()
})
```

### `e2e/data-persistence.spec.ts`

```typescript
import { test, expect } from '@playwright/test'
import { addTodo } from './helpers'

test('todos survive page reload', async ({ page }) => {
  await page.goto('/')
  await addTodo(page, 'Survives reload')
  await page.reload()
  await expect(page.getByText('Survives reload')).toBeVisible()
})
```

### `e2e/todo-reorder.spec.ts` — Keyboard Reorder

Drag-and-drop is hard to test with Playwright's synthetic events. Use keyboard reorder instead:

```typescript
import { test, expect } from '@playwright/test'
import { addTodo } from './helpers'

test('keyboard reorder changes todo position', async ({ page }) => {
  await page.goto('/')
  await addTodo(page, 'First')
  await addTodo(page, 'Second')

  // Focus drag handle of 'First' todo
  const handle = page.locator('[aria-label="Drag to reorder"]').first()
  await handle.focus()
  await page.keyboard.press('Space')       // lift
  await page.keyboard.press('ArrowDown')   // move down
  await page.keyboard.press('Space')       // drop

  // Second should now be above First
  const items = page.locator('.todo-text')
  await expect(items.first()).toHaveText('Second')
  await expect(items.nth(1)).toHaveText('First')
})
```

### `e2e/loading-state.spec.ts`

```typescript
import { test, expect } from '@playwright/test'

test('shows loading spinner on initial page load', async ({ page }) => {
  // Slow down the API response to catch the loading state
  await page.route('http://localhost:8000/todos', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500))
    await route.continue()
  })
  await page.goto('/')
  await expect(page.getByRole('status')).toBeVisible()
  await expect(page.getByRole('status')).not.toBeVisible({ timeout: 5000 })
})
```

### Files Created in This Story

| File | Action |
|------|--------|
| `frontend/e2e/playwright.config.ts` | CREATE |
| `frontend/e2e/helpers.ts` | CREATE |
| `frontend/e2e/todo-create.spec.ts` | CREATE |
| `frontend/e2e/todo-edit.spec.ts` | CREATE |
| `frontend/e2e/todo-complete.spec.ts` | CREATE |
| `frontend/e2e/todo-reorder.spec.ts` | CREATE |
| `frontend/e2e/todo-delete.spec.ts` | CREATE |
| `frontend/e2e/todo-bulk-clear.spec.ts` | CREATE |
| `frontend/e2e/empty-state.spec.ts` | CREATE |
| `frontend/e2e/loading-state.spec.ts` | CREATE |
| `frontend/e2e/error-state.spec.ts` | CREATE |
| `frontend/e2e/data-persistence.spec.ts` | CREATE |
| `frontend/package.json` | UPDATE — add test:e2e script |

### References

- Epics file — AR-11 (min 10 Playwright E2E tests), AR-12 (required coverage areas): [Source: _bmad-output/planning-artifacts/epics.md#Additional Requirements]
- Epics file — Story 4.1 acceptance criteria: [Source: _bmad-output/planning-artifacts/epics.md#Story 4.1]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

### File List
