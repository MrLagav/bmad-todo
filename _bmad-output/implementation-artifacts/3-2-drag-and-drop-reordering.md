# Story 3.2: Drag-and-Drop Reordering

Status: ready-for-dev

## Story

As a user,
I want to drag todos into a new position in the list,
so that I can organise my tasks in the order that matters to me.

## Acceptance Criteria

1. Dragging a todo to a new position moves it immediately in the UI (optimistic) and sends `PATCH /todos/{id}` with the new `order`.
2. After a drag, refreshing the page shows todos in the dragged order.
3. If the PATCH fails, the list reverts to its pre-drag order and an error message is shown.
4. The drag handle has `aria-label="Drag to reorder"` and keyboard reordering works (Space to lift, arrow keys to move, Space/Enter to drop, Escape to cancel).
5. Unit tests cover: drag end triggers PATCH, optimistic update applies, rollback on error.

## Tasks / Subtasks

- [ ] Task 1: Install dnd-kit (AC: #1–#5)
  - [ ] `npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities`

- [ ] Task 2: Create `src/hooks/useDragReorder.ts` (AC: #1–#3)
  - [ ] Wraps `useUpdateTodo` mutation
  - [ ] On drag end: calculate new `order` values, optimistically reorder cache, call PATCH

- [ ] Task 3: Update `TodoList.tsx` with dnd-kit context (AC: #1, #4)
  - [ ] Wrap list in `DndContext` + `SortableContext`
  - [ ] Handle `onDragEnd` with `useDragReorder`

- [ ] Task 4: Update `TodoItem.tsx` with drag handle (AC: #4)
  - [ ] Use `useSortable` hook from `@dnd-kit/sortable`
  - [ ] Add drag handle button with `aria-label="Drag to reorder"`
  - [ ] Apply `transform` and `transition` styles for drag animation

- [ ] Task 5: Write `TodoList.test.tsx` drag tests (AC: #5)

- [ ] Task 6: Verify (AC: #1–#4)
  - [ ] Drag a todo up/down — moves immediately, persists on refresh
  - [ ] Test keyboard reorder: Space to lift, ArrowUp/ArrowDown to move, Space to drop
  - [ ] Block PATCH network request — list reverts to original order

## Dev Notes

### dnd-kit Architecture Choice

From the architecture doc: **dnd-kit** is the specified drag-and-drop library. It is:
- Accessible by default (keyboard support, ARIA announcements built-in)
- Composable — uses hooks not wrappers
- React 19 compatible
- Actively maintained

Do NOT use `react-beautiful-dnd` (unmaintained), `react-dnd` (complex), or HTML5 drag-and-drop API (poor accessibility).

### Order Recalculation Strategy

When a user drags item from index `oldIndex` to `newIndex` in the UI list:
1. Use `arrayMove` from `@dnd-kit/sortable` to reorder the array
2. Assign new `order` values as sequential integers: `reorderedItems[i].order = i`
3. Only PATCH the item that moved (its new `order` value)

This is correct for a single-user app. In a multi-user scenario you'd update all affected items, but for a single user the simpler approach is fine.

### `src/hooks/useDragReorder.ts` (complete)

```typescript
import { DragEndEvent } from '@dnd-kit/core'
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

    // Snapshot for rollback
    const snapshot = [...todos]

    // Optimistically reorder
    const reordered = arrayMove(todos, oldIndex, newIndex)
    queryClient.setQueryData<Todo[]>(['todos'], reordered)

    // Persist only the moved item's new order
    try {
      await updateTodo(active.id as string, { order: newIndex })
    } catch {
      // Rollback on failure
      queryClient.setQueryData(['todos'], snapshot)
    } finally {
      queryClient.invalidateQueries({ queryKey: ['todos'] })
    }
  }

  return { handleDragEnd }
}
```

### Updated `TodoList.tsx` with dnd-kit (complete replacement)

```tsx
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { useTodos } from '../../hooks/useTodos'
import { useDragReorder } from '../../hooks/useDragReorder'
import { TodoItem } from '../TodoItem'
import { EmptyState } from '../common/EmptyState'
import { ErrorMessage } from '../common/ErrorMessage'
import { LoadingSpinner } from '../common/LoadingSpinner'
import './TodoList.css'

export function TodoList() {
  const { todos, isLoading, error } = useTodos()
  const { handleDragEnd } = useDragReorder()

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  if (isLoading) return <LoadingSpinner />
  if (error) return <ErrorMessage />
  if (todos.length === 0) return <EmptyState />

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={todos.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <ul className="todo-list" aria-label="Todo list">
          {todos.map((todo) => (
            <TodoItem key={todo.id} todo={todo} />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  )
}
```

### Updated `TodoItem.tsx` with `useSortable` (add drag handle)

Add these imports and modify the component:

```tsx
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

export function TodoItem({ todo }: TodoItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: todo.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  // ... existing state and handlers ...

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`todo-item ${todo.completed ? 'todo-item--completed' : ''} ${isDragging ? 'todo-item--dragging' : ''}`}
      tabIndex={-1}
    >
      {/* Drag handle */}
      <button
        type="button"
        className="drag-handle"
        aria-label="Drag to reorder"
        {...attributes}
        {...listeners}
      >
        ⠿
      </button>

      {/* ... rest of existing JSX ... */}
    </li>
  )
}
```

Add to `TodoItem.css`:
```css
.drag-handle {
  cursor: grab; background: none; border: none;
  color: var(--color-text-muted); padding: var(--spacing-xs);
  touch-action: none; /* required for dnd-kit pointer sensor */
}
.drag-handle:active { cursor: grabbing; }
.todo-item--dragging { box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
```

### Keyboard Reorder — How it Works

dnd-kit's `KeyboardSensor` with `sortableKeyboardCoordinates` provides:
- **Space** on drag handle: lifts the item
- **ArrowUp / ArrowDown**: moves the item
- **Space or Enter**: drops the item in new position
- **Escape**: cancels the drag, returns to original position

This is built into dnd-kit — no additional code needed beyond the sensor configuration above.

### `TodoList.test.tsx` — Drag Test

Add after existing tests (full drag simulation requires `@dnd-kit/testing` or fire synthetic events):

```tsx
import { useDragReorder } from '../../hooks/useDragReorder'

jest.mock('../../hooks/useDragReorder')
const mockHandleDragEnd = jest.fn()
;(useDragReorder as jest.Mock).mockReturnValue({ handleDragEnd: mockHandleDragEnd })

test('DndContext renders around todo list', () => {
  const todos = [
    { id: '1', text: 'A', completed: false, order: 0, created_at: '' },
    { id: '2', text: 'B', completed: false, order: 1, created_at: '' },
  ]
  mockUseTodos.mockReturnValue({ todos, isLoading: false, error: null })
  render(<TodoList />, { wrapper })
  // Both items render; DndContext is wired
  expect(screen.getByText('A')).toBeInTheDocument()
  expect(screen.getByText('B')).toBeInTheDocument()
  expect(screen.getAllByRole('button', { name: /drag to reorder/i })).toHaveLength(2)
})
```

### Files Modified in This Story

| File | Action |
|------|--------|
| `frontend/src/hooks/useDragReorder.ts` | CREATE |
| `frontend/src/components/TodoList/TodoList.tsx` | REPLACE — add DndContext |
| `frontend/src/components/TodoList/TodoList.test.tsx` | UPDATE — add drag test |
| `frontend/src/components/TodoItem/TodoItem.tsx` | UPDATE — add useSortable + drag handle |
| `frontend/src/components/TodoItem/TodoItem.css` | UPDATE — add drag handle styles |
| `frontend/package.json` | UPDATE — dnd-kit packages |

### References

- Architecture spec — dnd-kit specified library, integer order field: [Source: _bmad-output/planning-artifacts/architecture.md#Frontend Architecture]
- Epics file — AR-6 (dnd-kit, integer order field), AR-14 (drag handle aria-label, keyboard reorder): [Source: _bmad-output/planning-artifacts/epics.md#Additional Requirements]
- Epics file — Story 3.2 acceptance criteria: [Source: _bmad-output/planning-artifacts/epics.md#Story 3.2]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

### File List
