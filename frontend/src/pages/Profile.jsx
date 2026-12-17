import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { authApi, attendanceApi, workoutApi, errMsg } from '../services/api';
import StatCard from '../components/common/StatCard';
import { fmtDate } from '../utils/date';
import Avatar from '../components/common/Avatar';

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', phone: '', weightKg: '', heightCm: '', goal: '', gender: '', dateOfBirth: '' });
  const photoRef = useRef(null);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [stats, setStats] = useState(null);
  const [cycle, setCycle] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) setForm({ name: user.name || '', email: user.email || '', phone: user.phone || '', weightKg: user.weightKg || '', heightCm: user.heightCm || '', goal: user.goal || '', gender: user.gender || '', dateOfBirth: (user.dateOfBirth || '').slice(0, 10) });
    attendanceApi.stats(30).then(({ data }) => setStats(data)).catch(() => {});
    workoutApi.weekly().then(({ data }) => setCycle(data)).catch(() => {});
  }, [user]);

  const saveProfile = async (e) => {
    e.preventDefault(); setBusy(true); setMsg(''); setErr('');
    try {
      await authApi.updateProfile({ ...form, weightKg: form.weightKg ? Number(form.weightKg) : null, heightCm: form.heightCm ? Number(form.heightCm) : null });
      await refreshUser(); setMsg('Profile updated ✓');
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };

  const savePassword = async (e) => {
    e.preventDefault(); setErr(''); setMsg('');
    if (pw.newPassword !== pw.confirm) return setErr('New passwords do not match.');
    setBusy(true);
    try { await authApi.changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword }); setPw({ currentPassword: '', newPassword: '', confirm: '' }); setMsg('Password changed ✓'); }
    catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };

  const saveAvatar = async (avatar) => {
    setBusy(true); setErr(''); setMsg('');
    try { await authApi.updateProfile({ avatar }); await refreshUser(); setMsg(avatar ? 'Profile photo updated ✓' : 'Profile photo removed.'); }
    catch (e) { setErr(errMsg(e, 'Could not save photo — try a smaller image.')); }
    finally { setBusy(false); }
  };

  // Resize the chosen photo in-browser (max 512px) so it stays light for the API/DB
  const onPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 512 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      saveAvatar(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => setErr('That image could not be read. Please choose a JPG or PNG photo.');
    img.src = url;
    e.target.value = '';
  };

  const bmi = form.weightKg && form.heightCm ? (form.weightKg / Math.pow(form.heightCm / 100, 2)).toFixed(1) : null;
  const age = form.dateOfBirth ? Math.floor((Date.now() - new Date(`${form.dateOfBirth}T00:00:00`)) / (365.25 * 86400000)) : null;

  return (
    <div className="grid" style={{ gap: 18 }}>
      {msg && <div className="alert ok">{msg}</div>}
      {err && <div className="alert err">{err}</div>}

      <div className="card rise">
        <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
          <Avatar user={user} className="avatar" style={{ width: 76, height: 76, borderRadius: 20, fontSize: 24 }} />
          <div style={{ flex: 1, minWidth: 220 }}>
            <h2 style={{ fontSize: 25 }}>{user?.name}</h2>
            <p className="muted" style={{ margin: '5px 0 10px' }}>{user?.email} · Member since {fmtDate(user?.createdAt)}</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className="chip" style={{ textTransform: 'capitalize' }}>{user?.role}</span>
              {user?.gender && <span className="chip">{user.gender}</span>}
              {age != null && age >= 0 && <span className="chip">🎂 {age} yrs</span>}
              {user?.goal && <span className="chip">🎯 {user.goal}</span>}
              {bmi && <span className="chip">BMI {bmi}</span>}
              {user?.lastSeenAt && <span className="chip">Last active {fmtDate(user.lastSeenAt)}</span>}
            </div>
            <div className="photo-actions">
              <input ref={photoRef} type="file" accept="image/*" hidden onChange={onPhoto} />
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => photoRef.current?.click()} disabled={busy}>📷 {user?.avatar ? 'Change photo' : 'Add photo'}</button>
              {user?.avatar && <button type="button" className="btn btn-outline btn-sm" onClick={() => saveAvatar('')} disabled={busy}>Remove photo</button>}
            </div>
          </div>
        </div>
      </div>

      <div className="grid stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))' }}>
        <StatCard label="Check-ins (30d)" value={stats?.totalCheckIns ?? '—'} foot={`${stats?.activeDays || 0} active days`} icon="📅" tint="#7c6cff" />
        <StatCard label="Training time (30d)" value={stats ? `${Math.round((stats.totalMinutes || 0) / 60 * 10) / 10}h` : '—'} foot="Total minutes logged" icon="⏱" tint="#ffb020" />
        <StatCard label="This week" value={`${cycle?.percent || 0}%`} foot={`${cycle?.done || 0}/${cycle?.total || 0} exercises`} icon="🏋️" tint="#2ed573" />
        <StatCard label="BMI" value={bmi || '—'} foot={bmi ? (+bmi < 18.5 ? 'Underweight' : +bmi < 25 ? 'Healthy' : +bmi < 30 ? 'Overweight' : 'Obese') : 'Add height & weight'} icon="⚖️" tint="#ff6b81" />
      </div>

      <div className="grid two-col" style={{ alignItems: 'start' }}>
        <form className="card" onSubmit={saveProfile}>
          <h3>Personal details</h3><p className="hint" style={{ marginBottom: 16 }}>Shown to the gym admin for your member record.</p>
          <div className="field"><label className="flabel">Full name</label><input className="input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
          <div className="field"><label className="flabel">Email</label><input className="input" type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
          <div className="field"><label className="flabel">Phone</label><input className="input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="field"><label className="flabel">Gender</label>
              <select className="input" value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })}>
                <option value="">Select…</option><option>Male</option><option>Female</option><option>Other</option><option>Prefer not to say</option>
              </select></div>
            <div className="field"><label className="flabel">Date of birth</label><input className="input" type="date" value={form.dateOfBirth} onChange={e => setForm({ ...form, dateOfBirth: e.target.value })} /></div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="field"><label className="flabel">Weight (kg)</label><input className="input" type="number" min="20" max="300" value={form.weightKg} onChange={e => setForm({ ...form, weightKg: e.target.value })} /></div>
            <div className="field"><label className="flabel">Height (cm)</label><input className="input" type="number" min="100" max="250" value={form.heightCm} onChange={e => setForm({ ...form, heightCm: e.target.value })} /></div>
          </div>
          <div className="field"><label className="flabel">Training goal</label>
            <select className="input" value={form.goal} onChange={e => setForm({ ...form, goal: e.target.value })}>
              <option value="">Select a goal…</option><option>Build muscle & stay consistent</option><option>Lose fat, improve cardio</option><option>Strength — squat 120kg</option><option>General fitness & mobility</option>
            </select></div>
          <button className="btn btn-primary" disabled={busy}>Save profile</button>
        </form>

        <form className="card" onSubmit={savePassword}>
          <h3>Change password</h3><p className="hint" style={{ marginBottom: 16 }}>Secured with bcrypt on the server.</p>
          <div className="field"><label className="flabel">Current password</label><input className="input" type="password" required value={pw.currentPassword} onChange={e => setPw({ ...pw, currentPassword: e.target.value })} /></div>
          <div className="field"><label className="flabel">New password</label><input className="input" type="password" required value={pw.newPassword} onChange={e => setPw({ ...pw, newPassword: e.target.value })} /></div>
          <div className="field"><label className="flabel">Confirm new password</label><input className="input" type="password" required value={pw.confirm} onChange={e => setPw({ ...pw, confirm: e.target.value })} /></div>
          <button className="btn btn-outline" disabled={busy}>Update password</button>
        </form>
      </div>
    </div>
  );
}
