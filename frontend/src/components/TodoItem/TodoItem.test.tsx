import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'jest-axe'
import type { ReactNode } from 'react'
import { useDeleteTodo } from '../../hooks/useDeleteTodo'
import { useUpdateTodo } from '../../hooks/useUpdateTodo'
import { TodoItem } from './TodoItem'

// Factory mocks — avoids loading real hooks → api/client → import.meta.env
jest.mock('../../hooks/useUpdateTodo', () => ({ useUpdateTodo: jest.fn() }))
jest.mock('../../hooks/useDeleteTodo', () => ({ useDeleteTodo: jest.fn() }))

const mockUpdateMutate = jest.fn()
const mockDeleteMutate = jest.fn()

const mockTodo = {
  id: 'abc-123',
  text: 'Buy milk',
  completed: false,
  order: 0,
  created_at: '',
}

function wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      {children}
    </QueryClientProvider>
  )
}

beforeEach(() => {
  mockUpdateMutate.mockReset()
  mockDeleteMutate.mockReset()
  ;(useUpdateTodo as jest.Mock).mockReturnValue({ mutate: mockUpdateMutate })
  ;(useDeleteTodo as jest.Mock).mockReturnValue({ mutate: mockDeleteMutate })
})

test('renders todo text', () => {
  render(<TodoItem todo={mockTodo} />, { wrapper })
  expect(screen.getByText('Buy milk')).toBeInTheDocument()
})

test('calls updateTodo with completed:true when checkbox clicked', () => {
  render(<TodoItem todo={mockTodo} />, { wrapper })
  fireEvent.click(screen.getByRole('checkbox'))
  expect(mockUpdateMutate).toHaveBeenCalledWith({
    id: 'abc-123',
    payload: { completed: true },
  })
})

test('calls updateTodo with completed:false when completed todo checkbox clicked', () => {
  render(<TodoItem todo={{ ...mockTodo, completed: true }} />, { wrapper })
  fireEvent.click(screen.getByRole('checkbox'))
  expect(mockUpdateMutate).toHaveBeenCalledWith({
    id: 'abc-123',
    payload: { completed: false },
  })
})

test('calls deleteTodo when delete button clicked', () => {
  render(<TodoItem todo={mockTodo} />, { wrapper })
  fireEvent.click(screen.getByRole('button', { name: /delete/i }))
  expect(mockDeleteMutate).toHaveBeenCalledWith('abc-123')
})

test('applies completed CSS class when todo is completed', () => {
  const { container } = render(
    <TodoItem todo={{ ...mockTodo, completed: true }} />,
    { wrapper },
  )
  expect(container.firstChild).toHaveClass('todo-item--completed')
})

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
    expect.objectContaining({ payload: { text: '' } }),
  )
})

// axe requires <li> to be inside a <ul>/<ol> — wrap with a list for these tests
function listWrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      <ul>{children}</ul>
    </QueryClientProvider>
  )
}

test('has no accessibility violations (normal)', async () => {
  const { container } = render(<TodoItem todo={mockTodo} />, { wrapper: listWrapper })
  expect(await axe(container)).toHaveNoViolations()
})

test('has no accessibility violations (completed)', async () => {
  const { container } = render(
    <TodoItem todo={{ ...mockTodo, completed: true }} />,
    { wrapper: listWrapper },
  )
  expect(await axe(container)).toHaveNoViolations()
})

test('has no accessibility violations (editing)', async () => {
  const user = userEvent.setup()
  const { container } = render(<TodoItem todo={mockTodo} />, { wrapper: listWrapper })
  await user.dblClick(screen.getByText('Buy milk'))
  expect(await axe(container)).toHaveNoViolations()
})
