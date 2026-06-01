import { AddTodo } from './components/AddTodo'
import { BulkActions } from './components/BulkActions'
import { TodoList } from './components/TodoList'
import { useTodos } from './hooks/useTodos'

function App() {
  const { todos } = useTodos()
  const activeCount = todos.filter((t) => !t.completed).length

  return (
    <main className="app">
      <h1>TodoApp</h1>
      <AddTodo />
      <TodoList />
      <BulkActions todos={todos} />
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {`${activeCount} active todo${activeCount !== 1 ? 's' : ''}`}
      </div>
    </main>
  )
}

export default App
