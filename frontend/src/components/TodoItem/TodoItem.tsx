import { CSS } from '@dnd-kit/utilities'
import { useSortable } from '@dnd-kit/sortable'
import { useEffect, useRef, useState } from 'react'
import { useDeleteTodo } from '../../hooks/useDeleteTodo'
import { useUpdateTodo } from '../../hooks/useUpdateTodo'
import type { Todo } from '../../types/todo'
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
      ref={(node) => {
        setNodeRef(node)
        ;(itemRef as React.MutableRefObject<HTMLLIElement | null>).current = node
      }}
      style={style}
      className={`todo-item ${todo.completed ? 'todo-item--completed' : ''} ${isDragging ? 'todo-item--dragging' : ''}`}
      tabIndex={-1}
    >
      <button
        type="button"
        className="drag-handle"
        aria-label="Drag to reorder"
        {...attributes}
        {...listeners}
      >
        ⠿
      </button>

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
