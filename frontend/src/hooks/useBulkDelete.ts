import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteCompleted } from '../api/todos'
import type { Todo } from '../types/todo'

export function useBulkDelete() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteCompleted,

    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['todos'] })
      const snapshot = queryClient.getQueryData<Todo[]>(['todos']) ?? []

      queryClient.setQueryData<Todo[]>(['todos'], (old) =>
        (old ?? []).filter((t) => !t.completed),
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
