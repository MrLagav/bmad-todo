import type { CreateTodoPayload, Todo, UpdateTodoPayload } from '../types/todo'
import apiClient from './client'

export const getTodos = async (): Promise<Todo[]> => {
  const { data } = await apiClient.get<Todo[]>('/todos')
  return data
}

export const createTodo = async (payload: CreateTodoPayload): Promise<Todo> => {
  const { data } = await apiClient.post<Todo>('/todos', payload)
  return data
}

export const updateTodo = async (
  id: string,
  payload: UpdateTodoPayload,
): Promise<Todo> => {
  const { data } = await apiClient.patch<Todo>(`/todos/${id}`, payload)
  return data
}

export const deleteTodo = async (id: string): Promise<void> => {
  await apiClient.delete(`/todos/${id}`)
}

export const deleteCompleted = async (): Promise<void> => {
  await apiClient.delete('/todos', { params: { completed: true } })
}
