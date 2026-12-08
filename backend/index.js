require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const app = express();
app.use(cors());
app.use(express.json());

const fail = (res, e) => { console.error(e); res.status(500).json({ error: 'Server error' }); };

// CREATE
app.post('/api/todos', async (req, res) => {
  const { title, description } = req.body;
  if (typeof title !== 'string' || !title.trim()) return res.status(400).json({ error: 'Title is required' });
  try {
    const { rows } = await pool.query(
      'INSERT INTO todos (title, description) VALUES ($1, $2) RETURNING *',
      [title.trim(), description || null]
    );
    res.status(201).json(rows[0]);
  } catch (e) { fail(res, e); }
});

// READ ALL (optional ?completed=true|false)
app.get('/api/todos', async (req, res) => {
  try {
    const { completed } = req.query;
    const result = (completed === 'true' || completed === 'false')
      ? await pool.query('SELECT * FROM todos WHERE is_completed = $1 ORDER BY id DESC', [completed === 'true'])
      : await pool.query('SELECT * FROM todos ORDER BY id DESC');
    res.status(200).json(result.rows);
  } catch (e) { fail(res, e); }
});

// READ ONE
app.get('/api/todos/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM todos WHERE id = $1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Todo not found' });
    res.status(200).json(rows[0]);
  } catch (e) { fail(res, e); }
});

// UPDATE (only the fields you send)
app.patch('/api/todos/:id', async (req, res) => {
  const { title, description, is_completed } = req.body;
  if (title !== undefined && (typeof title !== 'string' || !title.trim()))
    return res.status(400).json({ error: 'Title must not be blank' });
  try {
    const { rows } = await pool.query(
      `UPDATE todos SET
         title = COALESCE($1, title),
         description = CASE WHEN $2::boolean THEN $3 ELSE description END,
         is_completed = COALESCE($4, is_completed),
         updated_at = NOW()
       WHERE id = $5 RETURNING *`,
      [title === undefined ? null : title.trim(), description !== undefined, description || null,
       is_completed === undefined ? null : is_completed, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Todo not found' });
    res.status(200).json(rows[0]);
  } catch (e) { fail(res, e); }
});

// DELETE
app.delete('/api/todos/:id', async (req, res) => {
  try {
    const r = await pool.query('DELETE FROM todos WHERE id = $1', [req.params.id]);
    if (!r.rowCount) return res.status(404).json({ error: 'Todo not found' });
    res.status(204).send();
  } catch (e) { fail(res, e); }
});

// Create the table if it doesn't exist, then start the server
async function start() {
  await pool.query(`CREATE TABLE IF NOT EXISTS todos (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`API running on http://localhost:${port}`));
}
start().catch((e) => { console.error('Startup failed:', e.message); process.exit(1); });