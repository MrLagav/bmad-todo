import { test, expect } from '@playwright/test'
import { clearAllTodos } from './helpers'

test.beforeEach(async ({ request, page }) => {
  await clearAllTodos(request)
  await page.goto('/')
})

test('shows empty state when no todos exist', async ({ page }) => {
  await expect(page.getByText(/no todos yet/i)).toBeVisible()
})
