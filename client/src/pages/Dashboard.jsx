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
    <main className="wrap">
      <header className="nav">
        <a className="logo" href="/" aria-label="Incident Tracker home">
          <span className="brand-mark">&gt;_</span>
          <span>incident<span className="brand-dim">.tracker</span></span>
        </a>
        <div className="nav-meta">
          <span className="system-state"><i /> All systems operational</span>
          <span className="user-chip"><span className="prompt">&gt;</span> {user.name} <span className="brand-dim">/{user.role}</span></span>
          <button className="quiet-button" onClick={onLogout}>Sign out</button>
        </div>
      </header>

      <section className="page-heading">
        <div>
          <p className="eyebrow"><span>01</span> / operations</p>
          <h1>Incident console</h1>
          <p className="heading-copy">Monitor active events and keep your services healthy.</p>
        </div>
        <div className="live-indicator"><i /> LIVE FEED</div>
      </section>

      <div className="stats">
        {[['Total', all.length, '#8b7bff'], ['Open', count('open'), '#ff5d73'],
          ['Investigating', count('investigating'), '#ffb547'], ['Resolved', count('resolved'), '#3ee6a0']]
          .map(([label, value, color], i) => (
            <motion.div key={label} className="stat" style={{ '--c': color }}
              initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07, duration: 0.35 }} whileHover={{ y: -3 }}>
              <span className="stat-label"><i />{label}</span>
              <strong><Count value={value} /></strong>
              <span className="stat-foot">INCIDENTS</span>
            </motion.div>
          ))}
      </div>

      <section className="console-panel severity-panel">
        <div className="section-title"><h2>Severity distribution</h2><span>BY PRIORITY</span></div>
        <div className="severity-grid">
          {levels.map(l => {
            const n = all.filter(i => i.severity === l).length;
            return (
              <div key={l} className="meter">
                <div className="meter-label"><b style={{ color: colors[l] }}>{l}</b><span>{n}</span></div>
                <div className="track">
                  <motion.div className="bar" style={{ background: colors[l] }}
                    initial={{ width: 0 }} animate={{ width: `${all.length ? n / all.length * 100 : 0}%` }}
                    transition={{ duration: 0.55, ease: 'easeOut' }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="console-panel incidents-panel">
        <div className="section-title incident-heading">
          <div><h2>Incident stream</h2><span className="stream-count">{shown.length.toString().padStart(2, '0')} RECORDS</span></div>
          <motion.button className="primary" whileTap={{ scale: 0.97 }}
            onClick={() => { setForm(blank); setError(''); }}><span>+</span> New incident</motion.button>
        </div>
        <div className="tools">
          <label className="search-box">
            <span aria-hidden="true">⌕</span>
            <input aria-label="Search incidents" placeholder="Search incidents or services..." value={search} onChange={e => setSearch(e.target.value)} />
            <kbd>/</kbd>
          </label>
          <div className="filter-tabs" aria-label="Filter by status">
            {['all', 'open', 'investigating', 'resolved'].map(f => (
              <button key={f} className={filter === f ? 'on' : ''} aria-pressed={filter === f}
                onClick={() => setFilter(f)}>{f}</button>
            ))}
          </div>
        </div>

        {error && !form && <p className="error" role="alert">{error}</p>}
        {!items && <p className="empty-state"><span className="prompt">&gt;_</span> Loading incident feed...</p>}
        {items && !shown.length && <p className="empty-state"><span className="prompt">&gt;_</span> No incidents match this query.</p>}

        <motion.div layout className="grid">
          <AnimatePresence mode="popLayout">
            {shown.map((i, index) => (
              <motion.article layout key={i._id} className="item" style={{ '--c': colors[i.severity] }}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(index * 0.025, 0.2) }}
                exit={{ opacity: 0, y: -6 }} whileHover={{ y: -2 }}
                tabIndex={0} role="button" aria-expanded={openId === i._id}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') setOpenId(openId === i._id ? null : i._id); }}
                onClick={() => setOpenId(openId === i._id ? null : i._id)}>
                <div className="item-topline">
                  <span className="record-id">INC-{i._id.slice(-6).toUpperCase()}</span>
                  <span className={`tag ${i.status}`}><i />{i.status}</span>
                </div>
                <h3>{i.title}</h3>
                <p className="item-description">{i.description}</p>
                <div className="item-footer">
                  <span className="service-label"><span className="prompt">/</span> {i.service}</span>
                  <span className="severity-label" style={{ '--c': colors[i.severity] }}>{i.severity}</span>
                  <time>{new Date(i.createdAt).toLocaleString()}</time>
                </div>
                {openId === i._id && (
                  <motion.div className="item-expanded" initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                    <span className="prompt">&gt;_</span> Incident details expanded
                  </motion.div>
                )}
              </motion.article>
            ))}
          </AnimatePresence>
        </motion.div>
      </section>

      <AnimatePresence>
        {form && (
          <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.form className="card" onSubmit={create}
              initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 12, opacity: 0 }}>
              <p className="eyebrow"><span>NEW RECORD</span> / incident intake</p>
              <h2>Report an incident</h2>
              <label>Incident title<input name="title" placeholder="e.g. Elevated API latency" value={form.title} onChange={change} required /></label>
              <label>Service<input name="service" placeholder="e.g. payments-api" value={form.service} onChange={change} required /></label>
              <label>What happened?<textarea name="description" placeholder="Describe the impact and symptoms..." rows="4" value={form.description} onChange={change} required /></label>
              <label>Severity<select name="severity" value={form.severity} onChange={change}>
                {levels.map(l => <option key={l}>{l}</option>)}
              </select></label>
              {error && <p className="error" role="alert">{error}</p>}
              <div className="form-actions">
                <button type="button" className="quiet-button" onClick={() => setForm(null)}>Cancel</button>
                <button className="primary" disabled={saving}>{saving ? 'Creating record...' : 'Create incident'}</button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}