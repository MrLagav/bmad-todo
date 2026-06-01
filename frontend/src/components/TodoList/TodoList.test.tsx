import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import type { ReactNode } from 'react'
import { useTodos } from '../../hooks/useTodos'
import { TodoList } from './TodoList'

// Factory mocks: avoids loading hook chains that reach api/client (import.meta.env
// is invalid under ts-jest's CommonJS transform).
jest.mock('../../hooks/useTodos', () => ({ useTodos: jest.fn() }))
jest.mock('../../hooks/useDragReorder', () => ({ useDragReorder: jest.fn(() => ({ handleDragEnd: jest.fn() })) }))
// TodoItem (rendered by TodoList) uses these hooks — must mock to cut the chain.
jest.mock('../../hooks/useUpdateTodo', () => ({ useUpdateTodo: jest.fn(() => ({ mutate: jest.fn() })) }))
jest.mock('../../hooks/useDeleteTodo', () => ({ useDeleteTodo: jest.fn(() => ({ mutate: jest.fn() })) }))
const mockUseTodos = useTodos as jest.MockedFunction<typeof useTodos>

function wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      {children}
    </QueryClientProvider>
  )
}

test('shows loading spinner while fetching', () => {
  mockUseTodos.mockReturnValue({ todos: [], isLoading: true, error: null })
  render(<TodoList />, { wrapper })
  expect(screen.getByRole('status')).toBeInTheDocument()
})

test('shows empty state when no todos', () => {
  mockUseTodos.mockReturnValue({ todos: [], isLoading: false, error: null })
  render(<TodoList />, { wrapper })
  expect(screen.getByText(/no todos yet/i)).toBeInTheDocument()
})

test('renders todo list when todos exist', () => {
  const todos = [
    { id: '1', text: 'Buy milk', completed: false, order: 0, created_at: '' },
    { id: '2', text: 'Walk dog', completed: false, order: 1, created_at: '' },
  ]
  mockUseTodos.mockReturnValue({ todos, isLoading: false, error: null })
  render(<TodoList />, { wrapper })
  expect(screen.getByText('Buy milk')).toBeInTheDocument()
  expect(screen.getByText('Walk dog')).toBeInTheDocument()
})

test('shows error message on fetch failure', () => {
  mockUseTodos.mockReturnValue({
    todos: [],
    isLoading: false,
    error: new Error('Network error'),
  })
  render(<TodoList />, { wrapper })
  expect(screen.getByRole('alert')).toBeInTheDocument()
})

test('has no accessibility violations when loading', async () => {
  mockUseTodos.mockReturnValue({ todos: [], isLoading: true, error: null })
  const { container } = render(<TodoList />, { wrapper })
  expect(await axe(container)).toHaveNoViolations()
})

test('has no accessibility violations when empty', async () => {
  mockUseTodos.mockReturnValue({ todos: [], isLoading: false, error: null })
  const { container } = render(<TodoList />, { wrapper })
  expect(await axe(container)).toHaveNoViolations()
})

test('has no accessibility violations with todos', async () => {
  const todos = [
    { id: '1', text: 'Buy milk', completed: false, order: 0, created_at: '' },
  ]
  mockUseTodos.mockReturnValue({ todos, isLoading: false, error: null })
  const { container } = render(<TodoList />, { wrapper })
  expect(await axe(container)).toHaveNoViolations()
})

test('has no accessibility violations on error', async () => {
  mockUseTodos.mockReturnValue({ todos: [], isLoading: false, error: new Error('fail') })
  const { container } = render(<TodoList />, { wrapper })
  expect(await axe(container)).toHaveNoViolations()
})

test('DndContext renders around todo list with drag handles', () => {
  const todos = [
    { id: '1', text: 'A', completed: false, order: 0, created_at: '' },
    { id: '2', text: 'B', completed: false, order: 1, created_at: '' },
  ]
  mockUseTodos.mockReturnValue({ todos, isLoading: false, error: null })
  render(<TodoList />, { wrapper })
  expect(screen.getByText('A')).toBeInTheDocument()
  expect(screen.getByText('B')).toBeInTheDocument()
  expect(screen.getAllByRole('button', { name: /drag to reorder/i })).toHaveLength(2)
})
