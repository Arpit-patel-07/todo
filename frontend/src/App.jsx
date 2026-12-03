import { useEffect, useState } from 'react'
import './App.css'

const API_URL = 'http://localhost:5000/todos'

function App() {
  const [todos, setTodos] = useState([])
  const [title, setTitle] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadTodos() {
      try {
        const res = await fetch(API_URL)
        if (!res.ok) throw new Error('Failed to load todos')
        const data = await res.json()
        setTodos(data)
        setError('')
      } catch {
        setError('Could not connect to backend (http://localhost:5000).')
      }
    }
    loadTodos()
  }, [])

  async function handleAdd(e) {
    e.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) return

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: trimmed }),
      })
      if (!res.ok) throw new Error('Failed to add todo')
      const created = await res.json()
      setTodos((prev) => [...prev, created])
      setTitle('')
      setError('')
    } catch {
      setError('Failed to add todo.')
    }
  }

  async function handleToggle(todo) {
    try {
      const res = await fetch(`${API_URL}/${todo.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !todo.completed }),
      })
      if (!res.ok) throw new Error('Failed to update todo')
      const updated = await res.json()
      setTodos((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
      setError('')
    } catch {
      setError('Failed to update todo.')
    }
  }

  function startEdit(todo) {
    setEditingId(todo.id)
    setEditTitle(todo.title)
  }

  async function handleSaveEdit(id) {
    const trimmed = editTitle.trim()
    if (!trimmed) return

    try {
      const res = await fetch(`${API_URL}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: trimmed }),
      })
      if (!res.ok) throw new Error('Failed to edit todo')
      const updated = await res.json()
      setTodos((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
      setEditingId(null)
      setEditTitle('')
      setError('')
    } catch {
      setError('Failed to edit todo.')
    }
  }

  async function handleDelete(id) {
    try {
      const res = await fetch(`${API_URL}/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to delete todo')
      setTodos((prev) => prev.filter((t) => t.id !== id))
      setError('')
    } catch {
      setError('Failed to delete todo.')
    }
  }

  const remaining = todos.filter((t) => !t.completed).length

  return (
    <main className="todo-container">
      <h1>Simple Todo App</h1>

      <form className="todo-form" onSubmit={handleAdd}>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What needs to be done?"
          aria-label="New todo"
        />
        <button type="submit">Add</button>
      </form>

      {error && <p className="error-msg">{error}</p>}

      {todos.length === 0 ? (
        <p className="empty-msg">No todos yet. Add one above!</p>
      ) : (
        <ul className="todo-list">
          {todos.map((todo) => (
            <li key={todo.id} className={todo.completed ? 'todo-item done' : 'todo-item'}>
              <input
                type="checkbox"
                checked={todo.completed}
                onChange={() => handleToggle(todo)}
                aria-label={`Mark ${todo.title} as ${todo.completed ? 'incomplete' : 'complete'}`}
              />

              {editingId === todo.id ? (
                <div className="edit-group">
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveEdit(todo.id)
                      if (e.key === 'Escape') setEditingId(null)
                    }}
                    autoFocus
                  />
                  <button type="button" onClick={() => handleSaveEdit(todo.id)}>
                    Save
                  </button>
                  <button type="button" className="secondary" onClick={() => setEditingId(null)}>
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <span className="todo-title" onClick={() => handleToggle(todo)}>
                    {todo.title}
                  </span>
                  <div className="actions">
                    <button type="button" className="secondary" onClick={() => startEdit(todo)}>
                      Edit
                    </button>
                    <button type="button" className="danger" onClick={() => handleDelete(todo.id)}>
                      Delete
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <p className="summary">
        {remaining} pending · {todos.length} total
      </p>
    </main>
  )
}

export default App
