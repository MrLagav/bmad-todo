# Story 2.6: Inline Edit a Todo

Status: ready-for-dev

## Story

As a user,
I want to edit the text of an existing todo in place,
so that I can correct or update tasks without deleting and recreating them.

## Acceptance Criteria

1. Double-clicking (or clicking an edit button on) a todo replaces its text with a pre-filled editable input; focus moves to the input automatically.
2. Pressing Enter or blurring the input sends `PATCH /todos/{id}` with the new text and reverts to display mode.
3. Pressing Escape cancels the edit, restores original text, and returns focus to the todo item.
4. Clearing the input and pressing Enter sends no request and restores the original text.
5. The edit input has an accessible label and is announced to screen readers when it opens. Unit tests cover all five scenarios.

## Tasks / Subtasks

- [ ] Task 1: Add edit mode state to `TodoItem.tsx` (AC: #1–#5)
  - [ ] `isEditing` local `useState` — this is UI-only state, NOT server state
  - [ ] On edit activate: set `isEditing = true`, `useEffect` to `inputRef.current?.focus()`
  - [ ] On Enter / blur: call `updateTodo.mutate`, set `isEditing = false`
  - [ ] On Escape: restore original text, set `isEditing = false`, return focus to item

- [ ] Task 2: Update `TodoItem.test.tsx` with edit tests (AC: #5)
  - [ ] Open edit: double-click → input appears with current text
  - [ ] Save on Enter → `updateTodo.mutate` called with new text
  - [ ] Cancel on Escape → original text restored, input gone
  - [ ] Empty text guard → mutate not called, original text restored

- [ ] Task 3: Verify accessibility (AC: #5)
  - [ ] Edit input has `aria-label="Edit todo"`
  - [ ] When edit mode opens, screen reader hears the input label (no extra `aria-live` needed — focus move is sufficient)
  - [ ] Tab order is preserved: edit mode doesn't break keyboard navigation

## Dev Notes

### `useState` for Edit Mode is Correct

`isEditing` is pure UI state — it has no representation on the server and doesn't need to survive a re-render triggered by a data refetch. Using `useState` here is correct and intentional. This is the one approved use of local state in a component that also uses TanStack Query.

### `TodoItem.tsx` — Updated with Edit Mode (complete replacement)

```tsx
import { useEffect, useRef, useState } from 'react'
import type { Todo } from '../../types/todo'
import { useUpdateTodo } from '../../hooks/useUpdateTodo'
import { useDeleteTodo } from '../../hooks/useDeleteTodo'
import './TodoItem.css'

interface TodoItemProps {
  todo: Todo
}

export function TodoItem({ todo }: TodoItemProps) {
  const [isEditing, setIsEditing] = useState(false)
  const editInputRef = useRef<HTMLInputElement>(null)
  const itemRef = useRef<HTMLLIElement>(null)
  const updateTodo = useUpdateTodo()
  const deleteTodo = useDeleteTodo()

  useEffect(() => {
    if (isEditing) {
      editInputRef.current?.focus()
    }
  }, [isEditing])

  const startEdit = () => setIsEditing(true)

  const saveEdit = () => {
    const newText = editInputRef.current?.value.trim() ?? ''
    if (newText && newText !== todo.text) {
      updateTodo.mutate({ id: todo.id, payload: { text: newText } })
    }
    setIsEditing(false)
    itemRef.current?.focus()
  }

  const cancelEdit = () => {
    setIsEditing(false)
    itemRef.current?.focus()
  }

  const handleEditKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') saveEdit()
    if (e.key === 'Escape') cancelEdit()
  }

  const handleToggle = () => {
    updateTodo.mutate({ id: todo.id, payload: { completed: !todo.completed } })
  }

  const handleDelete = () => {
    deleteTodo.mutate(todo.id)
  }

  return (
    <li
      ref={itemRef}
      className={`todo-item ${todo.completed ? 'todo-item--completed' : ''}`}
      tabIndex={-1}
    >
      <input
        type="checkbox"
        checked={todo.completed}
        onChange={handleToggle}
        aria-label={`Mark "${todo.text}" as ${todo.completed ? 'incomplete' : 'complete'}`}
        className="todo-checkbox"
      />

      {isEditing ? (
        <input
          ref={editInputRef}
          type="text"
          defaultValue={todo.text}
          onBlur={saveEdit}
          onKeyDown={handleEditKeyDown}
          aria-label="Edit todo"
          className="todo-edit-input"
        />
      ) : (
        <span
          className="todo-text"
          onDoubleClick={startEdit}
          title="Double-click to edit"
        >
          {todo.text}
        </span>
      )}

      {!isEditing && (
        <>
          <button
            type="button"
            onClick={startEdit}
            aria-label={`Edit "${todo.text}"`}
            className="todo-edit-btn"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={handleDelete}
            aria-label={`Delete "${todo.text}"`}
            className="todo-delete-btn"
          >
            Delete
          </button>
        </>
      )}
    </li>
  )
}
```

**`defaultValue` not `value`:** The edit input is uncontrolled (`defaultValue`) because we only care about the final value on save, not every keystroke. Using `value` would require a `useState` for the edit text which is unnecessary overhead.

**`tabIndex={-1}` on `<li>`:** Makes the `<li>` programmatically focusable (for `itemRef.current?.focus()` on cancel/save) without putting it in the natural tab order.

**`saveEdit` on blur:** When the user clicks outside the edit input, `onBlur` fires and saves. This is the expected UX — clicking elsewhere confirms the edit. The Escape key cancels.

**Empty text guard:** `if (newText && newText !== todo.text)` — empty text cancels without mutating; unchanged text also skips the mutation (no no-op API calls).

### Updated `TodoItem.test.tsx` — Additional Tests

Add these tests to the existing file from Story 2.5:

```tsx
import userEvent from '@testing-library/user-event'

test('shows edit input on double-click', async () => {
  const user = userEvent.setup()
  render(<TodoItem todo={mockTodo} />, { wrapper })
  await user.dblClick(screen.getByText('Buy milk'))
  expect(screen.getByRole('textbox', { name: /edit todo/i })).toBeInTheDocument()
})

test('saves edit on Enter key', async () => {
  const user = userEvent.setup()
  render(<TodoItem todo={mockTodo} />, { wrapper })
  await user.dblClick(screen.getByText('Buy milk'))
  const editInput = screen.getByRole('textbox', { name: /edit todo/i })
  await user.clear(editInput)
  await user.type(editInput, 'Buy oat milk')
  await user.keyboard('{Enter}')
  expect(mockUpdateMutate).toHaveBeenCalledWith({
    id: 'abc-123',
    payload: { text: 'Buy oat milk' },
  })
})

test('cancels edit on Escape', async () => {
  const user = userEvent.setup()
  render(<TodoItem todo={mockTodo} />, { wrapper })
  await user.dblClick(screen.getByText('Buy milk'))
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('textbox', { name: /edit todo/i })).not.toBeInTheDocument()
  expect(screen.getByText('Buy milk')).toBeInTheDocument()
})

test('does not call mutate when edit text is empty', async () => {
  const user = userEvent.setup()
  render(<TodoItem todo={mockTodo} />, { wrapper })
  await user.dblClick(screen.getByText('Buy milk'))
  const editInput = screen.getByRole('textbox', { name: /edit todo/i })
  await user.clear(editInput)
  await user.keyboard('{Enter}')
  expect(mockUpdateMutate).not.toHaveBeenCalledWith(
    expect.objectContaining({ payload: { text: '' } })
  )
})
```

### Files Modified in This Story

| File | Action |
|------|--------|
| `frontend/src/components/TodoItem/TodoItem.tsx` | REPLACE — add edit mode |
| `frontend/src/components/TodoItem/TodoItem.test.tsx` | UPDATE — add 4 edit tests |

No new files. No new hooks (uses `useUpdateTodo` from Story 2.5).

### References

- Epics file — AR-14 (focus management on inline edit, screen reader announcements): [Source: _bmad-output/planning-artifacts/epics.md#Additional Requirements]
- Epics file — Story 2.6 acceptance criteria: [Source: _bmad-output/planning-artifacts/epics.md#Story 2.6]

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

### File List
