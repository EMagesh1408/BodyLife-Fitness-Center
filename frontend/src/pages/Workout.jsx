import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { workoutApi, errMsg } from '../services/api';
import ExerciseRow from '../components/workout/ExerciseRow';
import { todayKey } from '../utils/date';
import chestImg from '../assets/workouts/chest.jpg';
import backImg from '../assets/workouts/back.jpg';
import shouldersImg from '../assets/workouts/shoulders.jpg';
import bicepsImg from '../assets/workouts/biceps.jpg';
import tricepsImg from '../assets/workouts/triceps.jpg';
import legsImg from '../assets/workouts/legs.jpg';
import absImg from '../assets/workouts/abs.jpg';
import cardioImg from '../assets/workouts/cardio.jpg';

const CAT_IMAGES = {
  chest: chestImg, back: backImg, shoulders: shouldersImg, biceps: bicepsImg,
  triceps: tricepsImg, legs: legsImg, abs: absImg, cardio: cardioImg,
};

const CAT_META = {
  Chest: ['🫁', '#f0655a'], Back: ['🦍', '#4f9cf9'], Shoulders: ['🏔️', '#ffb020'], Biceps: ['💪', '#a55eea'],
  Triceps: ['🔱', '#2ed573'], Legs: ['🦵', '#ff6b81'], Abs: ['🧲', '#1dd1a1'], Cardio: ['❤️', '#ff4757'],
};

export default function Workout() {
  const [cycle, setCycle] = useState(null);
  const [filter, setFilter] = useState('all'); // all | remaining | done
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [busyId, setBusyId] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try { const { data } = await workoutApi.weekly(todayKey()); setCycle(data); }
    catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
  }, []);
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

  if (loading) return <div className="spinner" />;
  if (!cycle) return <div className="alert err">{error || 'Could not load your workout plan.'}</div>;

  return (
    <div className="grid" style={{ gap: 18 }}>
      {toast && <div className="alert ok">{toast}</div>}
      {error && <div className="alert err">{error}</div>}

      <div className="hero-card rise">
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div className="row-between">
            <div>
              <div className="small" style={{ color: 'var(--accent)', fontWeight: 800, letterSpacing: '.14em', textTransform: 'uppercase' }}>Week of {cycle.weekLabel}</div>
              <h2 style={{ fontSize: 26, margin: '8px 0 6px' }}>{cycle.percent === 100 ? 'Week complete — champion! 🏆' : `${cycle.done} of ${cycle.total} exercises done`}</h2>
              <p style={{ color: '#aab3c5', margin: 0, maxWidth: 560 }}>Tick what you finish today. Whatever remains stays pending and is shown first next session — completed exercises are always preserved.</p>
            </div>
            <div style={{ textAlign: 'center', minWidth: 110 }}>
              <div style={{ fontFamily: 'var(--display)', fontSize: 44, fontWeight: 800, color: 'var(--accent)' }}>{cycle.percent}%</div>
              <div className="small" style={{ color: '#aab3c5' }}>this week</div>
            </div>
          </div>
          <div className="progress" style={{ marginTop: 18, background: 'rgba(255,255,255,.12)' }}><div style={{ width: `${cycle.percent}%` }} /></div>
          <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
            <Link to="/workout-history" className="btn btn-outline btn-sm" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.25)' }}>↺ History</Link>
            <button className="btn btn-ghost btn-sm" onClick={startNewWeekEarly}>Start next week early</button>
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: 16 }}>
        <div className="row-between" style={{ flexWrap: 'wrap' }}>
          <div className="filter-chips">
            {[['all', `All (${cycle.total})`], ['remaining', `⏳ Remaining (${cycle.total - cycle.done})`], ['done', `✓ Completed (${cycle.done})`]].map(([v, l]) =>
              <button key={v} className={`fchip ${filter === v ? 'active' : ''}`} onClick={() => setFilter(v)}>{l}</button>)}
          </div>
          <input className="input workout-search" placeholder="🔎 Search exercises…" value={query} onChange={e => setQuery(e.target.value)} />
        </div>
      </div>

      {categories.length === 0 && <div className="card empty"><div className="big">🎉</div>{filter === 'remaining' ? 'Nothing left — every exercise is completed this week!' : 'No exercises match this filter.'}</div>}

      <div className="grid two-col" style={{ alignItems: 'start' }}>
        {categories.map(cat => {
          const [icon, color] = CAT_META[cat.categoryName] || ['🏋️', '#7c6cff'];
          const done = cat.exercises.filter(e => e.completed).length;
          return (
            <section key={cat._id} className="card rise workout-card">
              <div className="cat-banner">
                <img src={CAT_IMAGES[cat.categoryName.toLowerCase()]} alt={`${cat.categoryName} workout`} loading="lazy" />
                <div className="cat-banner-overlay">
                  <div className="cat-banner-title">
                    <span className="cat-banner-ic" style={{ background: color }}>{icon}</span>
                    <div>
                      <h3>{cat.categoryName}</h3>
                      <div>{done}/{cat.exercises.length} completed this week</div>
                    </div>
                  </div>
                  <span className="chip cat-pct">{Math.round(done / Math.max(1, cat.exercises.length) * 100)}%</span>
                </div>
              </div>
              <div className="workout-card-body">
                <div className="progress" style={{ marginBottom: 8 }}><div style={{ width: `${cat.exercises.length ? done / cat.exercises.length * 100 : 0}%`, background: color }} /></div>
                {cat.visible.map(ex => (
                  <ExerciseRow key={ex._id} categoryId={cat._id} exercise={ex} onToggle={onToggle} onLog={onLog} busy={busyId === ex._id} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
