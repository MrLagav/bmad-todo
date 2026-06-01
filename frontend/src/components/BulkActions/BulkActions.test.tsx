import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { useBulkDelete } from '../../hooks/useBulkDelete'
import { BulkActions } from './BulkActions'

// Factory mock — avoids loading useBulkDelete -> api/todos -> api/client (import.meta.env)
jest.mock('../../hooks/useBulkDelete', () => ({ useBulkDelete: jest.fn() }))

const mockMutate = jest.fn()

const activeTodo = { id: '1', text: 'Active', completed: false, order: 0, created_at: '' }
const completedTodo = { id: '2', text: 'Done', completed: true, order: 1, created_at: '' }

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
}

beforeEach(() => {
  mockMutate.mockReset()
  ;(useBulkDelete as jest.Mock).mockReturnValue({
    mutate: mockMutate,
    isPending: false,
    isError: false,
  })
})

test('renders nothing when no completed todos', () => {
  const { container } = render(<BulkActions todos={[activeTodo]} />, { wrapper })
  expect(container.firstChild).toBeNull()
})

test('renders button when completed todos exist', () => {
  render(<BulkActions todos={[activeTodo, completedTodo]} />, { wrapper })
  expect(
    screen.getByRole('button', { name: /clear 1 completed todo/i }),
  ).toBeInTheDocument()
})

test('calls mutate when button clicked', () => {
  render(<BulkActions todos={[completedTodo]} />, { wrapper })
  fireEvent.click(screen.getByRole('button'))
  expect(mockMutate).toHaveBeenCalled()
})

test('shows error message on failure', () => {
  ;(useBulkDelete as jest.Mock).mockReturnValue({
    mutate: mockMutate,
    isPending: false,
    isError: true,
  })
  render(<BulkActions todos={[completedTodo]} />, { wrapper })
  expect(screen.getByRole('alert')).toBeInTheDocument()
})
