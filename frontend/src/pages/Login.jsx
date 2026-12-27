import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../services/api';
import AuthHero from '../components/common/AuthHero';
import PasswordInput from '../components/common/PasswordInput';
import Icon from '../components/common/Icon';
import chestImg from '../assets/workouts/chest.jpg';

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
    } catch (err) { setError(errMsg(err, 'Invalid email/username or password')); }
    finally { setBusy(false); }
  };
  return (
    <div className="auth-wrap">
      <AuthHero
        image={chestImg}
        title={<>Train harder.<br />Recover <em>smarter.</em></>}
        sub="Your workouts, attendance and weekly progress — beautifully organised, with a smart checklist that remembers what's left to train."
        perks={[
          ['dumbbell', 'Smart weekly checklist — finish the rest next session'],
          ['clock', 'One-tap check-in with live floor & session timer'],
          ['chart', 'BMI, calories & progress that actually motivate'],
        ]}
        stats={[['8', 'Muscle groups'], ['64+', 'Exercises'], ['7d', 'Smart rotation']]}
      />
      <section className="auth-panel">
        <div className="auth-box rise">
          <div className="eyebrow" style={{ marginBottom: 10 }}>Welcome back</div>
          <h2 style={{ fontSize: 32, marginBottom: 8 }}>Log in to your gym</h2>
          <p className="muted" style={{ marginTop: 0 }}>Pick up right where you left off — your week is saved.</p>
          {error && <div className="alert err" role="alert">{error}</div>}
          <form onSubmit={submit}>
            <div className="field">
              <label className="flabel" htmlFor="login-id">Email or username</label>
              <input id="login-id" className="input" type="text" required autoComplete="username" placeholder="Email or username (e.g. Magesh)" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            </div>
            <PasswordInput label="Password" id="login-pw" required autoComplete="current-password" placeholder="••••••••"
              value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
            <button className="btn btn-primary btn-lg btn-shimmer" style={{ width: '100%', marginTop: 6 }} disabled={busy}>
              {busy ? <><span className="btn-spinner" /> Logging in…</> : <>Log in <Icon name="arrow" size={17} /></>}
            </button>
          </form>
          <p className="muted small" style={{ textAlign: 'center', marginTop: 20 }}>
            New member? <Link to="/register" style={{ color: 'var(--accent)', fontWeight: 700 }}>Create an account</Link>
          </p>
          <p className="faint small" style={{ textAlign: 'center', marginTop: 10, display: 'flex', gap: 6, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="target" size={14} /> Secure sign-in · your sessions stay on this device
          </p>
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
