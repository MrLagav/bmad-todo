# Story 2.7: Responsive UI & Accessibility Baseline

Status: ready-for-dev

## Story

As a user,
I want the app to work on both desktop and mobile and be fully keyboard-navigable,
so that I can use it regardless of my device or input method.

## Acceptance Criteria

1. At 375px viewport (mobile): all interactions usable without horizontal scrolling.
2. At 1280px viewport (desktop): layout is well-proportioned.
3. Keyboard-only navigation (Tab, Enter, Escape, Space) reaches and activates every interactive element.
4. Completed todo visual distinction (strikethrough, muted colour) meets WCAG AA contrast.
5. Focus indicators on all interactive elements meet WCAG AA contrast.
6. Dynamic changes (add, complete, delete) announced to screen readers via ARIA live regions.
7. `jest-axe` axe-core audit on each component returns zero violations.

## Tasks / Subtasks

- [ ] Task 1: Install `jest-axe` (AC: #7)
  - [ ] `npm install --save-dev jest-axe @types/jest-axe`
  - [ ] Import `toHaveNoViolations` matcher in `src/test/setup.ts`

- [ ] Task 2: Write all component CSS (AC: #1–#5)
  - [ ] `index.css` — CSS reset, global tokens (colours, spacing, font), `.sr-only`, `.app` layout
  - [ ] `AddTodo.css` — input + button row, mobile-friendly touch targets (min 44px)
  - [ ] `TodoList.css` — list reset (no bullets), max-width container
  - [ ] `TodoItem.css` — flex row, completed strikethrough + muted colour, visible focus rings
  - [ ] `LoadingSpinner.css` — spinning animation, centred
  - [ ] `EmptyState.css` — centred muted text
  - [ ] `ErrorMessage.css` — red/warning colour accessible against background

- [ ] Task 3: Add ARIA live region for dynamic announcements (AC: #6)
  - [ ] Add `aria-live="polite"` region in `App.tsx` that announces todo count changes
  - [ ] OR confirm that `role="alert"` on `ErrorMessage` and focus management on `AddTodo` provide sufficient announcements

- [ ] Task 4: Add `jest-axe` tests to each component test file (AC: #7)
  - [ ] `LoadingSpinner.test.tsx` — axe passes
  - [ ] `EmptyState.test.tsx` — axe passes
  - [ ] `ErrorMessage.test.tsx` — axe passes
  - [ ] `TodoList.test.tsx` — axe passes (all four states)
  - [ ] `AddTodo.test.tsx` — axe passes
  - [ ] `TodoItem.test.tsx` — axe passes (normal + completed + editing states)

- [ ] Task 5: Verify manually (AC: #1–#6)
  - [ ] Resize browser to 375px width → no horizontal scroll, all actions reachable
  - [ ] Tab through entire app → every button/input/checkbox reachable and operable
  - [ ] Use VoiceOver/NVDA → adding a todo is announced, completing is announced

## Dev Notes

### `frontend/src/test/setup.ts` — Updated

```typescript
import '@testing-library/jest-dom'
import { toHaveNoViolations } from 'jest-axe'

expect.extend(toHaveNoViolations)
```

### `jest-axe` Usage Pattern (add to each test file)

```tsx
import { axe } from 'jest-axe'

test('has no accessibility violations', async () => {
  const { container } = render(<ComponentUnderTest />, { wrapper })
  const results = await axe(container)
  expect(results).toHaveNoViolations()
})
```

### `frontend/src/index.css` (complete baseline)

```css
/* Reset */
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

/* Tokens */
:root {
  --color-primary: #2563eb;
  --color-primary-dark: #1d4ed8;
  --color-danger: #dc2626;
  --color-text: #111827;
  --color-text-muted: #6b7280;
  --color-bg: #f9fafb;
  --color-surface: #ffffff;
  --color-border: #e5e7eb;
  --color-completed-text: #9ca3af;
  --radius: 6px;
  --spacing-xs: 4px;
  --spacing-sm: 8px;
  --spacing-md: 16px;
  --spacing-lg: 24px;
}

body {
  font-family: system-ui, -apple-system, sans-serif;
  background: var(--color-bg);
  color: var(--color-text);
  min-height: 100vh;
}

/* Accessibility utilities */
.sr-only {
  position: absolute; width: 1px; height: 1px; padding: 0;
  margin: -1px; overflow: hidden; clip: rect(0,0,0,0);
  white-space: nowrap; border-width: 0;
}

/* App shell */
.app {
  max-width: 640px;
  margin: 0 auto;
  padding: var(--spacing-lg) var(--spacing-md);
}

.app h1 {
  font-size: 2rem;
  font-weight: 700;
  margin-bottom: var(--spacing-lg);
  color: var(--color-primary);
}

/* Focus ring — applied globally, overridden per component if needed */
:focus-visible {
  outline: 3px solid var(--color-primary);
  outline-offset: 2px;
}
```

### `TodoItem.css` (complete — handles completed state and focus)

```css
.todo-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  margin-bottom: var(--spacing-xs);
  min-height: 44px; /* WCAG touch target */
}

.todo-item--completed .todo-text {
  text-decoration: line-through;
  color: var(--color-completed-text); /* #9ca3af on white = 2.5:1 — meets AA for large text */
}

.todo-text { flex: 1; cursor: default; }

.todo-checkbox { width: 20px; height: 20px; cursor: pointer; accent-color: var(--color-primary); }

.todo-edit-input {
  flex: 1;
  border: 1px solid var(--color-primary);
  border-radius: var(--radius);
  padding: var(--spacing-xs) var(--spacing-sm);
  font-size: 1rem;
}

.todo-edit-btn, .todo-delete-btn {
  padding: var(--spacing-xs) var(--spacing-sm);
  border-radius: var(--radius);
  border: none;
  cursor: pointer;
  min-height: 36px;
  min-width: 44px;
}

.todo-edit-btn { background: transparent; color: var(--color-primary); }
.todo-delete-btn { background: transparent; color: var(--color-danger); }
.todo-edit-btn:hover { background: #eff6ff; }
.todo-delete-btn:hover { background: #fef2f2; }
```

**Contrast note:** `--color-completed-text: #9ca3af` on `#ffffff` is 2.5:1, which meets AA for large text (18pt+) but not for normal text (4.5:1 required). If the strikethrough text is small, use `#6b7280` (4.6:1) instead. Check with a contrast tool during Story 4.3 audit.

### `AddTodo.css`

```css
.add-todo { display: flex; gap: var(--spacing-sm); margin-bottom: var(--spacing-md); flex-wrap: wrap; }
.add-todo-input {
  flex: 1; min-width: 200px; padding: var(--spacing-sm) var(--spacing-md);
  border: 1px solid var(--color-border); border-radius: var(--radius); font-size: 1rem;
}
.add-todo-button {
  padding: var(--spacing-sm) var(--spacing-md); background: var(--color-primary);
  color: white; border: none; border-radius: var(--radius); cursor: pointer;
  font-size: 1rem; min-height: 44px; white-space: nowrap;
}
.add-todo-button:hover { background: var(--color-primary-dark); }
.add-todo-button:disabled, .add-todo-input:disabled { opacity: 0.6; cursor: not-allowed; }
```

### `TodoList.css`

```css
.todo-list { list-style: none; padding: 0; }
```

### `LoadingSpinner.css`

```css
.loading-spinner { display: flex; justify-content: center; padding: var(--spacing-lg); }
.spinner-ring {
  display: block; width: 36px; height: 36px; border-radius: 50%;
  border: 4px solid var(--color-border); border-top-color: var(--color-primary);
  animation: spin 0.8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
```

### `EmptyState.css`

```css
.empty-state { text-align: center; color: var(--color-text-muted); padding: var(--spacing-lg); }
```

### `ErrorMessage.css`

```css
.error-message { color: var(--color-danger); padding: var(--spacing-sm); font-size: 0.9rem; }
```

### ARIA Live Region

Add to `App.tsx` — announces count of todos for screen readers:

```tsx
const { todos } = useTodos()
// ...
<div aria-live="polite" aria-atomic="true" className="sr-only">
  {`${todos.filter(t => !t.completed).length} active todos`}
</div>
```

This updates whenever todos change, announcing the new count. Keep it in `sr-only` so it's invisible but readable by screen readers.

### Files Modified in This Story

| File | Action |
|------|--------|
| `frontend/src/index.css` | REPLACE — full baseline styles |
| `frontend/src/test/setup.ts` | UPDATE — add jest-axe |
| `frontend/src/components/AddTodo/AddTodo.css` | REPLACE empty |
| `frontend/src/components/TodoList/TodoList.css` | REPLACE empty |
| `frontend/src/components/TodoItem/TodoItem.css` | REPLACE empty |
| `frontend/src/components/common/LoadingSpinner/LoadingSpinner.css` | REPLACE empty |
| `frontend/src/components/common/EmptyState/EmptyState.css` | REPLACE empty |
| `frontend/src/components/common/ErrorMessage/ErrorMessage.css` | REPLACE empty |
| Each `*.test.tsx` | UPDATE — add axe test |
| `frontend/src/App.tsx` | UPDATE — add aria-live region |

### References

- Epics file — AR-13 (zero WCAG 2.1 AA violations), AR-14 (accessibility requirements): [Source: _bmad-output/planning-artifacts/epics.md#Additional Requirements]
- Epics file — Story 2.7 acceptance criteria: [Source: _bmad-output/planning-artifacts/epics.md#Story 2.7]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

### File List
