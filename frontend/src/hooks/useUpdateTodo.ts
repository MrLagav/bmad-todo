import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateTodo } from '../api/todos'
import type { Todo, UpdateTodoPayload } from '../types/todo'

export function useUpdateTodo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateTodoPayload }) =>
      updateTodo(id, payload),

    onMutate: async ({ id, payload }) => {
      await queryClient.cancelQueries({ queryKey: ['todos'] })
      const snapshot = queryClient.getQueryData<Todo[]>(['todos']) ?? []

      queryClient.setQueryData<Todo[]>(['todos'], (old) =>
        (old ?? []).map((t) => (t.id === id ? { ...t, ...payload } : t)),
      )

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
