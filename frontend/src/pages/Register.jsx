import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../services/api';
import AuthHero from '../components/common/AuthHero';
import PasswordInput from '../components/common/PasswordInput';
import Icon from '../components/common/Icon';
import { bmiInfo } from '../utils/fitness';
import legsImg from '../assets/workouts/legs.jpg';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', phone: '', weightKg: '', heightCm: '', goal: '', gender: '', dateOfBirth: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const bmi = useMemo(() => bmiInfo(form), [form.weightKg, form.heightCm]); // eslint-disable-line react-hooks/exhaustive-deps
  const pwMatch = form.confirm ? form.password === form.confirm : null;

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
      <AuthHero
        image={legsImg}
        title={<>Start your<br /><em>first week</em> strong.</>}
        sub="Create your member account and your weekly workout checklist is generated automatically — complete a few exercises today, finish the rest next session."
        perks={[
          ['zap', 'Personal weekly plan generated instantly'],
          ['scale', 'BMI & calorie targets from day one'],
          ['bell', 'Alerts when your favorite members train'],
        ]}
        stats={[['Mon–Sun', 'Weekly cycle'], ['🔥', 'Kcal tracking'], ['∞', 'History kept']]}
      />
      <section className="auth-panel">
        <div className="auth-box auth-box-wide rise">
          <div className="eyebrow" style={{ marginBottom: 10 }}>Join the gym</div>
          <h2 style={{ fontSize: 30, marginBottom: 8 }}>Create account</h2>
          <p className="muted" style={{ marginTop: 0 }}>Join Body Life Fitness Center in under a minute.</p>
          {error && <div className="alert err" role="alert">{error}</div>}
          <form onSubmit={submit}>
            <div className="field"><label className="flabel" htmlFor="reg-name">Full name</label><input id="reg-name" className="input" required placeholder="Alex Morgan" value={form.name} onChange={set('name')} /></div>
            <div className="field"><label className="flabel" htmlFor="reg-email">Email</label><input id="reg-email" className="input" type="email" required placeholder="you@gym.com" value={form.email} onChange={set('email')} /></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <PasswordInput strength label="Password" required value={form.password} onChange={set('password')} placeholder="Min. 6 chars" style={{ marginBottom: 16 }} />
              <div>
                <PasswordInput label="Confirm" required value={form.confirm} onChange={set('confirm')} placeholder="Repeat password" style={{ marginBottom: pwMatch === false ? 4 : 16 }} />
                {pwMatch === false && <div className="small" style={{ color: 'var(--bad)', fontWeight: 700, marginBottom: 12 }}>Passwords don't match yet</div>}
                {pwMatch === true && <div className="small" style={{ color: 'var(--good)', fontWeight: 700, marginBottom: 12, display: 'flex', gap: 5, alignItems: 'center' }}><Icon name="check" size={13} /> Passwords match</div>}
              </div>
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
            {bmi && (
              <div className="alert ok" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Icon name="scale" size={18} />
                <span>Your BMI estimate: <b style={{ fontFamily: 'var(--num)' }}>{bmi.bmi.toFixed(1)}</b> · {bmi.category} — full calorie plan unlocks in your profile.</span>
              </div>
            )}
            <button className="btn btn-primary btn-lg btn-shimmer" style={{ width: '100%' }} disabled={busy}>
              {busy ? <><span className="btn-spinner" /> Creating…</> : <>Create account <Icon name="arrow" size={17} /></>}
            </button>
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
