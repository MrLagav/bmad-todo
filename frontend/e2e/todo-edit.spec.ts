import { test, expect } from '@playwright/test'
import { addTodo, clearAllTodos } from './helpers'

test.beforeEach(async ({ request, page }) => {
  await clearAllTodos(request)
  await page.goto('/')
})

test('inline edit updates todo text', async ({ page }) => {
  await addTodo(page, 'Original text')
  await page.dblclick('text=Original text')
  const editInput = page.getByLabel('Edit todo')
  await editInput.fill('Updated text')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Updated text')).toBeVisible()
  await expect(page.getByText('Original text')).not.toBeVisible()
})

test('Escape cancels edit and restores original text', async ({ page }) => {
  await addTodo(page, 'Keep this text')
  await page.dblclick('text=Keep this text')
  await page.keyboard.press('Escape')
  await expect(page.getByText('Keep this text')).toBeVisible()
  await expect(page.getByLabel('Edit todo')).not.toBeVisible()
})
