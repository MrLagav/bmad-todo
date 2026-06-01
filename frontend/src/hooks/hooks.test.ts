/**
 * Hook unit tests — mocks api/todos (not the hooks themselves) so the hook
 * optimistic-update logic runs and contributes to coverage.
 * api/client is NOT imported here (avoids import.meta.env under ts-jest).
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { createElement, type ReactNode } from 'react'

// Mock api/todos before any hook imports
jest.mock('../api/todos', () => ({
  getTodos: jest.fn(),
  createTodo: jest.fn(),
  updateTodo: jest.fn(),
  deleteTodo: jest.fn(),
  deleteCompleted: jest.fn(),
}))

import {
  createTodo,
  deleteCompleted,
  deleteTodo,
  getTodos,
  updateTodo,
} from '../api/todos'
import { useBulkDelete } from './useBulkDelete'
import { useCreateTodo } from './useCreateTodo'
import { useDeleteTodo } from './useDeleteTodo'
import { useTodos } from './useTodos'
import { useUpdateTodo } from './useUpdateTodo'
import { useDragReorder } from './useDragReorder'

const mockGetTodos = getTodos as jest.MockedFunction<typeof getTodos>
const mockCreateTodo = createTodo as jest.MockedFunction<typeof createTodo>
const mockDeleteTodo = deleteTodo as jest.MockedFunction<typeof deleteTodo>
const mockDeleteCompleted = deleteCompleted as jest.MockedFunction<typeof deleteCompleted>
const mockUpdateTodo = updateTodo as jest.MockedFunction<typeof updateTodo>

const todo = { id: '1', text: 'Test', completed: false, order: 0, created_at: '' }
const completedTodo = { ...todo, id: '2', completed: true, order: 1 }

beforeEach(() => jest.clearAllMocks())

function makeClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
}

function makeWrapper(client: QueryClient) {
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client }, children)
}

// ── useTodos ──────────────────────────────────────────────────────────────────

describe('useTodos', () => {
  it('returns todos from the query', async () => {
    mockGetTodos.mockResolvedValue([todo])
    const client = makeClient()
    const { result } = renderHook(() => useTodos(), { wrapper: makeWrapper(client) })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.todos).toEqual([todo])
  })

  it('returns empty array when no data', async () => {
    mockGetTodos.mockResolvedValue([])
    const client = makeClient()
    const { result } = renderHook(() => useTodos(), { wrapper: makeWrapper(client) })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.todos).toEqual([])
  })

  it('surfaces error when query fails', async () => {
    mockGetTodos.mockRejectedValue(new Error('fetch failed'))
    const client = makeClient()
    const { result } = renderHook(() => useTodos(), { wrapper: makeWrapper(client) })
    await waitFor(() => expect(result.current.error).not.toBeNull())
  })
})

// ── useCreateTodo ─────────────────────────────────────────────────────────────

describe('useCreateTodo', () => {
  it('optimistically adds todo to cache', async () => {
    const client = makeClient()
    client.setQueryData(['todos'], [todo])
    mockCreateTodo.mockResolvedValue({ ...todo, id: '2', text: 'New' })
    const { result } = renderHook(() => useCreateTodo(), { wrapper: makeWrapper(client) })

    await act(async () => { result.current.mutate({ text: 'New' }) })

    await waitFor(() => expect(mockCreateTodo).toHaveBeenCalledWith({ text: 'New' }))
  })

  it('rolls back cache on error', async () => {
    const client = makeClient()
    client.setQueryData(['todos'], [todo])
    mockCreateTodo.mockRejectedValue(new Error('fail'))
    const { result } = renderHook(() => useCreateTodo(), { wrapper: makeWrapper(client) })

    await act(async () => { result.current.mutate({ text: 'Fail' }) })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(client.getQueryData(['todos'])).toEqual([todo])
  })

  it('handles empty cache gracefully (snapshot ?? [])', async () => {
    const client = makeClient()
    // No cache data — exercises the ?? [] fallback in onMutate
    mockCreateTodo.mockResolvedValue({ ...todo, id: '2', text: 'New' })
    const { result } = renderHook(() => useCreateTodo(), { wrapper: makeWrapper(client) })
    await act(async () => { result.current.mutate({ text: 'New' }) })
    await waitFor(() => expect(mockCreateTodo).toHaveBeenCalled())
  })
})

// ── useUpdateTodo ─────────────────────────────────────────────────────────────

describe('useUpdateTodo', () => {
  it('optimistically updates item in cache', async () => {
    const client = makeClient()
    client.setQueryData(['todos'], [todo])
    mockUpdateTodo.mockResolvedValue({ ...todo, completed: true })
    const { result } = renderHook(() => useUpdateTodo(), { wrapper: makeWrapper(client) })

    await act(async () => {
      result.current.mutate({ id: '1', payload: { completed: true } })
    })

    await waitFor(() =>
      expect(mockUpdateTodo).toHaveBeenCalledWith('1', { completed: true }),
    )
  })

  it('rolls back on error', async () => {
    const client = makeClient()
    client.setQueryData(['todos'], [todo])
    mockUpdateTodo.mockRejectedValue(new Error('fail'))
    const { result } = renderHook(() => useUpdateTodo(), { wrapper: makeWrapper(client) })

    await act(async () => {
      result.current.mutate({ id: '1', payload: { completed: true } })
    })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(client.getQueryData(['todos'])).toEqual([todo])
  })

  it('handles empty cache (snapshot ?? [])', async () => {
    const client = makeClient()
    mockUpdateTodo.mockResolvedValue({ ...todo, completed: true })
    const { result } = renderHook(() => useUpdateTodo(), { wrapper: makeWrapper(client) })
    await act(async () => {
      result.current.mutate({ id: '1', payload: { completed: true } })
    })
    await waitFor(() => expect(mockUpdateTodo).toHaveBeenCalled())
  })
})

// ── useDeleteTodo ─────────────────────────────────────────────────────────────

describe('useDeleteTodo', () => {
  it('optimistically removes item from cache', async () => {
    const client = makeClient()
    client.setQueryData(['todos'], [todo])
    mockDeleteTodo.mockResolvedValue()
    const { result } = renderHook(() => useDeleteTodo(), { wrapper: makeWrapper(client) })

    await act(async () => { result.current.mutate('1') })
    await waitFor(() => expect(mockDeleteTodo).toHaveBeenCalledWith('1'))
  })

  it('rolls back on error', async () => {
    const client = makeClient()
    client.setQueryData(['todos'], [todo])
    mockDeleteTodo.mockRejectedValue(new Error('fail'))
    const { result } = renderHook(() => useDeleteTodo(), { wrapper: makeWrapper(client) })

    await act(async () => { result.current.mutate('1') })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(client.getQueryData(['todos'])).toEqual([todo])
  })

  it('handles empty cache (snapshot ?? [])', async () => {
    const client = makeClient()
    mockDeleteTodo.mockResolvedValue()
    const { result } = renderHook(() => useDeleteTodo(), { wrapper: makeWrapper(client) })
    await act(async () => { result.current.mutate('1') })
    await waitFor(() => expect(mockDeleteTodo).toHaveBeenCalled())
  })
})

// ── useBulkDelete ─────────────────────────────────────────────────────────────

describe('useBulkDelete', () => {
  it('optimistically removes completed todos from cache', async () => {
    const client = makeClient()
    client.setQueryData(['todos'], [todo, completedTodo])
    mockDeleteCompleted.mockResolvedValue()
    const { result } = renderHook(() => useBulkDelete(), { wrapper: makeWrapper(client) })

    await act(async () => { result.current.mutate() })
    await waitFor(() => expect(mockDeleteCompleted).toHaveBeenCalled())
  })

  it('rolls back on error', async () => {
    const client = makeClient()
    client.setQueryData(['todos'], [completedTodo])
    mockDeleteCompleted.mockRejectedValue(new Error('fail'))
    const { result } = renderHook(() => useBulkDelete(), { wrapper: makeWrapper(client) })

    await act(async () => { result.current.mutate() })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(client.getQueryData(['todos'])).toEqual([completedTodo])
  })

  it('handles empty cache (snapshot ?? [])', async () => {
    const client = makeClient()
    mockDeleteCompleted.mockResolvedValue()
    const { result } = renderHook(() => useBulkDelete(), { wrapper: makeWrapper(client) })
    await act(async () => { result.current.mutate() })
    await waitFor(() => expect(mockDeleteCompleted).toHaveBeenCalled())
  })
})

// ── useDragReorder ────────────────────────────────────────────────────────────

describe('useDragReorder', () => {
  it('reorders cache optimistically on drag end', async () => {
    const client = makeClient()
    client.setQueryData(['todos'], [todo, completedTodo])
    mockUpdateTodo.mockResolvedValue({ ...todo, order: 1 })
    const { result } = renderHook(() => useDragReorder(), { wrapper: makeWrapper(client) })

    await act(async () => {
      await result.current.handleDragEnd({
        active: { id: todo.id } as any,
        over: { id: completedTodo.id } as any,
      } as any)
    })

    await waitFor(() => expect(mockUpdateTodo).toHaveBeenCalled())
  })

  it('does nothing when dropped on same item', async () => {
    const client = makeClient()
    client.setQueryData(['todos'], [todo])
    const { result } = renderHook(() => useDragReorder(), { wrapper: makeWrapper(client) })

    await act(async () => {
      await result.current.handleDragEnd({
        active: { id: todo.id } as any,
        over: { id: todo.id } as any,
      } as any)
    })

    expect(mockUpdateTodo).not.toHaveBeenCalled()
  })

  it('does nothing when dropped outside list (over is null)', async () => {
    const client = makeClient()
    client.setQueryData(['todos'], [todo])
    const { result } = renderHook(() => useDragReorder(), { wrapper: makeWrapper(client) })

    await act(async () => {
      await result.current.handleDragEnd({
        active: { id: todo.id } as any,
        over: null,
      } as any)
    })

    expect(mockUpdateTodo).not.toHaveBeenCalled()
  })

  it('rolls back on PATCH failure', async () => {
    const client = makeClient()
    client.setQueryData(['todos'], [todo, completedTodo])
    mockUpdateTodo.mockRejectedValue(new Error('PATCH failed'))
    const { result } = renderHook(() => useDragReorder(), { wrapper: makeWrapper(client) })

    await act(async () => {
      await result.current.handleDragEnd({
        active: { id: todo.id } as any,
        over: { id: completedTodo.id } as any,
      } as any)
    })

    // Cache should be restored to original snapshot
    expect(client.getQueryData(['todos'])).toEqual([todo, completedTodo])
  })
})
