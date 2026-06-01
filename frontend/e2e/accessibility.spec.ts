import AxeBuilder from '@axe-core/playwright'
import { test, expect } from '@playwright/test'

test.describe('Accessibility audit', () => {
  test.beforeEach(async ({ request }) => {
    const todos = await (await request.get('http://localhost:8000/todos')).json()
    for (const todo of todos) {
      await request.delete(`http://localhost:8000/todos/${todo.id}`)
    }
  })

  test('empty state has no accessibility violations', async ({ page }) => {
    await page.goto('/')
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze()
    expect(results.violations).toEqual([])
  })

  test('todo list with items has no accessibility violations', async ({ page }) => {
    await page.goto('/')
    await page.fill('[aria-label="New todo"]', 'Test todo')
    await page.keyboard.press('Enter')
    await page.waitForSelector('.todo-item')

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze()
    expect(results.violations).toEqual([])
  })

  test('inline edit state has no accessibility violations', async ({ page }) => {
    await page.goto('/')
    await page.fill('[aria-label="New todo"]', 'Edit me')
    await page.keyboard.press('Enter')
    await page.dblclick('text=Edit me')
    await page.waitForSelector('[aria-label="Edit todo"]')

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze()
    expect(results.violations).toEqual([])
  })

  test('error state has no accessibility violations', async ({ page }) => {
    await page.route('http://localhost:8000/todos', (route) => route.abort())
    await page.goto('/')
    await page.waitForSelector('[role="alert"]')

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze()
    expect(results.violations).toEqual([])
  })

  test('completed todo state has no accessibility violations', async ({ page }) => {
    await page.goto('/')
    await page.fill('[aria-label="New todo"]', 'Complete me')
    await page.keyboard.press('Enter')
    await page.click('[aria-label*="Mark"]')
    await page.waitForSelector('.todo-item--completed')

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze()
    expect(results.violations).toEqual([])
  })
})
