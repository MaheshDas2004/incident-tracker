import { useState } from 'react';

const limitHours = { P1: 1, P2: 4, P3: 24, P4: 72 };
const date = value => (value ? new Date(value).toLocaleString() : 'Not recorded');
const fields = [['impact', 'Who was affected?'], ['cause', 'Root cause'], ['actions', 'How to prevent it?']];

function duration(from, to) {
  if (!from || !to) return 'Not recorded';
  const mins = Math.round((new Date(to) - new Date(from)) / 60000);
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

const metSla = item =>
  new Date(item.resolvedAt) - new Date(item.createdAt) <= limitHours[item.severity] * 3600000;

function build(item, extra) {
  return `# Postmortem: ${item.title}

- Service: ${item.service}
- Severity: ${item.severity}
- Assignee: ${item.assignee?.name || 'Unassigned'}
- Reported: ${date(item.createdAt)}
- Acknowledged: ${date(item.acknowledgedAt)}
- Resolved: ${date(item.resolvedAt)}
- Time to acknowledge: ${duration(item.createdAt, item.acknowledgedAt)}
- Time to resolve: ${duration(item.createdAt, item.resolvedAt)}
- SLA: ${metSla(item) ? 'Met' : 'Missed'}

## What happened
${item.description}

## Impact
${extra.impact || 'Not filled'}

## Root cause
${extra.cause || 'Not filled'}

## Action items
${extra.actions || 'Not filled'}

## Timeline
${item.timeline.map(t => `- ${date(t.createdAt)}: ${t.message}`).join('\n')}

## Resolution
${item.resolution}
`;
}

export default function Postmortem({ item, canEdit, onSave }) {
  const [report, setReport] = useState('');
  const [extra, setExtra] = useState({ impact: '', cause: '', actions: '', ...item.postmortem });
  const met = metSla(item);

  function download() {
    const url = URL.createObjectURL(new Blob([report], { type: 'text/markdown' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `postmortem-${item._id.slice(-6)}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section className="console-panel pm">
      <div className="pm-head">
        <h2>&gt;_ postmortem</h2>
        <span className={`tag ${met ? 'resolved' : 'open'}`}>SLA {met ? 'met' : 'missed'}</span>
      </div>

      <div className="pm-stats">
        <div><small>Time to acknowledge</small><b>{duration(item.createdAt, item.acknowledgedAt)}</b></div>
        <div><small>Time to resolve</small><b>{duration(item.createdAt, item.resolvedAt)}</b></div>
        <div><small>Severity</small><b>{item.severity}</b></div>
      </div>

      {fields.map(([key, label], n) => (
        <label key={key} className="pm-field">
          <span><i>0{n + 1}</i> {label}</span>
          <textarea rows="3" placeholder="Write here..." value={extra[key]} readOnly={!canEdit}
            onChange={e => { setExtra({ ...extra, [key]: e.target.value }); setReport(''); }} />
        </label>
      ))}

      <div className="pm-actions">
        {canEdit && <button className="quiet-button" onClick={() => onSave(extra)}>Save notes</button>}
        <button className="primary" onClick={() => setReport(build(item, extra))}>Generate report</button>
      </div>

      {report && (
        <div className="pm-report">
          <div className="pm-head">
            <small>postmortem.md</small>
            <button className="quiet-button" onClick={download}>Download</button>
          </div>
          <pre className="report">{report}</pre>
        </div>
      )}
    </section>
  );
}