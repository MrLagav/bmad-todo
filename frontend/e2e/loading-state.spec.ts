import { test, expect } from '@playwright/test'

test('shows loading spinner on initial page load', async ({ page }) => {
  // Slow down the API response to catch the loading state
  await page.route('http://localhost:8000/todos', async (route) => {
    await new Promise<void>((resolve) => setTimeout(resolve, 500))
    await route.continue()
  })
  await page.goto('/')
  await expect(page.getByRole('status')).toBeVisible()
  await expect(page.getByRole('status')).not.toBeVisible({ timeout: 5000 })
})
