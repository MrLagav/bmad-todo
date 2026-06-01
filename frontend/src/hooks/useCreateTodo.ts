import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createTodo } from '../api/todos'
import type { CreateTodoPayload, Todo } from '../types/todo'

export function useCreateTodo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: CreateTodoPayload) => createTodo(payload),

    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: ['todos'] })
      const snapshot = queryClient.getQueryData<Todo[]>(['todos']) ?? []

      const optimisticTodo: Todo = {
        id: `temp-${Date.now()}`,
        text: payload.text,
        completed: false,
        order: snapshot.length,
        created_at: new Date().toISOString(),
      }

      queryClient.setQueryData<Todo[]>(['todos'], [...snapshot, optimisticTodo])
      return { snapshot }
    },

    onError: (_err, _vars, context) => {
      if (context?.snapshot) {
        queryClient.setQueryData(['todos'], context.snapshot)
      }
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['todos'] })
    },
  })
}
