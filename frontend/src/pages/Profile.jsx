import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authApi, attendanceApi, workoutApi, favoritesApi, pushApi, errMsg } from '../services/api';
import { subscribeToPush, unsubscribeFromPush, currentSubscription, pushSupported } from '../services/push';
import { bmiInfo, caloriePlan, cycleKcal, ACTIVITY } from '../utils/fitness';
import StatCard from '../components/common/StatCard';
import { fmtDate } from '../utils/date';
import Avatar from '../components/common/Avatar';
import Icon from '../components/common/Icon';
import heroImg from '../assets/workouts/abs.jpg';

export default function Profile() {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();
  const [calc, setCalc] = useState({ heightCm: '', weightKg: '', gender: '', activityLevel: 'moderate', calGoal: 'maintain' });
  const [members, setMembers] = useState([]);
  const [favQuery, setFavQuery] = useState('');
  const [pushState, setPushState] = useState({ supported: pushSupported(), subscribed: false, busy: false });
  const [form, setForm] = useState({ name: '', email: '', phone: '', weightKg: '', heightCm: '', goal: '', gender: '', dateOfBirth: '' });
  const photoRef = useRef(null);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [stats, setStats] = useState(null);
  const [cycle, setCycle] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({ name: user.name || '', email: user.email || '', phone: user.phone || '', weightKg: user.weightKg || '', heightCm: user.heightCm || '', goal: user.goal || '', gender: user.gender || '', dateOfBirth: (user.dateOfBirth || '').slice(0, 10) });
      setCalc(c => ({ ...c, heightCm: user.heightCm || '', weightKg: user.weightKg || '', gender: user.gender || '', activityLevel: user.activityLevel || 'moderate' }));
    }
    attendanceApi.stats(30).then(({ data }) => setStats(data)).catch(() => {});
    workoutApi.weekly().then(({ data }) => setCycle(data)).catch(() => {});
    favoritesApi.members().then(({ data }) => setMembers(data)).catch(() => {});
    currentSubscription().then(s => setPushState(p => ({ ...p, subscribed: !!s }))).catch(() => {});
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

  // ---- BMI + calorie calculator (BMI, BMR, TDEE, macros, water, workout burn) ----
  const bmiData = bmiInfo(calc);
  const calcBmi = bmiData?.bmi || null;
  const bmiCat = bmiData ? { label: bmiData.category, color: bmiData.color } : null;
  const healthyMin = bmiData?.healthyMin ?? null;
  const healthyMax = bmiData?.healthyMax ?? null;
  const bmiDiff = bmiData ? (bmiData.bmi < 18.5
    ? `Gain ${bmiData.diffKg.toFixed(1)} kg to reach the healthy range`
    : bmiData.bmi >= 25 ? `Lose ${bmiData.diffKg.toFixed(1)} kg to reach the healthy range`
    : 'Within the healthy range — keep it up 💪') : '';
  const calPlan = caloriePlan({ ...calc, dateOfBirth: form.dateOfBirth || user?.dateOfBirth });
  const weekKcal = cycleKcal(cycle, user?.weightKg || calc.weightKg);
  const saveBmiToProfile = async () => {
    setBusy(true); setErr(''); setMsg('');
    try {
      await authApi.updateProfile({
        weightKg: calc.weightKg ? Number(calc.weightKg) : null,
        heightCm: calc.heightCm ? Number(calc.heightCm) : null,
        gender: calc.gender || undefined,
        activityLevel: calc.activityLevel,
      });
      await refreshUser(); setMsg('BMI details saved to your profile ✓');
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };

  // ---- Favorite members + push notifications ----
  const favIds = (user?.favorites || []).map(String);
  const toggleFavorite = async (id) => {
    setBusy(true); setErr('');
    try {
      if (favIds.includes(String(id))) await favoritesApi.remove(id); else await favoritesApi.add(id);
      await refreshUser();
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  const toggleNotify = async (enabled) => {
    setBusy(true); setErr(''); setMsg('');
    try {
      await pushApi.preferences(enabled);
      if (enabled) { await subscribeToPush(); setPushState(p => ({ ...p, subscribed: true })); }
      else { await unsubscribeFromPush(); setPushState(p => ({ ...p, subscribed: false })); }
      await refreshUser(); setMsg(enabled ? 'Favorite alerts ON — you’ll be notified when a favorite checks in/out 🔔' : 'Favorite alerts OFF.');
    } catch (e) { setErr(errMsg(e, 'Could not update notification settings — is push configured on the server?')); await refreshUser().catch(() => {}); }
    finally { setBusy(false); }
  };

  const bmi = form.weightKg && form.heightCm ? (form.weightKg / Math.pow(form.heightCm / 100, 2)).toFixed(1) : null;
  const age = form.dateOfBirth ? Math.floor((Date.now() - new Date(`${form.dateOfBirth}T00:00:00`)) / (365.25 * 86400000)) : null;

  return (
    <div className="grid" style={{ gap: 18 }}>
      {msg && <div className="alert ok">{msg}</div>}
      {err && <div className="alert err">{err}</div>}

      <nav className="cat-nav" aria-label="Profile sections">
        {[['#pf-overview', 'Overview'], ['#pf-bmi', 'BMI & calories'], ['#pf-favorites', 'Favorite members'], ['#pf-details', 'Personal details'], ['#pf-security', 'Security']].map(([href, label]) => (
          <a key={href} href={href}>{label}</a>
        ))}
      </nav>

      <div className="card profile-hero rise" id="pf-overview">
        <div className="profile-banner"><img src={heroImg} alt="" aria-hidden="true" /></div>
        <div className="profile-head">
          <Avatar user={user} className="avatar" style={{ width: 92, height: 92, borderRadius: 24, fontSize: 28 }} />
          <div style={{ flex: 1, minWidth: 220 }}>
            <h2 style={{ fontSize: 26 }}>{user?.name}</h2>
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
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => photoRef.current?.click()} disabled={busy}><Icon name="camera" size={15} /> {user?.avatar ? 'Change photo' : 'Add photo'}</button>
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

      <section className="card rise" id="pf-bmi">
        <div className="row-between" style={{ alignItems: 'flex-start' }}>
          <div>
            <h3>⚖️ BMI Calculator</h3>
            <p className="hint">Body Mass Index = weight (kg) ÷ height (m)². Enter your details to see where you stand.</p>
          </div>
          {calcBmi && (
            <div style={{ textAlign: 'right', flex: 'none' }}>
              <div className="bmi-num" style={{ color: bmiCat.color }}>{calcBmi.toFixed(1)}</div>
              <span className="chip" style={{ color: bmiCat.color, marginTop: 6 }}>{bmiCat.label}</span>
            </div>
          )}
        </div>

        <div className="bmi-gauge-wrap">
          <div className="bmi-gauge">
            <div className="bmi-seg" style={{ flexGrow: 4.5, background: '#38bdf8' }} />
            <div className="bmi-seg" style={{ flexGrow: 6.5, background: '#2ed573' }} />
            <div className="bmi-seg" style={{ flexGrow: 5, background: '#ffb020' }} />
            <div className="bmi-seg" style={{ flexGrow: 10, background: '#ff5c6c' }} />
            {calcBmi && <div className="bmi-marker" style={{ left: `${Math.min(100, Math.max(0, (calcBmi - 14) / 26 * 100))}%` }} />}
          </div>
          <div className="bmi-scale"><span>14</span><span>18.5</span><span>25</span><span>30</span><span>40+</span></div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 12, marginTop: 18 }}>
          <div className="field" style={{ marginBottom: 0 }}><label className="flabel">Height (cm)</label><input className="input" type="number" min="100" max="250" placeholder="178" value={calc.heightCm} onChange={e => setCalc({ ...calc, heightCm: e.target.value })} /></div>
          <div className="field" style={{ marginBottom: 0 }}><label className="flabel">Weight (kg)</label><input className="input" type="number" min="20" max="300" placeholder="78" value={calc.weightKg} onChange={e => setCalc({ ...calc, weightKg: e.target.value })} /></div>
          <div className="field" style={{ marginBottom: 0 }}><label className="flabel">Gender</label>
            <select className="input" value={calc.gender} onChange={e => setCalc({ ...calc, gender: e.target.value })}>
              <option value="">Select…</option><option>Male</option><option>Female</option><option>Other</option><option>Prefer not to say</option>
            </select></div>
          <div className="field" style={{ marginBottom: 0 }}><label className="flabel">Age (from DOB below)</label><input className="input" type="number" disabled value={calPlan?.age ?? ''} placeholder="—" /></div>
          <div className="field" style={{ marginBottom: 0 }}><label className="flabel">Activity level</label>
            <select className="input" value={calc.activityLevel} onChange={e => setCalc({ ...calc, activityLevel: e.target.value })}>
              {Object.entries(ACTIVITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select></div>
          <div className="field" style={{ marginBottom: 0 }}><label className="flabel">Calorie goal</label>
            <select className="input" value={calc.calGoal} onChange={e => setCalc({ ...calc, calGoal: e.target.value })}>
              <option value="lose">🔥 Lose fat (−500 kcal)</option><option value="maintain">⚖️ Maintain</option><option value="gain">💪 Gain muscle (+300 kcal)</option>
            </select></div>
        </div>

        {calcBmi && calPlan && (
          <div className="bmi-results">
            {[
              ['BMI Prime', bmiData.prime.toFixed(2), '1.00 = top of healthy range', '📏'],
              ['BMR (resting)', `${calPlan.bmr} kcal`, 'calories at complete rest', '😴'],
              ['TDEE (maintenance)', `${calPlan.tdee} kcal/day`, 'eat this to stay the same', '⚡'],
              [calc.calGoal === 'lose' ? 'Fat-loss target' : calc.calGoal === 'gain' ? 'Muscle-gain target' : 'Daily target', `${calPlan.targetCalories} kcal`, `${calPlan.delta > 0 ? '+' : ''}${calPlan.delta} kcal vs maintenance`, '🎯'],
              ['Protein', `${calPlan.proteinG} g/day`, '≈ 2.0 g per kg bodyweight', '🥩'],
              [`Carbs / Fats`, `${calPlan.carbsG}g / ${calPlan.fatG}g`, 'remaining calories split', '🍚'],
              ['Water', `${(calPlan.waterMl / 1000).toFixed(1)} L/day`, `≈ ${calPlan.waterGlasses} glasses (35 ml/kg)`, '💧'],
              ['Burned this week', `~${weekKcal} kcal`, `${cycle?.done || 0}/${cycle?.total || 0} exercises · from logged sets×reps`, '🔥'],
            ].map(([label, value, foot, icon]) => (
              <div key={label} className="bmi-result"><div className="small muted">{icon} {label}</div><div className="bmi-result-val">{value}</div><div className="faint small">{foot}</div></div>
            ))}
          </div>
        )}

        <div className="row-between" style={{ marginTop: 16 }}>
          <p className="muted small" style={{ margin: 0, maxWidth: 560 }}>
            {calcBmi && healthyMin
              ? <><b style={{ color: 'var(--text)' }}>Healthy weight:</b> {healthyMin.toFixed(1)}–{healthyMax.toFixed(1)} kg · {bmiDiff}{calPlan && <> · At ~{calPlan.targetCalories} kcal/day you'd {calc.calGoal === 'lose' ? 'lose ≈0.5 kg/week' : calc.calGoal === 'gain' ? 'gain lean mass steadily' : 'maintain weight'} (estimate, not medical advice).</>}</>
              : 'Enter height & weight (add DOB below for exact BMR) — BMI, BMR, TDEE, macros, water and calories burned appear instantly.'}
          </p>
          <button type="button" className="btn btn-primary btn-sm" onClick={saveBmiToProfile} disabled={busy || !calcBmi} style={{ flex: 'none' }}>Save to my profile</button>
        </div>
      </section>

      {/* ---------- Favorite members + push notifications ---------- */}
      <section className="card rise" id="pf-favorites">
        <div className="row-between" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div>
            <h3>⭐ Favorite members</h3>
            <p className="hint">Star a member and — with alerts ON — you'll get a push the moment they check in or out. You'll never be notified about yourself.</p>
          </div>
          <label className="notify-toggle">
            <span>{user?.notifyFavorites === false ? '🔕 Favorite alerts OFF' : '🔔 Favorite alerts ON'}</span>
            <input type="checkbox" checked={user?.notifyFavorites !== false} disabled={busy || !pushState.supported && user?.notifyFavorites !== false}
              onChange={e => toggleNotify(e.target.checked)} />
          </label>
        </div>
        {!pushState.supported && <p className="hint" style={{ marginTop: 8 }}>⚠️ This browser doesn't support push (needs HTTPS + Chrome/Edge/Safari PWA install).</p>}
        {pushState.supported && !pushState.subscribed && user?.notifyFavorites !== false && (
          <button type="button" className="btn btn-primary btn-sm" style={{ marginTop: 12 }} onClick={() => toggleNotify(true)} disabled={busy}>🔔 Enable Notifications</button>
        )}
        <input className="input" style={{ marginTop: 14 }} placeholder="🔎 Search members to favorite…" value={favQuery} onChange={e => setFavQuery(e.target.value)} />
        <div className="fav-list">
          {members.filter(m => !favQuery || m.name.toLowerCase().includes(favQuery.toLowerCase())).slice(0, 30).map(m => {
            const isFav = favIds.includes(String(m._id));
            return (
              <div key={m._id} className="fav-row">
                <Avatar user={m} className="avatar sm" />
                <div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 14 }}>{m.name}</b><div className="faint small">{m.isInside ? '🟢 Inside now' : 'Away'} · {m.role}</div></div>
                <button type="button" className={`fav-star ${isFav ? 'on' : ''}`} disabled={busy} onClick={() => toggleFavorite(m._id)} title={isFav ? 'Remove from favorites' : 'Add to favorites'}>{isFav ? '★' : '☆'}</button>
              </div>
            );
          })}
          {members.length === 0 && <p className="hint" style={{ marginTop: 10 }}>No other members yet — favorites appear here once people join.</p>}
        </div>
        <p className="faint small" style={{ marginTop: 8 }}>{favIds.length} favorite{favIds.length === 1 ? '' : 's'} · alerts go only to people who favorited you.</p>
      </section>

      <div className="grid two-col" style={{ alignItems: 'start' }}>
        <form className="card" onSubmit={saveProfile} id="pf-details">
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

        <form className="card" onSubmit={savePassword} id="pf-security">
          <h3>Change password</h3><p className="hint" style={{ marginBottom: 16 }}>Secured with bcrypt on the server.</p>
          <div className="field"><label className="flabel">Current password</label><input className="input" type="password" required value={pw.currentPassword} onChange={e => setPw({ ...pw, currentPassword: e.target.value })} /></div>
          <div className="field"><label className="flabel">New password</label><input className="input" type="password" required value={pw.newPassword} onChange={e => setPw({ ...pw, newPassword: e.target.value })} /></div>
          <div className="field"><label className="flabel">Confirm new password</label><input className="input" type="password" required value={pw.confirm} onChange={e => setPw({ ...pw, confirm: e.target.value })} /></div>
          <button className="btn btn-outline" disabled={busy}>Update password</button>
        </form>
      </div>

      <div className="card">
        <div className="row-between">
          <div>
            <h3>Account</h3>
            <p className="hint" style={{ margin: '4px 0 0' }}>Sign out of Body Life Fitness Center on this device.</p>
          </div>
          <button type="button" className="btn btn-outline" onClick={() => { logout(); navigate('/login', { replace: true }); }}>⎋ Log out</button>
        </div>
      </div>
    </div>
  );
}
