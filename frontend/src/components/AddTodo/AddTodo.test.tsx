import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'jest-axe'
import type { ReactNode } from 'react'
import { useCreateTodo } from '../../hooks/useCreateTodo'
import { AddTodo } from './AddTodo'

// Factory mock: avoids loading real useCreateTodo -> api/todos -> api/client
// (which uses import.meta.env, invalid under ts-jest's CJS transform).
jest.mock('../../hooks/useCreateTodo', () => ({ useCreateTodo: jest.fn() }))
const mockUseCreateTodo = useCreateTodo as jest.MockedFunction<typeof useCreateTodo>

const mockMutate = jest.fn()

function wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      {children}
    </QueryClientProvider>
  )
}

beforeEach(() => {
  mockMutate.mockReset()
  mockUseCreateTodo.mockReturnValue({
    mutate: mockMutate,
    isPending: false,
    isError: false,
  } as unknown as ReturnType<typeof useCreateTodo>)
})

test('calls mutate with text when Enter pressed', async () => {
  const user = userEvent.setup()
  render(<AddTodo />, { wrapper })
  await user.type(screen.getByRole('textbox'), 'Buy milk')
  await user.keyboard('{Enter}')
  expect(mockMutate).toHaveBeenCalledWith({ text: 'Buy milk' }, expect.any(Object))
})

test('clears input after successful submission (onSuccess callback)', async () => {
  // mockMutate calls onSuccess synchronously to exercise that branch
  mockMutate.mockImplementation((_payload: unknown, callbacks: { onSuccess?: () => void }) => {
    callbacks?.onSuccess?.()
  })
  const user = userEvent.setup()
  render(<AddTodo />, { wrapper })
  const input = screen.getByRole('textbox')
  await user.type(input, 'Clear me')
  await user.keyboard('{Enter}')
  expect(input).toHaveValue('')
})

test('does not call mutate when input is empty', async () => {
  const user = userEvent.setup()
  render(<AddTodo />, { wrapper })
  await user.keyboard('{Enter}')
  expect(mockMutate).not.toHaveBeenCalled()
})

test('shows error message when isError is true', () => {
  mockUseCreateTodo.mockReturnValue({
    mutate: mockMutate,
    isPending: false,
    isError: true,
  } as unknown as ReturnType<typeof useCreateTodo>)
  render(<AddTodo />, { wrapper })
  expect(screen.getByRole('alert')).toBeInTheDocument()
})

test('disables input and button while pending', () => {
  mockUseCreateTodo.mockReturnValue({
    mutate: mockMutate,
    isPending: true,
    isError: false,
  } as unknown as ReturnType<typeof useCreateTodo>)
  render(<AddTodo />, { wrapper })
  expect(screen.getByRole('textbox')).toBeDisabled()
  expect(screen.getByRole('button', { name: /add todo/i })).toBeDisabled()
})

test('has no accessibility violations', async () => {
  const { container } = render(<AddTodo />, { wrapper })
  expect(await axe(container)).toHaveNoViolations()
})
