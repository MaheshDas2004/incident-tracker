import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { api } from '../api';
import Sla from '../Sla';

function perDay(list, field) {
  return [...Array(7)].map((_, n) => {
    const day = new Date();
    day.setDate(day.getDate() - (6 - n));
    return list.filter(i => i[field] && new Date(i[field]).toDateString() === day.toDateString()).length;
  });
}
function formatMins(total) {
  if (total === 0) return '<1m';
  if (total === null) return '--';
  const d = Math.floor(total / 1440);
  const h = Math.floor((total % 1440) / 60);
  const m = total % 60;
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m}m`;
  return `${m}m`;
}

function Chart({ title, values, color }) {
  const max = Math.max(...values, 1);
  const line = values.map((v, n) => `${n ? 'L' : 'M'}${n * 50},${100 - (v / max) * 90}`).join(' ');
  return (
    <div className="tile">
      <div className="tile-head">{title}<b style={{ color }}>{values.reduce((a, b) => a + b, 0)}</b></div>
      <svg viewBox="0 0 300 104" role="img" aria-label={`${title}: ${values.join(', ')}`}>
        {[10, 40, 70, 100].map(y => <line key={y} x1="0" x2="300" y1={y} y2={y} stroke="#263238" />)}
        <path d={`${line} L300,100 L0,100 Z`} fill={color} opacity="0.12" />
        <motion.path d={line} fill="none" stroke={color} strokeWidth="2.5"
          initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1 }} />
      </svg>
      <small>last 7 days</small>
    </div>
  );
}

export default function Dashboard({ user }) {
  const [items, setItems] = useState(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [params] = useSearchParams();
  const [page, setPage] = useState(1);
  const [servicePage, setServicePage] = useState(1);
  useEffect(() => { setPage(1); }, [params, query]);

  useEffect(() => {
    api('/incidents').then(setItems).catch(e => { setError(e.message); setItems([]); });
  }, []);

  const all = items || [];
  const active = all.filter(i => i.status !== 'resolved');
  const done = all.filter(i => i.resolvedAt);
  const avg = done.length
    ? Math.round(done.reduce((s, i) => s + (new Date(i.resolvedAt) - new Date(i.createdAt)), 0) / done.length / 60000)
    : null;
  const acknowledged = all.filter(i => i.acknowledgedAt);
  const mtta = acknowledged.length
    ? Math.round(acknowledged.reduce((sum, i) => sum + (new Date(i.acknowledgedAt) - new Date(i.createdAt)), 0) / acknowledged.length / 60000)
    : null;
  const services = [...new Set(all.map(i => i.service))];
  const servicePages = Math.max(1, Math.ceil(services.length / 5));
  const currentServicePage = Math.min(servicePage, servicePages);
  const shownServices = services.slice((currentServicePage - 1) * 5, currentServicePage * 5);
  const status = params.get('status');
  const severity = params.get('severity');
  const mine = params.get('mine') === '1';
  const reported = params.get('reported') === '1';
  const userId = user?.id || user?._id;
  const shown = all.filter(i =>
    (!mine || String(i.assignee?._id || i.assignee) === String(userId)) &&
    (!reported || String(i.createdBy?._id || i.createdBy) === String(userId)) &&
    (!status || i.status === status) &&
    (!severity || i.severity === severity) &&
    `${i.title} ${i.service}`.toLowerCase().includes(query.toLowerCase()));

    const pages = Math.max(1, Math.ceil(shown.length / 4));
    const current = Math.min(page, pages);
  return (
    <>
      <div className="page-top">
        <h1>Operations Overview</h1>
        <Link className="primary" to="/incidents/new">+ Create incident</Link>
      </div>

      <div className="console-panel quick">
        <b>Quick actions:</b>
        <Link to="/incidents/new">+ Report incident</Link>
        <Link to="/?severity=P1">! View P1</Link>
        <Link to="/?status=investigating">~ In progress</Link>
        <Link to="/?status=resolved">✓ Past fixes</Link>
      </div>

      {error && <p className="error">{error}</p>}

      <section className="console-panel">
        <div className="tile-head">
          <h2>production</h2>
          <span className={`tag ${active.length ? 'open' : 'resolved'}`}>
            {!items ? 'loading' : active.length ? `${active.length} active` : 'clear'}
          </span>
        </div>
        <div className="tiles">
          <div className="tile">
            <div className="tile-head">Summary</div>
            <p>Total: <b>{all.length}</b></p>
            <p>Services: <b>{services.length}</b></p>
            <p>Resolved: <b>{done.length}</b></p>
            <p>MTTR: <b>{formatMins(avg)}</b></p>
            <p>MTTA: <b>{formatMins(mtta)}</b></p>
          </div>
          <Chart title="Reported" values={perDay(all, 'createdAt')} color="#ff777d" />
          <Chart title="Resolved" values={perDay(done, 'resolvedAt')} color="#65d6ad" />
        </div>
      </section>

      <div className="split">
        <section className="console-panel">
          <div className="toolbar">
            <input aria-label="Search" placeholder="grep title or service..." value={query} onChange={e => setQuery(e.target.value)} />
          </div>
          {!items && <p className="empty-state">Loading...</p>}
          {items && !shown.length && <p className="empty-state">No incidents found.</p>}
          {shown.slice((current - 1) * 4, current * 4).map(i => (
            <Link key={i._id} className="table-row" to={`/incidents/${i._id}`}>
              <span className="severity-label">{i.severity}</span>
              <span><b>{i.title}</b><br /><small className="prompt">/{i.service}</small>{' '}
              <Sla incident={i} />
              </span>
              <span className={`tag ${i.status}`}>{i.status}</span>
              <time>{new Date(i.createdAt).toLocaleDateString()}</time>
            </Link>
          ))}
                    <div className="pm-actions">
            <button className="quiet-button" disabled={current === 1} onClick={() => setPage(current - 1)}>Prev</button>
            <span>{current} / {pages}</span>
            <button className="quiet-button" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button>
          </div>
        </section>

        <div>
          <section className="console-panel">
            <p className="eyebrow">Service health</p>
            {!services.length && <p>No services yet.</p>}
            {shownServices.map(s => {
              const n = active.filter(i => i.service === s).length;
              return <p key={s} className="tile-head">{s}<span className={`tag ${n ? 'open' : 'resolved'}`}>{n ? `${n} active` : 'ok'}</span></p>;
            })}
            {services.length > 5 && (
              <div className="pm-actions">
                <button className="quiet-button" disabled={currentServicePage === 1}
                  onClick={() => setServicePage(currentServicePage - 1)}>Prev</button>
                <span>{currentServicePage} / {servicePages}</span>
                <button className="quiet-button" disabled={currentServicePage === servicePages}
                  onClick={() => setServicePage(currentServicePage + 1)}>Next</button>
              </div>
            )}
          </section>
          <section className="console-panel">
            <p className="eyebrow">Severity</p>
            {['P1', 'P2', 'P3', 'P4'].map(l => {
              const n = all.filter(i => i.severity === l).length;
              return (
                <div key={l}>
                  <div className="meter-label"><b>{l}</b><span>{n}</span></div>
                  <div className="track">
                    <motion.div className="bar" style={{ background: '#65d6ad' }}
                      initial={{ width: 0 }} animate={{ width: `${all.length ? (n / all.length) * 100 : 0}%` }} />
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      </div>
    </>
  );
}