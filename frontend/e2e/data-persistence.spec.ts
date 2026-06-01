import { test, expect } from '@playwright/test'
import { addTodo, clearAllTodos } from './helpers'

test.beforeEach(async ({ request, page }) => {
  await clearAllTodos(request)
  await page.goto('/')
})

test('todos survive page reload', async ({ page }) => {
  await addTodo(page, 'Survives reload')
  await page.reload()
  await expect(page.getByText('Survives reload')).toBeVisible()
})
