import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import Postmortem from '../Postmortem';

export default function PostmortemPage({ user }) {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    api(`/incidents/${id}`).then(d => setItem(d.incident)).catch(e => setMessage(e.message));
  }, [id]);

  async function save(body) {
    try {
      await api(`/incidents/${id}/postmortem`, { method: 'PATCH', body });
      setMessage('Notes saved');
    } catch (e) {
      setMessage(e.message);
    }
  }

  if (!item) return <p className="empty-state">{message || 'Loading...'}</p>;

  const myId = user.id || user._id;
  const assigneeId = item.assignee?._id || item.assignee;
  const canEdit = user.role === 'engineer' && item.status === 'resolved' &&
    assigneeId?.toString() === myId?.toString();

  return (
    <div className="pm-page">
      <Link className="prompt" to={`/incidents/${id}`}>&lt; back to incident</Link>
      <h1>{item.title}</h1>
      {message && <p className="prompt">{message}</p>}
      {item.status === 'resolved'
        ? <>
          {!canEdit && <p className="prompt">Only the engineer assigned to this incident can edit postmortem notes.</p>}
          <Postmortem key={item._id} item={item} canEdit={canEdit} onSave={save} />
        </>
        : <p>Resolve the incident first.</p>}
    </div>
  );
}