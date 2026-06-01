import type { DragEndEvent } from '@dnd-kit/core'
import { arrayMove } from '@dnd-kit/sortable'
import { useQueryClient } from '@tanstack/react-query'
import { updateTodo } from '../api/todos'
import type { Todo } from '../types/todo'

export function useDragReorder() {
  const queryClient = useQueryClient()

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const todos = queryClient.getQueryData<Todo[]>(['todos']) ?? []
    const oldIndex = todos.findIndex((t) => t.id === active.id)
    const newIndex = todos.findIndex((t) => t.id === over.id)

    if (oldIndex === -1 || newIndex === -1) return

    const snapshot = [...todos]

    // Optimistically reorder and assign sequential order values
    const reordered = arrayMove(todos, oldIndex, newIndex)
    queryClient.setQueryData<Todo[]>(['todos'], reordered)

    // Persist all items whose order actually changed so the DB sort stays unambiguous.
    // Patching only the moved item leaves other items with stale order values,
    // causing ambiguous sorts on the next GET (bottom-to-top drags broken).
    const patches = reordered
      .map((t, i) => ({ todo: t, newOrder: i }))
      .filter(({ todo, newOrder }) => todo.order !== newOrder)
      .map(({ todo, newOrder }) => updateTodo(todo.id, { order: newOrder }))

    try {
      await Promise.all(patches)
    } catch {
      queryClient.setQueryData(['todos'], snapshot)
    } finally {
      queryClient.invalidateQueries({ queryKey: ['todos'] })
    }
  }

  return { handleDragEnd }
}
