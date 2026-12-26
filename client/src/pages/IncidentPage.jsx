import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { io } from 'socket.io-client';
import Sla from '../Sla';

export default function IncidentPage({ user }) {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [text, setText] = useState('');
  const [fix, setFix] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api(`/incidents/${id}`).then(setData).catch(e => setError(e.message));
  useEffect(() => { setData(null); setError(''); load(); }, [id]);

  async function send(path, method, body) {
    setBusy(true);
    setError('');
    try {
      await api(`/incidents/${id}/${path}`, { method, body });
      setText('');
      setFix('');
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
    useEffect(() => {
    const socket = io(import.meta.env.DEV ? 'http://localhost:5000' : '/', { withCredentials: true });
    socket.on('connect', () => socket.emit('join', id));
    socket.on('changed', load);
    return () => socket.disconnect();
    }, [id]);

    if (!data) return <p className="empty-state">{error || 'Loading...'}</p>;
    const { incident: item, relatedIncidents } = data;
    const engineer = user.role === 'engineer';

    const myId = user.id || user._id;
        const canAct = engineer && (item.assignee
      ? item.assignee._id === myId
      : item.status === 'open');
  return (
    <>
      <Link className="prompt" to="/">&lt; back to dashboard</Link>
      <div className="page-top">
        <div>
            <p className="eyebrow"><span>{item.severity}</span> / {item.service}</p>
            <h1>{item.title}</h1>
            <Sla incident={item} />
            <p>Assignee: {item.assignee?.name || 'Unassigned'}</p>
            {engineer && !item.assignee && item.status !== 'resolved' && (
                <button className="quiet-button" disabled={busy}
                onClick={() => send('assign', 'PATCH')}>Assign to me</button>
            )}
                        {item.assignee?._id === myId && item.status !== 'resolved' && (
                <button className="quiet-button" disabled={busy}
                onClick={() => send('release', 'PATCH')}>Release</button>
            )}
            </div>
        <span className={`tag ${item.status}`}>{item.status}</span>
      </div>
      {error && <p className="error">{error}</p>}

      <div className="detail-grid">
        <div>
          <section className="console-panel">
            <p className="eyebrow">Description</p><p>{item.description}</p>
            {item.resolution && <p><span className="prompt">fix:</span> {item.resolution}</p>}
          </section>
                  {item.status === 'resolved' && (
            <p><Link className="primary" to={`/incidents/${item._id}/postmortem`}>Open postmortem →</Link></p>
          )}
          <section className="console-panel">
            <p className="eyebrow">Timeline</p>
            {item.timeline.map(t => (
            <p key={t._id}><span className="prompt">&gt;</span> <b>{t.author?.name || 'Unknown'}</b>: {t.message}<br />
                <small>{new Date(t.createdAt).toLocaleString()}</small></p>
            ))}
            <form className="field" onSubmit={e => { e.preventDefault(); send('comments', 'POST', { message: text }); }}>
              <input aria-label="Note" placeholder="Add a note..." value={text} onChange={e => setText(e.target.value)} required />
              <button className="quiet-button" disabled={busy}>Add note</button>
            </form>
          </section>
        </div>

        <div>
          {canAct && item.status !== 'resolved' && (
            <section className="console-panel">
              <p className="eyebrow">Actions</p>
              {item.status === 'open' ? (
                <button className="primary" disabled={busy}
                  onClick={() => send('status', 'PATCH', { status: 'investigating' })}>Start investigating</button>
              ) : (
                <form className="field" onSubmit={e => { e.preventDefault(); send('status', 'PATCH', { status: 'resolved', resolution: fix }); }}>
                  <textarea aria-label="Resolution" placeholder="How was it fixed?" rows="4" value={fix} onChange={e => setFix(e.target.value)} required />
                  <button className="primary" disabled={busy}>Resolve</button>
                </form>
              )}
            </section>
          )}
          <section className="console-panel">
            <p className="eyebrow">Past fixes</p>
            {!relatedIncidents.length && <p>None yet.</p>}
            {relatedIncidents.map(r => (
              <p key={r._id}><Link className="prompt" to={`/incidents/${r._id}`}>{r.title}</Link><br />{r.resolution}</p>
            ))}
          </section>
        </div>
      </div>
    </>
  );
}