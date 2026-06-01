import { test, expect } from '@playwright/test'
import { addTodo, clearAllTodos } from './helpers'

test.beforeEach(async ({ request, page }) => {
  await clearAllTodos(request)
  await page.goto('/')
})

test('drag handles are visible and accessible for each todo', async ({ page }) => {
  await addTodo(page, 'First')
  await addTodo(page, 'Second')
  const handles = page.locator('[aria-label="Drag to reorder"]')
  await expect(handles).toHaveCount(2)
  // Verify each handle has the dnd-kit keyboard instructions via aria-describedby
  await expect(handles.first()).toHaveAttribute('aria-describedby', /Dnd/)
})

test('reorder via API is reflected in UI after reload', async ({ page, request }) => {
  await addTodo(page, 'First')
  await addTodo(page, 'Second')

  const todos = await (await request.get('http://localhost:8000/todos')).json()
  // Swap orders via API — simulates what drag-and-drop does
  await request.patch(`http://localhost:8000/todos/${todos[1].id}`, {
    data: { order: 0 },
    headers: { 'Content-Type': 'application/json' },
  })
  await request.patch(`http://localhost:8000/todos/${todos[0].id}`, {
    data: { order: 1 },
    headers: { 'Content-Type': 'application/json' },
  })

  await page.reload()

  const items = page.locator('.todo-text')
  await expect(items.first()).toHaveText('Second')
  await expect(items.nth(1)).toHaveText('First')
})
