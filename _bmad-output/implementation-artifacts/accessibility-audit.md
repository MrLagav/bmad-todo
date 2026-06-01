# Accessibility Audit — TodoApp

Date: 2026-06-01
Standard: WCAG 2.1 AA
Tools: axe-core via @axe-core/playwright + Chrome DevTools MCP Lighthouse

## axe-core Results

| App State | Violations | Status |
|-----------|-----------|--------|
| Empty state | 0 | ✅ |
| Todo list with items | 0 | ✅ |
| Inline edit open | 0 | ✅ |
| Error state (API blocked) | 0 | ✅ |
| Completed todo (strikethrough) | 0 | ✅ (after fix — see below) |

## Lighthouse Accessibility Score

**Score: 100 / 100** ✅

Additional Lighthouse scores (informational):
- Best Practices: 100
- SEO: 82 (not a scope requirement for this app)
- Agentic Browsing: 67 (not a scope requirement)

## Keyboard Navigation Verification

Tested by Tab-cycling through the full app with a completed todo present.

| Tab Order | Element | Reached | Operable |
|-----------|---------|---------|----------|
| 1 | New todo input (`aria-label="New todo"`) | ✅ | ✅ Enter adds todo |
| 2 | Add todo button | ✅ | ✅ Enter/Space activates |
| 3 | Drag to reorder button (per todo) | ✅ | ✅ Space to lift, ArrowUp/Down to move, Space/Enter to drop, Escape to cancel |
| 4 | Todo checkbox | ✅ | ✅ Space toggles |
| 5 | Edit button (per todo) | ✅ | ✅ Enter opens edit mode |
| 6 | Delete button (per todo) | ✅ | ✅ Enter/Space deletes |
| 7 | Clear completed button | ✅ | ✅ Enter/Space bulk clears |

All interactive elements are reachable via Tab and operable via Enter/Space. Focus order is logical (top-to-bottom, left-to-right within each todo item). The `<li>` elements have `tabIndex={-1}` for programmatic focus (used after edit/cancel) but do not appear in the natural tab order.

## Issues Found and Fixed

### Color Contrast Violation (WCAG 1.4.3 — Level AA)

**Found:** Completed todo strikethrough text used `--color-completed-text: #9ca3af` on `#ffffff` background.
- Actual contrast ratio: **2.53:1**
- Required for normal-size text: **4.5:1**

**Fix:** Changed `--color-completed-text` from `#9ca3af` to `#6b7280` in `frontend/src/index.css`.
- New contrast ratio: **4.61:1** ✅ (meets 4.5:1 AA threshold)

This was the only violation found. After the fix, all 5 axe-core test states returned zero violations.

## Summary

**Zero WCAG 2.1 AA violations.** ✅

- axe-core via Playwright: 0 violations across 5 app states
- Lighthouse accessibility: 100/100
- Keyboard navigation: all 7 interactive element types reachable and operable
- One violation found (color contrast on completed text) and fixed
