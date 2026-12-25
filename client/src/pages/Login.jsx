import { useEffect, useState } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from 'motion/react';
import { api } from '../api';

const steps = [
  { label: 'Open', color: '#ff5d73', note: 'Payment API failing', width: '15%' },
  { label: 'Investigating', color: '#ffb547', note: 'DB connections full', width: '55%' },
  { label: 'Resolved', color: '#3ee6a0', note: 'Pool size increased', width: '100%' }
];

const rise = {
  hidden: { opacity: 0, y: 40, filter: 'blur(8px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)' }
};

function DemoCard() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI(n => (n + 1) % steps.length), 2200);
    return () => clearInterval(id);
  }, []);
  const step = steps[i];

  return (
    <motion.div className="demo" variants={rise}
      animate="show" whileHover={{ scale: 1.03 }}>
      <div className="row">
        <b>P1 · payment</b>
        <motion.span className="badge" animate={{ backgroundColor: step.color }}>{step.label}</motion.span>
      </div>
      <AnimatePresence mode="wait">
        <motion.p key={step.note} initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }}>
          {step.note}
        </motion.p>
      </AnimatePresence>
      <div className="track">
        <motion.div className="bar" animate={{ width: step.width, backgroundColor: step.color }}
          transition={{ type: 'spring', stiffness: 60, damping: 14 }} />
      </div>
      <small>Demo preview</small>
    </motion.div>
  );
}

export default function Login({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-8, 8]));
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [8, -8]));

  function tilt(e) {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  }

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api(`/auth/${mode}`, { method: 'POST', body: form });
      await onLogin();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {['a', 'b', 'c'].map((n, i) => (
        <motion.div key={n} className={`blob ${n}`}
          animate={{ x: [0, 120, -80, 0], y: [0, -90, 70, 0], scale: [1, 1.3, 0.9, 1] }}
          transition={{ duration: 12 + i * 4, repeat: Infinity, ease: 'easeInOut' }} />
      ))}

      <main className="auth">
        <motion.section initial="hidden" animate="show"
          transition={{ staggerChildren: 0.15 }}>
          <motion.div className="chip" variants={rise}>
            <motion.i animate={{ opacity: [1, 0.2, 1] }} transition={{ repeat: Infinity, duration: 1.4 }} />
            Incident response
          </motion.div>
          <motion.h1 className="title" variants={rise}>Break less.</motion.h1>
          <motion.h1 className="title glow" variants={rise}>Fix faster.</motion.h1>
          <motion.p className="muted" variants={rise}>
            Track incidents live and reuse past fixes.
          </motion.p>
          <DemoCard />
        </motion.section>

        <motion.div initial={{ opacity: 0, x: 80 }} animate={{ opacity: 1, x: 0 }}
          transition={{ type: 'spring', stiffness: 80, delay: 0.3 }}>
          <motion.form className="card" onSubmit={submit} onMouseMove={tilt}
            onMouseLeave={() => { mx.set(0); my.set(0); }}
            style={{ rotateX, rotateY, transformPerspective: 900 }}>
            <h2>{mode === 'login' ? 'Welcome back' : 'Join the team'}</h2>

            <div className="tabs">
              {['login', 'register'].map(m => (
                <button type="button" key={m} className="tab"
                  onClick={() => { setMode(m); setError(''); }}>
                  {mode === m && <motion.span layoutId="pill" className="pill" />}
                  <span>{m === 'login' ? 'Login' : 'Register'}</span>
                </button>
              ))}
            </div>

            <AnimatePresence initial={false}>
              {mode === 'register' && (
                <motion.input key="name" name="name" placeholder="Name"
                  value={form.name} onChange={change} required
                  initial={{ opacity: 0, height: 0, paddingTop: 0, paddingBottom: 0 }}
                  animate={{ opacity: 1, height: 46, paddingTop: 12, paddingBottom: 12 }}
                  exit={{ opacity: 0, height: 0, paddingTop: 0, paddingBottom: 0 }} />
              )}
            </AnimatePresence>

            <input name="email" type="email" placeholder="Email" value={form.email} onChange={change} required />
            <input name="password" type="password" placeholder="Password" value={form.password} onChange={change} required minLength={6} />

            {error && (
              <motion.p key={error} className="error" animate={{ x: [0, -10, 10, -6, 6, 0] }}>{error}</motion.p>
            )}

            <motion.button className="primary" disabled={loading}
              whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.95 }}>
              {loading ? 'Please wait...' : 'Continue →'}
            </motion.button>
          </motion.form>
                </motion.div>
      </main>
    </>
  );
}