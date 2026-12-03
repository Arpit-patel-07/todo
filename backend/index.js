import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const db = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '1234',
  database: process.env.DB_NAME || 'todo_db',
});

function formatTodo(row) {
  return {
    id: row.id,
    title: row.title,
    completed: Boolean(row.completed),
  };
}

await db.query(`
  CREATE TABLE IF NOT EXISTS todos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    completed TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`);

app.get('/', (req, res) => {
  res.json({ message: 'Todo API is running with MySQL' });
});

// Get all todos
app.get('/todos', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id, title, completed FROM todos ORDER BY id ASC');
    res.json(rows.map(formatTodo));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a new todo
app.post('/todos', async (req, res) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }

  try {
    const [result] = await db.query('INSERT INTO todos (title, completed) VALUES (?, 0)', [title]);
    const [rows] = await db.query('SELECT id, title, completed FROM todos WHERE id = ?', [result.insertId]);
    res.status(201).json(formatTodo(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update a todo (toggle completed or edit title)
app.put('/todos/:id', async (req, res) => {
  const id = Number(req.params.id);

  try {
    const [existing] = await db.query('SELECT id, title, completed FROM todos WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    let nextTitle = existing[0].title;
    let nextCompleted = existing[0].completed;

    if (req.body?.title !== undefined) {
      const trimmed = typeof req.body.title === 'string' ? req.body.title.trim() : '';
      if (!trimmed) {
        return res.status(400).json({ error: 'Title cannot be empty' });
      }
      nextTitle = trimmed;
    }

    if (typeof req.body?.completed === 'boolean') {
      nextCompleted = req.body.completed ? 1 : 0;
    }

    await db.query('UPDATE todos SET title = ?, completed = ? WHERE id = ?', [nextTitle, nextCompleted, id]);
    const [rows] = await db.query('SELECT id, title, completed FROM todos WHERE id = ?', [id]);
    res.json(formatTodo(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a todo
app.delete('/todos/:id', async (req, res) => {
  const id = Number(req.params.id);

  try {
    const [result] = await db.query('DELETE FROM todos WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Todo not found' });
    }
    res.json({ message: 'Todo deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
