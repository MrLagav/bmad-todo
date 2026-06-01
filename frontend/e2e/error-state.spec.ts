import { test, expect } from '@playwright/test'

test('shows error state when API is unreachable', async ({ page }) => {
  await page.route('http://localhost:8000/**', (route) => route.abort())
  await page.goto('/')
  await expect(page.getByRole('alert')).toBeVisible()
})
