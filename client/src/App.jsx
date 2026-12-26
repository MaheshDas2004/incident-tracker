import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { api } from './api';
import Login from './pages/Login';
import Layout from './pages/Layout';
import Dashboard from './pages/Dashboard';
import NewIncident from './pages/NewIncident';
import IncidentPage from './pages/IncidentPage';
import PostmortemPage from './pages/PostmortemPage';

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  const loadUser = () => api('/auth/me')
    .then(d => setUser(d.user || d))
    .catch(() => setUser(null));

  useEffect(() => { loadUser().finally(() => setChecking(false)); }, []);

  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' });
      setUser(null);
    } catch (e) {
      alert(e.message);
    }
  }

  if (checking) return <p className="empty-state">Loading...</p>;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" /> : <Login onLogin={loadUser} />} />
        <Route element={user ? <Layout user={user} onLogout={logout} /> : <Navigate to="/login" />}>
          <Route path="/" element={<Dashboard user={user} />} />
          <Route path="/incidents/new" element={<NewIncident />} />
          <Route path="/incidents/:id" element={<IncidentPage user={user} />} />
          <Route path="/incidents/:id/postmortem" element={<PostmortemPage user={user} />} />
        </Route>
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}