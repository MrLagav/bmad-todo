import { test, expect } from '@playwright/test'
import { addTodo, clearAllTodos } from './helpers'

test.beforeEach(async ({ request, page }) => {
  await clearAllTodos(request)
  await page.goto('/')
})

test('completing a todo applies completed visual style', async ({ page }) => {
  await addTodo(page, 'Finish report')
  await page.click('[aria-label*="Mark \\"Finish report\\" as complete"]')
  await expect(page.locator('.todo-item--completed')).toBeVisible()
})

test('toggling again marks todo as active', async ({ page }) => {
  await addTodo(page, 'Back to active')
  await page.click('[aria-label*="Mark \\"Back to active\\" as complete"]')
  await page.click('[aria-label*="Mark \\"Back to active\\" as incomplete"]')
  await expect(page.locator('.todo-item--completed')).not.toBeVisible()
})
