import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../services/api';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [successUser, setSuccessUser] = useState(null);

  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const user = await login(form.email.trim(), form.password);
      setSuccessUser(user);
      setTimeout(() => navigate(user.role === 'admin' ? '/admin' : '/dashboard', { replace: true }), 1650);
    } catch (err) { setError(errMsg(err, 'Invalid email or password')); }
    finally { setBusy(false); }
  };
  const fillDemo = (email, password) => setForm({ email, password });

  return (
    <div className="auth-wrap">
      <section className="auth-hero">
        <div className="orb orb1" /><div className="orb orb2" />
        <div className="brand" style={{ padding: 0, position: 'relative' }}><div className="brand-mark">B</div><div><b>Body Life</b><small>Fitness Center</small></div></div>
        <div>
          <h1>Train harder.<br />Recover <em>smarter.</em></h1>
          <p style={{ color: '#aab3c5', maxWidth: 440, lineHeight: 1.65 }}>Your workouts, attendance and weekly progress — beautifully organised, now with a smart checklist that remembers what's left to train.</p>
          <div style={{ display: 'flex', gap: 10, marginTop: 22, flexWrap: 'wrap' }}>
            {['8 workout categories', 'Smart weekly checklist', 'Live attendance'].map(t => <span key={t} className="chip" style={{ background: 'rgba(255,255,255,.08)', borderColor: 'rgba(255,255,255,.14)', color: '#e6eaf2' }}>{t}</span>)}
          </div>
        </div>
        <div className="small" style={{ color: '#7d8698' }}>© {new Date().getFullYear()} Body Life Fitness Center. Developed by <b style={{ color: '#c8f31d' }}>Magesh Kumar E</b></div>
      </section>
      <section className="auth-panel">
        <div className="auth-box rise">
          <h2 style={{ fontSize: 28, marginBottom: 6 }}>Welcome back</h2>
          <p className="muted" style={{ marginTop: 0 }}>Log in to your gym account.</p>
          {error && <div className="alert err">{error}</div>}
          <form onSubmit={submit}>
            <div className="field"><label className="flabel">Email</label>
              <input className="input" type="email" required placeholder="you@gym.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
            <div className="field"><label className="flabel">Password</label>
              <input className="input" type="password" required placeholder="••••••••" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></div>
            <button className="btn btn-primary btn-lg btn-shimmer" style={{ width: '100%' }} disabled={busy}>{busy ? <><span className="btn-spinner" /> Logging in…</> : 'Log in →'}</button>
          </form>
          <p className="muted small" style={{ textAlign: 'center', marginTop: 18 }}>New member? <Link to="/register" style={{ color: 'var(--accent)', fontWeight: 700 }}>Create an account</Link></p>
          <div className="demo-box">
            <div style={{ fontWeight: 800, marginBottom: 6 }}>Demo accounts <span className="faint" style={{ fontWeight: 500 }}>(after running the seed)</span></div>
            <div>Admin: <span className="muted">admin@gym.com / Admin123!</span> <button onClick={() => fillDemo('admin@gym.com', 'Admin123!')}>Fill</button></div>
            <div style={{ marginTop: 4 }}>Member: <span className="muted">member@gym.com / Member123!</span> <button onClick={() => fillDemo('member@gym.com', 'Member123!')}>Fill</button></div>
          </div>
        </div>
      </section>
      {successUser && (
        <div className="session-overlay">
          <div className="session-card">
            <div className="session-check"><svg viewBox="0 0 52 52" className="check-svg"><path d="M14 27l8 8 16-16" /></svg></div>
            <h2 style={{ fontSize: 24 }}>Welcome back{successUser.name ? `, ${successUser.name.split(' ')[0]}` : ''}!</h2>
            <p className="muted" style={{ marginTop: 8 }}>Opening Body Life Fitness Center…</p>
            <div className="session-bar"><div /></div>
          </div>
        </div>
      )}
    </div>
  );
}
