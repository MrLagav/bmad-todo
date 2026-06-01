import { test, expect } from '@playwright/test'
import { addTodo, clearAllTodos } from './helpers'

test.beforeEach(async ({ request, page }) => {
  await clearAllTodos(request)
  await page.goto('/')
})

test('deleting a todo removes it from the list', async ({ page }) => {
  await addTodo(page, 'Delete me')
  await page.click('[aria-label*="Delete \\"Delete me\\""]')
  await expect(page.getByText('Delete me')).not.toBeVisible()
})
