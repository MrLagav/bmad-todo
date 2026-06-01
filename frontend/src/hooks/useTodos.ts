import { useQuery } from '@tanstack/react-query'
import { getTodos } from '../api/todos'
import type { Todo } from '../types/todo'

export function useTodos() {
  const { data, isLoading, error } = useQuery<Todo[]>({
    queryKey: ['todos'],
    queryFn: getTodos,
  })

  return {
    todos: data ?? [],
    isLoading,
    error,
  }
}
