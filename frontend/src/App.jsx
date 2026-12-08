import { useEffect, useState } from 'react';

const API = 'http://localhost:5000/api/todos';

async function call(url, options) {
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...options });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || 'Request failed');
  }
  return res.status === 204 ? null : res.json();
}

function Item({ todo, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(todo.title);
  const [description, setDescription] = useState(todo.description || '');

  if (editing) {
    return (
      <li className="card">
        <input value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} />
        <div className="row">
          <button onClick={async () => { if (await onUpdate(todo.id, { title, description })) setEditing(false); }}>Save</button>
          <button className="grey" onClick={() => { setTitle(todo.title); setDescription(todo.description || ''); setEditing(false); }}>Cancel</button>
        </div>
      </li>
    );
  }

  return (
    <li className={'card row ' + (todo.is_completed ? 'done' : '')}>
      <input type="checkbox" checked={todo.is_completed}
        onChange={() => onUpdate(todo.id, { is_completed: !todo.is_completed })} />
      <div className="grow">
        <strong>{todo.title}</strong>
        {todo.description && <p>{todo.description}</p>}
      </div>
      <button className="grey" onClick={() => setEditing(true)}>Edit</button>
      <button className="red" onClick={() => onDelete(todo.id)}>Delete</button>
    </li>
  );
}

export default function App() {
  const [todos, setTodos] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    call(API).then(setTodos).catch((e) => setError(e.message));
  }, []);

  async function add(e) {
    e.preventDefault();
    if (!title.trim()) return setError('Title is required');
    try {
      const todo = await call(API, { method: 'POST', body: JSON.stringify({ title, description }) });
      setTodos([todo, ...todos]);
      setTitle(''); setDescription(''); setError('');
    } catch (err) { setError(err.message); }
  }

  async function update(id, data) {
    try {
      const updated = await call(`${API}/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
      setTodos(todos.map((t) => (t.id === id ? updated : t)));
      setError('');
      return true;
    } catch (err) { setError(err.message); return false; }
  }

  async function remove(id) {
    try {
      await call(`${API}/${id}`, { method: 'DELETE' });
      setTodos(todos.filter((t) => t.id !== id));
    } catch (err) { setError(err.message); }
  }

  return (
    <main>
      <h1>Todo App</h1>
      <form className="card" onSubmit={add}>
        <input placeholder="Title (required)" value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea placeholder="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
        <button type="submit">Add todo</button>
      </form>
      {error && <p className="error">{error}</p>}
      <ul>
        {todos.map((t) => <Item key={t.id} todo={t} onUpdate={update} onDelete={remove} />)}
      </ul>
      {todos.length === 0 && <p>No todos yet.</p>}
    </main>
  );
}