import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { api } from '../api';

export default function NewIncident() {
  const [form, setForm] = useState({ title: '', service: '', description: '', severity: 'P3' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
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
      <div className="new-incident-layout">
        <form className="console-panel page-form" onSubmit={submit}>
          <div className="form-panel-heading">
            <div><p className="eyebrow"><span>01</span> / INCIDENT DETAILS</p><h2>What needs attention?</h2></div>
            <span className="required-note">* REQUIRED</span>
          </div>
          <div className="incident-form-fields">
            <label className="field">TITLE<input name="title" placeholder="e.g. Checkout requests failing" value={form.title} onChange={change} required /></label>
            <label className="field">SERVICE<input name="service" placeholder="e.g. payments-api" value={form.service} onChange={change} required /></label>
            <label className="field">SEVERITY
              <select name="severity" value={form.severity} onChange={change}>
                {['P1', 'P2', 'P3', 'P4'].map(s => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label className="field description-field">WHAT HAPPENED?
              <textarea name="description" rows="7" placeholder="Describe what users are experiencing, when it began, and any useful context." value={form.description} onChange={change} required />
            </label>
          </div>
          {error && <p className="error">{error}</p>}
          <div className="form-submit-row">
            <small>It will be added to the incident queue as open.</small>
            <button className="primary" disabled={busy}>{busy ? 'Creating...' : 'Create incident'}<span aria-hidden="true">→</span></button>
          </div>
        </form>

        <motion.aside className="incident-preview" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.45, delay: reduceMotion ? 0 : 0.12 }}>
          <div className="preview-heading">
            <div><p className="eyebrow"><span>02</span> / LIVE PREVIEW</p><h2>Incident brief</h2></div>
            <span className={`preview-severity severity-${form.severity.toLowerCase()}`}>{form.severity}</span>
          </div>
          <div className="preview-ticket">
            <div className="preview-ticket-top"><span className="preview-status"><i /> OPEN</span><span className="record-id">NEW INCIDENT</span></div>
            <motion.h3 key={form.title || 'untitled'} initial={reduceMotion ? false : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0 : 0.2 }}>
            {form.title.trim() || 'Untitled incident'}
            </motion.h3>
            <div className="preview-meta">
              <span><i>SERVICE</i>/{form.service.trim() || 'service-name'}</span>
            </div>
            <p className="preview-description">{form.description.trim() || 'Your incident description will appear here. Include the impact and any clues that may help the response team.'}</p>
          </div>
          <div className="response-path">
            <p className="preview-label">WHAT HAPPENS NEXT</p>
            <div className="flow-step active"><i>01</i><span>Reported<small>Added to the open queue</small></span></div>
            <div className="flow-step"><i>02</i><span>Investigating<small>An engineer takes ownership</small></span></div>
            <div className="flow-step"><i>03</i><span>Resolved<small>Fix documented for the team</small></span></div>
          </div>
          <p className="preview-foot"><span className="prompt">&gt;_</span> Clear details help the right engineer respond.</p>
        </motion.aside>
      </div>
    </>
  );
}