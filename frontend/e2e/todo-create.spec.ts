import { test, expect } from '@playwright/test'
import { addTodo, clearAllTodos } from './helpers'

test.beforeEach(async ({ request, page }) => {
  await clearAllTodos(request)
  await page.goto('/')
})

test('creates a todo and it appears in the list', async ({ page }) => {
  await addTodo(page, 'Buy milk')
  await expect(page.getByText('Buy milk')).toBeVisible()
})

test('todo persists after page refresh', async ({ page }) => {
  await addTodo(page, 'Persistent task')
  await page.reload()
  await expect(page.getByText('Persistent task')).toBeVisible()
})
