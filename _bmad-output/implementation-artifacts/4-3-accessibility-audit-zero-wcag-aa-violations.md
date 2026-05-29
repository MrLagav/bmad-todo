# Story 4.3: Accessibility Audit — Zero WCAG AA Violations

Status: ready-for-dev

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

- [ ] Task 1: Install `@axe-core/playwright` (AC: #1)
  - [ ] `npm install --save-dev @axe-core/playwright`

- [ ] Task 2: Create Playwright accessibility audit spec (AC: #1)
  - [ ] `frontend/e2e/accessibility.spec.ts` — axe scan on each app state

- [ ] Task 3: Run Lighthouse via Chrome DevTools MCP (AC: #2)
  - [ ] Use Chrome DevTools MCP to run Lighthouse accessibility audit
  - [ ] Document score and any flagged items

- [ ] Task 4: Manual keyboard verification (AC: #3)
  - [ ] Tab through entire app, document every interactive element reached
  - [ ] Verify Enter/Space on all buttons; Escape on edit; checkbox with Space

- [ ] Task 5: Fix any violations found (AC: #4)

- [ ] Task 6: Save audit report (AC: #4)
  - [ ] Create `_bmad-output/implementation-artifacts/accessibility-audit.md`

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

### Completion Notes List

### File List
