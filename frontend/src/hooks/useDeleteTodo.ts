import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteTodo } from '../api/todos'
import type { Todo } from '../types/todo'

export function useDeleteTodo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteTodo(id),

    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['todos'] })
      const snapshot = queryClient.getQueryData<Todo[]>(['todos']) ?? []

      queryClient.setQueryData<Todo[]>(['todos'], (old) =>
        (old ?? []).filter((t) => t.id !== id),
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
