import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../services/api';
import gymLogo from '../assets/gym-logo.svg';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', phone: '', weightKg: '', heightCm: '', goal: '', gender: '', dateOfBirth: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (form.password.length < 6) return setError('Password must be at least 6 characters.');
    if (form.password !== form.confirm) return setError('Passwords do not match.');
    setBusy(true);
    try {
      const { confirm, ...payload } = form;
      await register({ ...payload, weightKg: payload.weightKg ? Number(payload.weightKg) : undefined, heightCm: payload.heightCm ? Number(payload.heightCm) : undefined });
      setSuccess(true);
      setTimeout(() => navigate('/dashboard', { replace: true }), 1650);
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <div className="auth-wrap">
      <section className="auth-hero">
        <div className="orb orb1" /><div className="orb orb2" />
        <div className="brand" style={{ padding: 0, position: 'relative' }}><img className="brand-mark brand-logo" src={gymLogo} alt="Body Life Fitness Center gym logo" /><div><b>Body Life</b><small>Fitness Center</small></div></div>
        <div>
          <h1>Start your<br /><em>first week</em> strong.</h1>
          <p style={{ color: '#aab3c5', maxWidth: 440, lineHeight: 1.65 }}>Create your member account and your weekly workout checklist is generated automatically — complete a few exercises today, finish the rest next session.</p>
        </div>
        <div className="small" style={{ color: '#7d8698' }}>© {new Date().getFullYear()} Body Life Fitness Center. Developed by <b style={{ color: '#c8f31d' }}>Magesh Kumar E</b> · Magesh Creation</div>
      </section>
      <section className="auth-panel">
        <div className="auth-box rise">
          <h2 style={{ fontSize: 28, marginBottom: 6 }}>Create account</h2>
          <p className="muted" style={{ marginTop: 0 }}>Join Body Life Fitness Center.</p>
          {error && <div className="alert err">{error}</div>}
          <form onSubmit={submit}>
            <div className="field"><label className="flabel">Full name</label><input className="input" required placeholder="Alex Morgan" value={form.name} onChange={set('name')} /></div>
            <div className="field"><label className="flabel">Email</label><input className="input" type="email" required placeholder="you@gym.com" value={form.email} onChange={set('email')} /></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="field"><label className="flabel">Password</label><input className="input" type="password" required value={form.password} onChange={set('password')} placeholder="Min. 6 chars" /></div>
              <div className="field"><label className="flabel">Confirm</label><input className="input" type="password" required value={form.confirm} onChange={set('confirm')} placeholder="Repeat" /></div>
              <div className="field"><label className="flabel">Phone <span className="faint">(optional)</span></label><input className="input" value={form.phone} onChange={set('phone')} placeholder="+1 …" /></div>
              <div className="field"><label className="flabel">Goal</label>
                <select className="input" value={form.goal} onChange={set('goal')}>
                  <option value="">Select a goal…</option><option>Build muscle & stay consistent</option><option>Lose fat, improve cardio</option><option>Strength — squat 120kg</option><option>General fitness & mobility</option>
                </select></div>
              <div className="field"><label className="flabel">Weight (kg)</label><input className="input" type="number" min="20" max="300" value={form.weightKg} onChange={set('weightKg')} placeholder="78" /></div>
              <div className="field"><label className="flabel">Height (cm)</label><input className="input" type="number" min="100" max="250" value={form.heightCm} onChange={set('heightCm')} placeholder="178" /></div>
              <div className="field"><label className="flabel">Gender</label>
                <select className="input" value={form.gender} onChange={set('gender')}>
                  <option value="">Select…</option><option>Male</option><option>Female</option><option>Other</option><option>Prefer not to say</option>
                </select></div>
              <div className="field"><label className="flabel">Date of birth</label><input className="input" type="date" value={form.dateOfBirth} onChange={set('dateOfBirth')} /></div>
            </div>
            <button className="btn btn-primary btn-lg btn-shimmer" style={{ width: '100%' }} disabled={busy}>{busy ? <><span className="btn-spinner" /> Creating…</> : 'Create account →'}</button>
          </form>
          <p className="muted small" style={{ textAlign: 'center', marginTop: 18 }}>Already a member? <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 700 }}>Log in</Link></p>
        </div>
      </section>
      {success && (
        <div className="session-overlay">
          <div className="session-card">
            <div className="session-check"><svg viewBox="0 0 52 52" className="check-svg"><path d="M14 27l8 8 16-16" /></svg></div>
            <h2 style={{ fontSize: 24 }}>Account created!</h2>
            <p className="muted" style={{ marginTop: 8 }}>Welcome to Body Life Fitness Center…</p>
            <div className="session-bar"><div /></div>
          </div>
        </div>
      )}
    </div>
  );
}
