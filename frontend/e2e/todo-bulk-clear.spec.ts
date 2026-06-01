import { test, expect } from '@playwright/test'
import { addTodo, clearAllTodos } from './helpers'

test.beforeEach(async ({ request, page }) => {
  await clearAllTodos(request)
  await page.goto('/')
})

test('bulk clear removes only completed todos', async ({ page }) => {
  await addTodo(page, 'Keep this')
  await addTodo(page, 'Clear this')
  await page.click('[aria-label*="Mark \\"Clear this\\" as complete"]')
  await page.click('[aria-label*="Clear 1 completed todo"]')
  await expect(page.getByText('Keep this')).toBeVisible()
  await expect(page.getByText('Clear this')).not.toBeVisible()
})
