export interface Todo {
  id: string // UUID from backend, received as string
  text: string
  completed: boolean
  order: number
  created_at: string // ISO 8601 — e.g. "2026-05-29T10:00:00.000Z"
}

export interface CreateTodoPayload {
  text: string
}

export interface UpdateTodoPayload {
  text?: string
  completed?: boolean
  order?: number
}
