import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';

export default function NewIncident() {
  const [form, setForm] = useState({ title: '', service: '', description: '', severity: 'P3' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const change = e => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const created = await api('/incidents', { method: 'POST', body: form });
      navigate(`/incidents/${created._id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-top"><div><p className="eyebrow"><span>~/</span> incidents / new</p><h1>Report an incident</h1></div></div>
      <form className="console-panel page-form" onSubmit={submit}>
        <label className="field">TITLE<input name="title" value={form.title} onChange={change} required /></label>
        <label className="field">SERVICE<input name="service" value={form.service} onChange={change} required /></label>
        <label className="field">SEVERITY
          <select name="severity" value={form.severity} onChange={change}>
            {['P1', 'P2', 'P3', 'P4'].map(s => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="field">WHAT HAPPENED?<textarea name="description" rows="8" value={form.description} onChange={change} required /></label>
        {error && <p className="error">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Creating...' : 'Create incident'}</button>
      </form>
    </>
  );
}