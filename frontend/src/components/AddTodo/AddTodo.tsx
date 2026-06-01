import { useRef } from 'react'
import { useCreateTodo } from '../../hooks/useCreateTodo'
import { ErrorMessage } from '../common/ErrorMessage'
import './AddTodo.css'

export function AddTodo() {
  const inputRef = useRef<HTMLInputElement>(null)
  const { mutate, isPending, isError } = useCreateTodo()

  const submit = () => {
    const text = inputRef.current?.value.trim() ?? ''
    if (!text) {
      inputRef.current?.focus()
      return
    }
    mutate(
      { text },
      {
        onSuccess: () => {
          if (inputRef.current) inputRef.current.value = ''
        },
      },
    )
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') submit()
  }

  return (
    <div className="add-todo">
      <label htmlFor="new-todo" className="sr-only">
        New todo
      </label>
      <input
        id="new-todo"
        ref={inputRef}
        type="text"
        placeholder="What needs to be done?"
        onKeyDown={handleKeyDown}
        disabled={isPending}
        aria-label="New todo"
        className="add-todo-input"
      />
      <button
        type="button"
        onClick={submit}
        disabled={isPending}
        className="add-todo-button"
      >
        Add todo
      </button>
      {isError && <ErrorMessage message="Failed to add todo. Please try again." />}
    </div>
  )
}
