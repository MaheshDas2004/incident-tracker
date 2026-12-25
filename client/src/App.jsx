import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { api } from './api';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  const loadUser = () =>
    api('/auth/me')
      .then(data => setUser(data.user || data))
      .catch(() => setUser(null));

  useEffect(() => {
    loadUser().finally(() => setChecking(false));
  }, []);

  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' });
      setUser(null);
    } catch (err) {
      alert(err.message);
    }
  }

  if (checking) return <p>Loading...</p>;

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={user ? <Navigate to="/" /> : <Login onLogin={loadUser} />}
        />
        <Route
          path="/"
          element={user ? <Dashboard user={user} onLogout={logout} /> : <Navigate to="/login" />}
        />
        <Route path="*" element={<Navigate to="/" />} />
    </Routes>
    </BrowserRouter>
  );
}