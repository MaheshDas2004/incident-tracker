import { useEffect, useState } from 'react';

const limitHours = { P1: 1, P2: 4, P3: 24, P4: 72 };

export default function Sla({ incident }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const deadline = new Date(incident.createdAt).getTime() + limitHours[incident.severity] * 3600000;
  const end = incident.resolvedAt ? new Date(incident.resolvedAt).getTime() : now;
  const late = end > deadline;
  const mins = Math.floor(Math.abs(deadline - end) / 60000);
  const time = `${Math.floor(mins / 60)}h ${mins % 60}m`;

  let text = late ? `SLA breached by ${time}` : `${time} left`;
  if (incident.resolvedAt) text = late ? 'SLA missed' : 'SLA met';

  return <small className={late ? 'sla late' : 'sla'}>{text}</small>;
}