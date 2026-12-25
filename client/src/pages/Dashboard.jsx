import { useEffect, useState } from 'react';
import { motion, AnimatePresence, animate } from 'motion/react';
import { api } from '../api';

const levels = ['P1', 'P2', 'P3', 'P4'];
const colors = { P1: '#ff5d73', P2: '#ffb547', P3: '#35d0ff', P4: '#8b7bff' };
const blank = { title: '', service: '', description: '', severity: 'P3' };

function Count({ value }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const run = animate(0, value, { duration: 1, onUpdate: v => setN(Math.round(v)) });
    return () => run.stop();
  }, [value]);
  return n;
}

export default function Dashboard({ user, onLogout }) {
  const [items, setItems] = useState(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState(null);
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => api('/incidents').then(setItems)
    .catch(e => { setError(e.message); setItems([]); });
  useEffect(() => { load(); }, []);

  async function create(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api('/incidents', { method: 'POST', body: form });
      setForm(null);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const all = items || [];
  const count = s => all.filter(i => i.status === s).length;
  const shown = all.filter(i =>
    (filter === 'all' || i.status === filter) &&
    `${i.title} ${i.service}`.toLowerCase().includes(search.toLowerCase()));
  const change = e => setForm({ ...form, [e.target.name]: e.target.value });

  return (
    <div className="wrap">
      <header className="nav">
        <b className="logo">⚡ Incident Tracker</b>
        <span className="muted">{user.name} · {user.role}</span>
        <button onClick={onLogout}>Logout</button>
      </header>

      <div className="stats">
        {[['Total', all.length, '#8b7bff'], ['Open', count('open'), '#ff5d73'],
          ['Investigating', count('investigating'), '#ffb547'], ['Resolved', count('resolved'), '#3ee6a0']]
          .map(([label, value, color], i) => (
            <motion.div key={label} className="stat" style={{ '--c': color }}
              initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }} whileHover={{ y: -6 }}>
              <span className="muted">{label}</span>
              <strong><Count value={value} /></strong>
            </motion.div>
          ))}
      </div>

      <div className="panel">
        {levels.map(l => {
          const n = all.filter(i => i.severity === l).length;
          return (
            <div key={l} className="meter">
              <b>{l}</b>
              <div className="track">
                <motion.div className="bar" style={{ background: colors[l] }}
                  initial={{ width: 0 }} animate={{ width: `${all.length ? n / all.length * 100 : 0}%` }} />
              </div>
              <span>{n}</span>
            </div>
          );
        })}
      </div>

      <div className="tools">
        <input placeholder="Search title or service" value={search} onChange={e => setSearch(e.target.value)} />
        {['all', 'open', 'investigating', 'resolved'].map(f => (
          <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f}</button>
        ))}
        <motion.button className="primary" whileTap={{ scale: 0.95 }}
          onClick={() => { setForm(blank); setError(''); }}>+ New incident</motion.button>
      </div>

      {error && !form && <p className="error">{error}</p>}
      {!items && <p className="muted">Loading...</p>}
      {items && !shown.length && <p className="muted">No incidents found.</p>}

      <motion.div layout className="grid">
        <AnimatePresence>
          {shown.map(i => (
            <motion.article layout key={i._id} className="item" style={{ '--c': colors[i.severity] }}
              initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }} whileHover={{ y: -6 }}
              onClick={() => setOpenId(openId === i._id ? null : i._id)}>
              <div className="row"><span className="sev">{i.severity}</span><span className={`tag ${i.status}`}>{i.status}</span></div>
              <h3>{i.title}</h3>
              <small>{i.service} · {new Date(i.createdAt).toLocaleString()}</small>
              {openId === i._id && (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{i.description}</motion.p>
              )}
            </motion.article>
          ))}
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {form && (
          <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.form className="card" onSubmit={create}
              initial={{ y: 80, scale: 0.9 }} animate={{ y: 0, scale: 1 }} exit={{ y: 80, scale: 0.9 }}>
              <h2>New incident</h2>
              <input name="title" placeholder="Title" value={form.title} onChange={change} required />
              <input name="service" placeholder="Service (e.g. payment)" value={form.service} onChange={change} required />
              <textarea name="description" placeholder="What happened?" rows="4" value={form.description} onChange={change} required />
              <select name="severity" value={form.severity} onChange={change}>
                {levels.map(l => <option key={l}>{l}</option>)}
              </select>
              {error && <p className="error">{error}</p>}
              <button className="primary" disabled={saving}>{saving ? 'Saving...' : 'Create'}</button>
              <button type="button" onClick={() => setForm(null)}>Cancel</button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}