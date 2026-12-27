import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { workoutApi, errMsg } from '../services/api';
import ExerciseRow from '../components/workout/ExerciseRow';
import ExerciseGuide from '../components/workout/ExerciseGuide';
import { useAuth } from '../context/AuthContext';
import { cycleKcal } from '../utils/fitness';
import { todayKey } from '../utils/date';
import { categoryImage as CAT_IMAGES_FN } from '../components/workout/categoryImages';
import ProgressRing from '../components/common/ProgressRing';
import EmptyState from '../components/common/EmptyState';
import Icon from '../components/common/Icon';
import shouldersImg from '../assets/workouts/shoulders.jpg';

const CAT_META = {
  Chest: ['🫁', '#f0655a'], Back: ['🦍', '#4f9cf9'], Shoulders: ['🏔️', '#ffb020'], Biceps: ['💪', '#a55eea'],
  Triceps: ['🔱', '#2ed573'], Legs: ['🦵', '#ff6b81'], Abs: ['🧲', '#1dd1a1'], Cardio: ['❤️', '#ff4757'],
};

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Workout() {
  const { user } = useAuth();
  const [cycle, setCycle] = useState(null);
  const [guide, setGuide] = useState(null); // {exercise, categoryName}
  const [library, setLibrary] = useState([]);
  const [plan, setPlan] = useState({ planMode: 'fixed', weeklyExerciseCount: 4, customPlan: [] });
  const [planBusy, setPlanBusy] = useState(false);
  const [showPlan, setShowPlan] = useState(false);
  const [filter, setFilter] = useState('all'); // all | remaining | done
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [busyId, setBusyId] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [{ data }, planRes, libRes] = await Promise.allSettled([
        workoutApi.weekly(todayKey()), workoutApi.myPlan(), workoutApi.categories(),
      ]).then(r => r.map(x => x.status === 'fulfilled' ? x.value : { data: null }));
      setCycle(data);
      if (planRes.data) setPlan({ planMode: planRes.data.planMode || 'fixed', weeklyExerciseCount: planRes.data.weeklyExerciseCount || 4, customPlan: planRes.data.customPlan || [] });
      if (libRes.data) setLibrary(libRes.data);
    } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
  }, []);

  const savePlan = async () => {
    setPlanBusy(true); setError('');
    try {
      const customPlan = plan.planMode === 'custom'
        ? library.map(c => {
            const picked = (plan.customPlan.find(p => String(p.category) === String(c._id))?.exerciseIds || []).map(String);
            return picked.length ? { category: c._id, categoryName: c.name, exerciseIds: picked } : null;
          }).filter(Boolean)
        : [];
      const { data } = await workoutApi.saveMyPlan({ planMode: plan.planMode, weeklyExerciseCount: Number(plan.weeklyExerciseCount), customPlan });
      setCycle(data);
      setToast(`Plan saved (${data.planMode})${data.rotationLabel ? ` · ${data.rotationLabel}` : ''}${data.appliedFrom?.startsWith('next') ? ' — applies from next week, this week already started.' : ' — applied to this week.'}`);
      setShowPlan(false);
    } catch (e) { setError(errMsg(e)); } finally { setPlanBusy(false); }
  };

  const toggleCustomExercise = (catId, exId) => setPlan(p => {
    const next = (p.customPlan || []).map(x => ({ ...x }));
    let entry = next.find(x => String(x.category) === String(catId));
    if (!entry) { entry = { category: catId, exerciseIds: [] }; next.push(entry); }
    entry.exerciseIds = entry.exerciseIds.map(String).includes(String(exId))
      ? entry.exerciseIds.filter(id => String(id) !== String(exId)) : [...entry.exerciseIds, exId];
    return { ...p, customPlan: next };
  });
  useEffect(() => { load(); }, [load]);

  const onToggle = async (categoryId, exerciseId, completed) => {
    setBusyId(exerciseId); setError('');
    try {
      const { data } = await workoutApi.toggle({ categoryId, exerciseId, completed });
      setCycle(data);
      setToast(completed ? 'Exercise completed ✓ — saved to this week.' : 'Exercise reopened — it will show as pending again.');
    } catch (e) { setError(errMsg(e)); } finally { setBusyId(''); }
  };

  const onLog = async (categoryId, exerciseId, payload) => {
    setBusyId(exerciseId);
    try {
      const { data } = await workoutApi.log({ categoryId, exerciseId, ...payload });
      setCycle(data); setToast(`Logged ${payload.sets} sets × ${payload.reps} reps${payload.weightKg ? ` @ ${payload.weightKg}kg` : ''} ✓`);
    } catch (e) { setError(errMsg(e)); } finally { setBusyId(''); }
  };

  const startNewWeekEarly = async () => {
    if (!confirm('Start next week\'s fresh checklist now? This week\'s records stay saved in your history.')) return;
    try { const { data } = await workoutApi.newWeek(); setCycle(data); setToast('Next week\'s checklist created — previous weeks are preserved in History.'); await load(); }
    catch (e) { setError(errMsg(e)); }
  };

  const categories = useMemo(() => {
    if (!cycle) return [];
    return cycle.categories.map(cat => ({
      ...cat,
      visible: cat.exercises.filter(e =>
        (filter === 'all' || (filter === 'remaining' ? !e.completed : e.completed)) &&
        (!query || e.name.toLowerCase().includes(query.toLowerCase()))),
    })).filter(c => c.visible.length);
  }, [cycle, filter, query]);

  // Auto-dismiss toast + today's focus (matches the Mon–Sat rotation in the 7-day strip)
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 5000); return () => clearTimeout(t); }, [toast]);
  const todayIdx = (new Date().getDay() + 6) % 7; // Mon=0 … Sun=6

  if (loading) return <div className="spinner" />;
  if (!cycle) return <div className="alert err">{error || 'Could not load your workout plan.'}</div>;

  return (
    <div className="grid" style={{ gap: 18 }}>
      {toast && <div className="alert ok">{toast}</div>}
      {error && <div className="alert err">{error}</div>}

      {cycle.percent === 100 && (
        <div className="celebration" role="status">
          <span className="quick-ic" style={{ background: 'var(--warn)', color: '#1c1403' }}><Icon name="trophy" size={22} /></span>
          <div><b>Week complete — champion!</b><div className="small" style={{ opacity: .85 }}>Every exercise done. History is saved forever — start next week whenever you're ready.</div></div>
        </div>
      )}
      <div className="hero-card rise">
        <img className="hero-bg" src={shouldersImg} alt="" aria-hidden="true" />
        <div className="hero-shade" aria-hidden="true" />
        <div>
          <div className="row-between">
            <div>
              <div className="eyebrow">Week of {cycle.weekLabel}</div>
              <h2 className="hero-title">{cycle.percent === 100 ? 'Week complete — champion! 🏆' : `${cycle.done} of ${cycle.total} exercises done`}</h2>
              <p style={{ color: '#b6beca', margin: 0, maxWidth: 560, lineHeight: 1.6 }}>
                {cycle.planMode === 'custom' ? '🛠 Custom plan' : `🔁 Fixed rotation${cycle.rotationLabel ? ` · ${cycle.rotationLabel}` : ''}`} · {cycle.total} exercises this week.
                Tick what you finish today — completed exercises are always preserved.
              </p>
              <div className="stat-inline" style={{ marginTop: 14 }}>
                <div className="si"><b>{cycle.done}/{cycle.total}</b><span>Done</span></div>
                <div className="si"><b>{cycle.total - cycle.done}</b><span>Remaining</span></div>
                <div className="si"><b>~{cycleKcal(cycle, user?.weightKg)} kcal</b><span>Burned this week</span></div>
              </div>
              {cycle.nextWeekNames?.length > 0 && <p style={{ color: '#c8f31d', margin: '10px 0 0', fontSize: 13 }}>Next week brings the other set: {cycle.nextWeekNames.slice(0, 6).join(', ')}{cycle.nextWeekNames.length > 6 ? ` +${cycle.nextWeekNames.length - 6} more` : ''} — no repeats of this week's work.</p>}
            </div>
            <ProgressRing percent={cycle.percent} size={132} label="This week" />
          </div>
          <div className="progress" style={{ marginTop: 18, background: 'rgba(255,255,255,.12)' }}><div style={{ width: `${cycle.percent}%` }} /></div>
          <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
            <Link to="/workout-history" className="btn btn-outline btn-sm" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.25)' }}>↺ History</Link>
            <button className="btn btn-ghost btn-sm" onClick={startNewWeekEarly}>Start next week early</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setShowPlan(v => !v)}>🗓 {showPlan ? 'Hide plan' : '1-week plan: fixed / custom'}</button>
          </div>
        </div>
      </div>

      {/* 7-day view: categories rotate Mon–Sat, Sunday rest */}
      <div className="card week-strip-card">
        <h3>🗓 This week's 7-day plan</h3>
        <p className="hint" style={{ marginBottom: 12 }}>{cycle.planMode === 'custom' ? 'Your custom picks for this week.' : `Fixed rotation — ${cycle.rotationLabel || 'full library'} this week, a different set next week.`}</p>
        <div className="week-strip">
          {DAYS.map((d, i) => {
            const cats = i === 6 ? [] : cycle.categories.filter((_, ci) => ci % 6 === i);
            const todayIdx = (new Date().getDay() + 6) % 7;
            return (
              <div key={d} className={`week-day ${i === todayIdx ? 'today' : ''}`}>
                <b>{d}{i === todayIdx ? ' · today' : ''}</b>
                {i === 6 ? <span className="faint small">Rest & recover 😴</span>
                  : cats.length ? cats.map(c => <span key={c._id} className="small">{(CAT_META[c.categoryName]?.[0] || '🏋️')} {c.categoryName} ({c.exercises.length})</span>)
                  : <span className="faint small">—</span>}
              </div>
            );
          })}
        </div>
      </div>

      {showPlan && (
        <div className="card rise plan-card">
          <h3>🛠 Customize your 1-week plan</h3>
          <p className="hint" style={{ marginBottom: 14 }}>
            <b>Fixed:</b> pick how many exercises per muscle per week — the rest automatically becomes next week's plan (e.g. 8 chest moves, 4 this week, the other 4 next week).
            <b> Custom:</b> hand-pick the exact exercises for this week.
          </p>
          <div className="filter-chips" style={{ marginBottom: 14 }}>
            {[['fixed', '🔁 Fixed rotation'], ['custom', '🎚 Custom picks']].map(([v, l]) =>
              <button key={v} className={`fchip ${plan.planMode === v ? 'active' : ''}`} onClick={() => setPlan(p => ({ ...p, planMode: v }))}>{l}</button>)}
          </div>
          {plan.planMode === 'fixed' && (
            <div className="field" style={{ maxWidth: 320 }}>
              <label className="flabel">Exercises per muscle group / week</label>
              <select className="input" value={plan.weeklyExerciseCount} onChange={e => setPlan(p => ({ ...p, weeklyExerciseCount: e.target.value }))}>
                {[1, 2, 3, 4, 5, 6, 8].map(n => <option key={n} value={n}>{n} per week{n === 4 ? ' (recommended)' : ''}</option>)}
              </select>
              <p className="hint" style={{ marginTop: 6 }}>With the 8-exercise library, 4/week alternates Week A ↔ Week B automatically.</p>
            </div>
          )}
          {plan.planMode === 'custom' && (
            <div className="grid" style={{ gap: 10 }}>
              {loading ? <div className="spinner" /> : library.length === 0 ? <p className="hint">Loading exercise library…</p> :
                library.map(c => (
                  <div key={c._id} className="custom-cat">
                    <b>{CAT_META[c.name]?.[0] || '🏋️'} {c.name}</b>
                    <div className="filter-chips" style={{ marginTop: 8 }}>
                      {(c.exercises || []).map(ex => {
                        const on = (plan.customPlan.find(p => String(p.category) === String(c._id))?.exerciseIds || []).map(String).includes(String(ex._id));
                        return <button key={ex._id} type="button" className={`fchip ${on ? 'active' : ''}`} onClick={() => toggleCustomExercise(c._id, ex._id)}>{on ? '✓ ' : ''}{ex.name}</button>;
                      })}
                    </div>
                  </div>
                ))}
            </div>
          )}
          <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
            <button className="btn btn-primary btn-sm" onClick={savePlan} disabled={planBusy}>{planBusy ? 'Saving…' : 'Save plan'}</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setShowPlan(false)}>Cancel</button>
          </div>
        </div>
      )}

      <div className="sticky-toolbar">
        <div className="row-between" style={{ flexWrap: 'wrap' }}>
          <div className="filter-chips">
            {[['all', `All (${cycle.total})`], ['remaining', `⏳ Remaining (${cycle.total - cycle.done})`], ['done', `✓ Completed (${cycle.done})`]].map(([v, l]) =>
              <button key={v} className={`fchip ${filter === v ? 'active' : ''}`} onClick={() => setFilter(v)}>{l}</button>)}
          </div>
          <div className="search-wrap workout-search">
            <Icon name="search" size={16} />
            <input className="input" placeholder="Search exercises…" value={query} onChange={e => setQuery(e.target.value)} aria-label="Search exercises" />
          </div>
        </div>
        <nav className="cat-nav" style={{ marginTop: 12 }} aria-label="Jump to muscle group">
          {cycle.categories.map(c => {
            const [icon] = CAT_META[c.categoryName] || ['🏋️'];
            const done = c.exercises.filter(e => e.completed).length;
            return (
              <a key={c._id} href={`#cat-${c._id}`}>{icon} {c.categoryName} <span className="faint">{done}/{c.exercises.length}</span></a>
            );
          })}
        </nav>
      </div>

      {categories.length === 0 && <div className="card"><EmptyState icon={filter === 'remaining' ? 'trophy' : 'search'} title={filter === 'remaining' ? 'Nothing left — every exercise is completed!' : 'No exercises match'} hint={filter === 'remaining' ? 'Week fully ticked off. Start next week when you are ready, or review your history.' : 'Try a different search or filter.'} action={filter === 'remaining' ? <Link to="/workout-history" className="btn btn-primary btn-sm">View history</Link> : null} /></div>}

      <div className="grid two-col" style={{ alignItems: 'start' }}>
        {categories.map((cat, ci) => {
          const [icon, color] = CAT_META[cat.categoryName] || ['🏋️', '#7c6cff'];
          const done = cat.exercises.filter(e => e.completed).length;
          const isToday = todayIdx < 6 && cycle.categories.findIndex(c => c._id === cat._id) % 6 === todayIdx;
          return (
            <section key={cat._id} className={`card rise workout-card ${isToday ? 'today-focus' : ''}`} id={`cat-${cat._id}`}>
              <div className="cat-banner">
                <img src={CAT_IMAGES_FN(cat.categoryName)} alt={`${cat.categoryName} workout`} loading="lazy" />
                <div className="cat-banner-overlay">
                  <div className="cat-banner-title">
                    <span className="cat-banner-ic" style={{ background: color }}>{icon}</span>
                    <div>
                      <h3>{cat.categoryName}</h3>
                      <div>{done}/{cat.exercises.length} completed this week</div>
                    </div>
                  </div>
                  {isToday && <span className="chip amber today-badge">📅 Today's focus</span>}
                  <span className="chip cat-pct">{Math.round(done / Math.max(1, cat.exercises.length) * 100)}%</span>
                </div>
              </div>
              <div className="workout-card-body">
                <div className="progress" style={{ marginBottom: 8 }}><div style={{ width: `${cat.exercises.length ? done / cat.exercises.length * 100 : 0}%`, background: color }} /></div>
                {cat.visible.map(ex => (
                  <ExerciseRow key={ex._id} categoryId={cat._id} categoryName={cat.categoryName} exercise={ex} onToggle={onToggle} onLog={onLog} busy={busyId === ex._id} weightKg={user?.weightKg} onGuide={(exercise) => setGuide({ exercise, categoryName: cat.categoryName, categoryId: cat._id, siblings: cat.exercises })} />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {guide && <ExerciseGuide exercise={guide.exercise} categoryName={guide.categoryName} siblings={guide.siblings || []} weightKg={user?.weightKg}
        onSelectExercise={(exercise) => setGuide(g => ({ ...g, exercise }))}
        onMarkDone={(exercise) => onToggle(guide.categoryId, exercise._id, true)}
        onClose={() => setGuide(null)} />}
    </div>
  );
}
