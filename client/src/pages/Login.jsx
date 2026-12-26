import { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { api } from '../api';

const rise = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0 }
};
const responseSnippets = [
  {
    code: 'await incidents.resolve("INC-08F2A1");',
    result: 'Awaiting engineer confirmation'
  },
  {
    code: 'await incidents.comment("INC-08F2A1", "Mitigation deployed");',
    result: 'Timeline updated successfully'
  }
];

function DemoCard() {
  const [demo, setDemo] = useState({ code: '', result: responseSnippets[0].result });
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (shouldReduceMotion) return undefined;

    let snippetIndex = 0;
    let characterIndex = 0;
    let typingTimer;
    let pauseTimer;

    function typeSnippet() {
      const snippet = responseSnippets[snippetIndex];
      characterIndex = 0;
      typingTimer = window.setInterval(() => {
        characterIndex += 1;
        setDemo({ code: snippet.code.slice(0, characterIndex), result: snippet.result });
        if (characterIndex === snippet.code.length) {
          window.clearInterval(typingTimer);
          pauseTimer = window.setTimeout(() => {
            snippetIndex = (snippetIndex + 1) % responseSnippets.length;
            setDemo({ code: '', result: responseSnippets[snippetIndex].result });
            typeSnippet();
          }, 1800);
        }
      }, 48);
    }

    typeSnippet();
    return () => {
      window.clearInterval(typingTimer);
      window.clearTimeout(pauseTimer);
    };
  }, [shouldReduceMotion]);

  return (
    <motion.div className="demo" variants={rise}>
      <div className="demo-topline"><span>RECENT EVENT</span><span className="record-id">INC-08F2A1</span></div>
      <div className="demo-title"><span className="severity-label critical">P1</span><b>Payment API latency</b></div>
      <p className="demo-service"><span className="prompt">/</span> payments-api</p>
      <div className="demo-timeline">
        <span className="timeline-node complete" />
        {/* <span className="timeline-line" /> */}
        <span className="timeline-node active" />
        <div><b>Investigating</b><small>Engineering team assigned just now</small></div>
      </div>
      <div className="demo-terminal" aria-label="Animated example response command">
        <div className="terminal-topline"><span>RESPONSE TERMINAL</span><span>PREVIEW</span></div>
        <div className="terminal-command"><span className="prompt">$</span><code>{shouldReduceMotion ? responseSnippets[0].code : demo.code}</code><span className="terminal-cursor" aria-hidden="true" /></div>
        <div className="terminal-output"><span>↳</span> {shouldReduceMotion ? responseSnippets[0].result : demo.result}</div>
      </div>
      <div className="demo-foot"><i /> RESPONSE TEAM ACTIVE <span>●●●</span></div>
    </motion.div>
  );
}

export default function Login({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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
    <main className="auth">
      <motion.section className="auth-intro" initial="hidden" animate="show"
        transition={{ staggerChildren: 0.12 }}>
        <motion.a className="logo" href="/" variants={rise}>
          <span className="brand-mark">&gt;_</span>
          <span>incident<span className="brand-dim">.tracker</span></span>
        </motion.a>
        <motion.div className="chip" variants={rise}><i /> INCIDENT RESPONSE PLATFORM</motion.div>
        <motion.p className="eyebrow" variants={rise}><span>YOUR OPERATIONS</span> / AT A GLANCE</motion.p>
        <motion.h1 className="title" variants={rise}>Stay ahead<br />of incidents.</motion.h1>
        <motion.p className="auth-copy" variants={rise}>
          A clear view of every event. One calm place to coordinate response and restore service.
        </motion.p>
        <DemoCard />
        <motion.p className="auth-caption" variants={rise}>
          <span className="prompt">&gt;_</span> Know what matters. Resolve what matters.
        </motion.p>
      </motion.section>

      <motion.div className="auth-form-wrap" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.15 }}>
        <motion.form className="card" onSubmit={submit}>
          <p className="eyebrow"><span>SECURE ACCESS</span> / AUTHENTICATION</p>
          <h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
          <p className="form-subtitle">{mode === 'login' ? 'Sign in to your operations workspace.' : 'Set up access for your response team.'}</p>

          <div className="tabs" aria-label="Choose authentication mode">
            {['login', 'register'].map(m => (
              <button type="button" key={m} className={`tab ${mode === m ? 'selected' : ''}`}
                aria-pressed={mode === m} onClick={() => { setMode(m); setError(''); }}>
                {mode === m && <motion.span layoutId="pill" className="pill" />}
                <span>{m === 'login' ? 'Sign in' : 'Register'}</span>
              </button>
            ))}
          </div>

          <AnimatePresence initial={false}>
            {mode === 'register' && (
              <motion.label className="field" key="name" htmlFor="auth-name"
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}>
                NAME
                <input id="auth-name" name="name" placeholder="Your name" value={form.name} onChange={change} required />
              </motion.label>
            )}
          </AnimatePresence>

          <label className="field">EMAIL ADDRESS
            <input name="email" type="email" autoComplete="email" placeholder="you@company.com"
              value={form.email} onChange={change} required />
          </label>
          <label className="field">PASSWORD
            <input name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              placeholder="At least 6 characters" value={form.password} onChange={change} required minLength={6} />
          </label>

          {error && <motion.p className="error" role="alert" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{error}</motion.p>}

          <motion.button className="primary auth-submit" disabled={loading} whileTap={{ scale: 0.98 }}>
            {loading ? 'Authenticating...' : mode === 'login' ? 'Open workspace' : 'Create account'}
            <span aria-hidden="true">→</span>
          </motion.button>
          <p className="secure-note"><span>▣</span> Your session is protected with secure, httpOnly authentication.</p>
        </motion.form>
      </motion.div>
    </main>
  );
}
