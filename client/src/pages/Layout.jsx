import { Link, Outlet, useLocation } from 'react-router-dom';

const groups = [
  ['OVERVIEW', [['/', '~/dashboard'], ['/incidents/new', '+ new-incident']]],
  ['BY STATUS', ['open', 'investigating', 'resolved'].map(s => [`/?status=${s}`, s])],
  ['BY SEVERITY', ['P1', 'P2', 'P3', 'P4'].map(s => [`/?severity=${s}`, s])]
];

export default function Layout({ user, onLogout }) {
  const { pathname, search } = useLocation();
  return (
    <>
      <header className="topbar">
        <b className="logo"><span className="brand-mark">&gt;_</span>incident.tracker</b>
        <span className="crumb">workspace / <b>operations</b></span>
        <span className="who"><span className="prompt">&gt;</span> {user.name} /{user.role}
          <button className="quiet-button" onClick={onLogout}>Sign out</button></span>
      </header>
      <div className="shell">
        <aside className="sidebar">
          {groups.map(([title, links]) => (
            <details key={title} open>
              <summary>{title}</summary>
              {links.map(([to, label]) => (
                <Link key={to} to={to} className={pathname + search === to ? 'active' : ''}>{label}</Link>
              ))}
            </details>
          ))}
        </aside>
        <main className="content"><Outlet /></main>
      </div>
    </>
  );
}