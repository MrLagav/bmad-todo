import type { Page, APIRequestContext } from '@playwright/test'

export async function addTodo(page: Page, text: string) {
  await page.fill('[aria-label="New todo"]', text)
  await page.keyboard.press('Enter')
  // Wait for the optimistic update + API response
  await page.waitForResponse('**/todos')
}

export async function clearAllTodos(request: APIRequestContext) {
  const res = await request.get('http://localhost:8000/todos')
  const todos = await res.json()
  for (const todo of todos) {
    await request.delete(`http://localhost:8000/todos/${todo.id}`)
  }
}
