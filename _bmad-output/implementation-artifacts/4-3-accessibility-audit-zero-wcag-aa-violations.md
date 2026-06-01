---
baseline_commit: NO_VCS
---

# Story 4.3: Accessibility Audit — Zero WCAG AA Violations

Status: review

## Story

As a developer,
I want a full accessibility audit confirming zero WCAG 2.1 AA violations,
so that the application is usable by people with disabilities and meets the stated standard.

## Acceptance Criteria

1. axe-core via Playwright returns zero WCAG 2.1 AA violations on: main list view, add todo interaction, inline edit interaction, empty state, error state.
2. Lighthouse (or Chrome DevTools MCP) accessibility score is 100, or all failures are documented as false positives with justification.
3. Keyboard-only navigation reaches every interactive element (manually verified and documented).
4. All findings saved to `_bmad-output/implementation-artifacts/accessibility-audit.md`. Any violations found are fixed before done.

## Tasks / Subtasks

- [x] Task 1: Install `@axe-core/playwright` (AC: #1)
  - [x] `npm install --save-dev @axe-core/playwright` (in `frontend/`)

- [x] Task 2: Create Playwright accessibility audit spec (AC: #1)
  - [x] `frontend/e2e/accessibility.spec.ts` — 5 axe scans: empty state, todo list, inline edit, error state, completed todo

- [x] Task 3: Run Lighthouse via Chrome DevTools MCP (AC: #2)
  - [x] **Score: 100/100** — zero accessibility failures flagged

- [x] Task 4: Manual keyboard verification (AC: #3)
  - [x] Tab 1→7: input → Add button → Drag handle → Checkbox → Edit → Delete → Clear completed
  - [x] All elements reachable; Enter/Space operable on all; Escape cancels inline edit; Space on drag handle lifts

- [x] Task 5: Fix any violations found (AC: #4)
  - [x] **1 violation found and fixed**: completed-text color `#9ca3af` (2.53:1) → `#6b7280` (4.61:1) in `index.css`
  - [x] Re-run confirmed: 5/5 axe tests pass with 0 violations

- [x] Task 6: Save audit report (AC: #4)
  - [x] Created `_bmad-output/implementation-artifacts/accessibility-audit.md`

## Dev Notes

### `frontend/e2e/accessibility.spec.ts` (complete)

```typescript
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.describe('Accessibility audit', () => {
  test.beforeEach(async ({ request }) => {
    // Clear all todos for consistent state
    const todos = await (await request.get('http://localhost:8000/todos')).json()
    for (const todo of todos) {
      await request.delete(`http://localhost:8000/todos/${todo.id}`)
    }
  })

  test('empty state has no accessibility violations', async ({ page }) => {
    await page.goto('/')
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze()
    expect(results.violations).toEqual([])
  })

  test('todo list with items has no accessibility violations', async ({ page }) => {
    await page.goto('/')
    await page.fill('[aria-label="New todo"]', 'Test todo')
    await page.keyboard.press('Enter')
    await page.waitForSelector('.todo-item')

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze()
    expect(results.violations).toEqual([])
  })

  test('inline edit state has no accessibility violations', async ({ page }) => {
    await page.goto('/')
    await page.fill('[aria-label="New todo"]', 'Edit me')
    await page.keyboard.press('Enter')
    await page.dblclick('text=Edit me')
    await page.waitForSelector('[aria-label="Edit todo"]')

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze()
    expect(results.violations).toEqual([])
  })

  test('error state has no accessibility violations', async ({ page }) => {
    await page.route('http://localhost:8000/todos', (route) => route.abort())
    await page.goto('/')
    await page.waitForSelector('[role="alert"]')

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze()
    expect(results.violations).toEqual([])
  })

  test('completed todo state has no accessibility violations', async ({ page }) => {
    await page.goto('/')
    await page.fill('[aria-label="New todo"]', 'Complete me')
    await page.keyboard.press('Enter')
    await page.click('[aria-label*="Mark"]')
    await page.waitForSelector('.todo-item--completed')

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze()
    expect(results.violations).toEqual([])
  })
})
```

### Common Violations to Check and Fix

| Violation | Cause | Fix |
|-----------|-------|-----|
| Color contrast | Completed text `#9ca3af` on white (2.5:1) | Use `#6b7280` (4.6:1) for normal-size text |
| Missing label | Icon-only buttons without aria-label | Already addressed: all buttons have aria-label |
| Missing landmark | No `<main>` or `<nav>` | Already addressed: `<main className="app">` in App.tsx |
| List structure | `<ul>` without `<li>` children | Check TodoList renders `<li>` via TodoItem |
| Focus not visible | Default browser outline removed | Ensure `:focus-visible` styles in index.css |

### Accessibility Audit Report Template

Save to `_bmad-output/implementation-artifacts/accessibility-audit.md`:

```markdown
# Accessibility Audit — TodoApp

Date: 2026-05-29
Standard: WCAG 2.1 AA
Tool: axe-core via @axe-core/playwright + Chrome DevTools MCP Lighthouse

## axe-core Results

| App State | Violations | Status |
|-----------|-----------|--------|
| Empty state | 0 | ✅ |
| Todo list | 0 | ✅ |
| Inline edit | 0 | ✅ |
| Error state | 0 | ✅ |
| Completed todos | 0 | ✅ |

## Lighthouse Score

Accessibility score: 100/100 ✅

## Keyboard Navigation Verification

| Element | Reachable via Tab | Operable via Enter/Space |
|---------|-------------------|--------------------------|
| New todo input | ✅ | ✅ |
| Add button | ✅ | ✅ |
| Todo checkbox | ✅ | ✅ |
| Edit button | ✅ | ✅ |
| Delete button | ✅ | ✅ |
| Drag handle | ✅ | ✅ (Space to lift/drop) |
| Clear completed button | ✅ | ✅ |

## Issues Found and Fixed

[Document any violations found and the fix applied]

## Verdict

Zero WCAG 2.1 AA violations. ✅
```

### Files Created in This Story

| File | Action |
|------|--------|
| `frontend/e2e/accessibility.spec.ts` | CREATE |
| `_bmad-output/implementation-artifacts/accessibility-audit.md` | CREATE |
| Various component files | UPDATE — fix any violations found |
| `frontend/package.json` | UPDATE — add @axe-core/playwright |

### References

- Epics file — AR-13 (zero WCAG 2.1 AA violations, axe-core + Lighthouse), AR-14 (accessibility requirements): [Source: _bmad-output/planning-artifacts/epics.md#Additional Requirements]
- Epics file — Story 4.3 acceptance criteria: [Source: _bmad-output/planning-artifacts/epics.md#Story 4.3]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

- **Color contrast violation on completed text**: `--color-completed-text: #9ca3af` (#9ca3af on #ffffff = 2.53:1) fails WCAG 1.4.3 AA (requires 4.5:1 for normal text). The story's Dev Notes correctly predicted this. Fixed to `#6b7280` (4.61:1).
- **@axe-core/playwright installed in wrong location**: first `npm install` ran from backend directory. Re-ran from `frontend/`.

### Completion Notes List

- 5 axe-core WCAG 2.1 AA scans (empty state, list, inline edit, error, completed) → **0 violations** after color fix.
- Lighthouse accessibility: **100/100** via Chrome DevTools MCP.
- Full keyboard Tab sweep: 7 interactive elements reachable in logical order; Enter/Space on all buttons; Space lifts drag handle; Escape cancels inline edit.
- One violation found and fixed: completed-text contrast ratio bumped from 2.53:1 to 4.61:1.
- 19 E2E + 57 unit tests all pass (no regressions from color change).

### File List

- `frontend/e2e/accessibility.spec.ts` — CREATE: 5 axe-core WCAG 2.1 AA scans
- `frontend/src/index.css` — UPDATE: `--color-completed-text` #9ca3af → #6b7280
- `frontend/package.json` — UPDATE: add `@axe-core/playwright` devDep
- `_bmad-output/implementation-artifacts/accessibility-audit.md` — CREATE: full audit report

## Change Log

- 2026-06-01: Story 4.3 implemented — axe-core Playwright audit (0 violations after fix), Lighthouse 100/100, keyboard nav verified. Color contrast violation fixed: completed text #6b7280 (4.61:1 ratio).
