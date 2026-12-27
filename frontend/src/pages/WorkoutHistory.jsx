import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { workoutApi, errMsg } from '../services/api';

export default function WorkoutHistory() {
  const { user } = useAuth();
  const [cycles, setCycles] = useState([]);
  const [members, setMembers] = useState([]);
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        if (user?.role === 'admin') {
          const { data: prog } = await workoutApi.adminProgress();
          setMembers(prog);
        }
        const { data } = await workoutApi.history();
        setCycles(data);
        if (data[0]) setOpenId(data[0]._id);
      } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
    })();
  }, [user?.role]);

  useEffect(() => {
    if (!selected) return;
    workoutApi.history(selected).then(({ data }) => { setCycles(data); if (data[0]) setOpenId(data[0]._id); }).catch(e => setError(errMsg(e)));
  }, [selected]);

  if (loading) return <div className="spinner" />;
  const totalDone = cycles.reduce((s, c) => s + (c.done || 0), 0);
  const totalEx = cycles.reduce((s, c) => s + (c.total || 0), 0);

  return (
    <div className="grid" style={{ gap: 18 }}>
      {error && <div className="alert err">{error}</div>}
      <div className="row-between" style={{ flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ fontSize: 24 }}>Workout history</h2>
          <p className="muted" style={{ margin: '6px 0 0' }}>{cycles.length} week{cycles.length !== 1 ? 's' : ''} on record · {totalDone}/{totalEx} exercises completed all-time. Starting a new week never deletes these.</p>
        </div>
        {user?.role === 'admin' && (
          <select className="input" style={{ width: 240 }} value={selected} onChange={e => setSelected(e.target.value)}>
            <option value="">My history</option>
            {members.map(m => <option key={m._id} value={m._id}>{m.name} ({m.percent || m.progress?.percent || 0}%)</option>)}
          </select>
        )}
        <Link to="/workout" className="btn btn-primary">🏋️ This week's workout</Link>
      </div>

      {cycles.length === 0 && <div className="card empty"><div className="big">📋</div>No workout history yet — tick your first exercise!</div>}

      {cycles.map((c, idx) => {
        const open = openId === c._id;
        return (
          <div key={c._id} className="card rise" style={{ padding: 0, overflow: 'hidden' }}>
            <button onClick={() => setOpenId(open ? null : c._id)} style={{ width: '100%', background: 'none', border: 'none', color: 'var(--text)', padding: '18px 20px', textAlign: 'left' }}>
              <div className="row-between">
                <div>
                  <div style={{ fontFamily: 'var(--display)', fontWeight: 700, fontSize: 16 }}>
                    Week {idx + 1 === cycles.length && cycles.length > 1 ? '' : ''}· {c.weekLabel}
                    {idx === 0 && <span className="chip green" style={{ marginLeft: 10 }}>Current</span>}
                    {c.status === 'completed' && <span className="chip" style={{ marginLeft: 8 }}>Completed</span>}
                  </div>
                  <div className="hint" style={{ marginTop: 4 }}>{c.done}/{c.total} exercises · {c.percent}%</div>
                </div>
                <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                  <div className="progress" style={{ width: 130 }}><div style={{ width: `${c.percent}%` }} /></div>
                  <span>{open ? '▴' : '▾'}</span>
                </div>
              </div>
            </button>
            {open && (
              <div style={{ padding: '0 20px 18px' }}>
                <div className="divider" />
                <div className="grid two-col" style={{ alignItems: 'start' }}>
                  {c.categories.filter(cat => cat.exercises.some(e => e.completed || e.logs?.length)).map(cat => (
                    <div key={cat._id}>
                      <h3 style={{ fontSize: 14, marginBottom: 8 }}>{cat.categoryName}</h3>
                      {cat.exercises.filter(e => e.completed || e.logs?.length).map(e => (
                        <div key={e._id} className="row-between" style={{ padding: '7px 0', borderBottom: '1px solid var(--line)' }}>
                          <span className="small" style={{ fontWeight: 600 }}>✓ {e.name}</span>
                          <span className="faint small">{e.logs?.length ? e.logs.map(l => `${l.date.slice(5)}: ${l.sets}×${l.reps}${l.weightKg ? ` @${l.weightKg}kg` : ''}`).join(' · ') : '—'}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                  {c.categories.every(cat => !cat.exercises.some(e => e.completed)) && <p className="hint">No exercises completed this week yet.</p>}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
