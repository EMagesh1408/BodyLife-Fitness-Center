import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardApi, attendanceApi, favoritesApi, errMsg } from '../services/api';
import StatCard from '../components/common/StatCard';
import WeeklyChart from '../components/dashboard/WeeklyChart';
import AttendanceRow from '../components/attendance/AttendanceRow';
import { fmtTime, fmtDate, fmtDateLong, fmtDateTime, fmtDuration } from '../utils/date';
import Avatar from '../components/common/Avatar';
import FavoriteButton from '../components/common/FavoriteButton';

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [favMembers, setFavMembers] = useState([]);
  useEffect(() => { favoritesApi.list().then(({ data }) => setFavMembers(data)).catch(() => {}); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 6000); return () => clearTimeout(t); }, [toast]);

  const load = useCallback(() => dashboardApi.get().then(({ data }) => setData(data)).catch(e => setError(errMsg(e, 'Could not load dashboard. Is the API running?'))), []);
  useEffect(() => { load(); }, [load]);

  const toggleAttendance = async () => {
    setBusy(true); setError(''); setToast('');
    try {
      if (data?.myStatus) {
        const { data: res } = await attendanceApi.checkOut();
        setToast(`Checked out on ${fmtDateTime(res.attendance.checkOut)} (${fmtDuration(res.attendance.durationMinutes)}). See you next time! 👋`);
      } else {
        const { data: res } = await attendanceApi.checkIn();
        setToast(`Checked in on ${fmtDateTime(res.attendance.checkIn)} — welcome to Body Life Fitness Center! 🏋️`);
      }
      await load();
    } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };

  if (!data && !error) return <div className="spinner" />;
  if (error && !data) return <div className="alert err">{error}</div>;
  const d = data || {};

  return (
    <div className="grid" style={{ gap: 18 }}>
      {toast && <div className="alert ok">{toast}</div>}
      <div className="hero-card rise">
        <div style={{ position: 'relative', zIndex: 1 }} className="row-between">
          <div>
            <div className="small" style={{ color: 'var(--accent)', fontWeight: 800, letterSpacing: '.14em', textTransform: 'uppercase' }}>📅 {fmtDateLong(new Date())} · {d.weekLabel ? `Week of ${d.weekLabel}` : 'This week'}</div>
            <h2 style={{ fontSize: 27, margin: '8px 0 6px' }}>Hey {user?.name?.split(' ')[0]} — ready to train?</h2>
            <p style={{ color: '#aab3c5', margin: 0, maxWidth: 520 }}>You've completed {d.myProgress?.done || 0} of {d.myProgress?.total || 0} exercises this week ({d.myProgress?.percent || 0}%). Remaining exercises are waiting in your checklist.</p>
            <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
              <button className="btn btn-primary btn-lg" onClick={toggleAttendance} disabled={busy} title={`${d.myStatus ? 'Check out' : 'Check in'} — ${fmtDateLong(new Date())}, ${fmtTime(new Date())}`}>
                {busy ? '…' : d.myStatus ? `⏱ Check out · ${fmtDate(new Date())}` : `▶ Check in · ${fmtDate(new Date())}`}
              </button>
              <Link to="/workout" className="btn btn-outline btn-lg" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.25)' }}>Open workout →</Link>
            </div>
          </div>
          <div style={{ textAlign: 'center', minWidth: 120 }}>
            <div style={{ fontFamily: 'var(--display)', fontSize: 44, fontWeight: 800, color: 'var(--accent)' }}>{d.myProgress?.percent || 0}%</div>
            <div className="small" style={{ color: '#aab3c5' }}>weekly progress</div>
          </div>
        </div>
      </div>

      <div className="grid stats-grid">
        <StatCard label="Registered members" value={d.totalMembers ?? '—'} foot="Active members in the gym" icon="👥" tint="#7c6cff" />
        <StatCard label="Currently inside" value={d.currentlyInside ?? '—'} foot={`${d.recentCheckOuts?.length || 0} recent check-outs`} icon="🟢" tint="#2ed573" />
        <StatCard label="Today's check-ins" value={d.todayCheckIns ?? '—'} foot={`Sessions started ${fmtDate(new Date())}`} icon="⏱" tint="#ffb020" />
        <StatCard label="Gym workout progress" value={`${d.gymProgress?.percent || 0}%`} foot={`${d.gymProgress?.done || 0}/${d.gymProgress?.total || 0} exercises this week`} icon="📈" tint="#ff6b81" />
      </div>

      {favMembers.length > 0 && (
        <div className="card fav-strip rise">
          <div className="row-between">
            <div><h3>⭐ Your favorites</h3><p className="hint">Live status · you'll get a push when they check in/out</p></div>
            <Link to="/profile" className="btn btn-ghost btn-sm">Manage →</Link>
          </div>
          <div className="fav-chips">
            {favMembers.map(m => {
              const inside = (d.insideList || []).some(a => String(a.user?._id) === String(m._id));
              return (
                <span key={m._id} className={`chip ${inside ? 'green' : ''}`} title={inside ? 'Inside now' : 'Away'}>
                  <span className="dot" style={inside ? {} : { opacity: .35, boxShadow: 'none' }} />{m.name}{inside ? ' · training now' : ''}
                </span>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid two-col">
        <div className="card">
          <div className="row-between"><div><h3>Weekly attendance</h3><p className="hint">Check-ins per day · last 7 days</p></div><Link to="/attendance" className="btn btn-ghost btn-sm">Attendance →</Link></div>
          <WeeklyChart series={d.weeklyAttendance || []} />
        </div>
        <div className="card">
          <h3>On the floor now</h3><p className="hint">Members currently inside the gym</p>
          <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {(d.insideList || []).length === 0 && <div className="empty" style={{ padding: 18 }}><div className="big">🌙</div>Nobody is training right now.</div>}
            {(d.insideList || []).map(a => (
              <div key={a._id} className="row-between">
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <Avatar user={a.user} />
                  <div><div style={{ fontWeight: 700, fontSize: 14 }}>{a.user?.name}</div><div className="faint small">in since {fmtDateTime(a.checkIn)}</div></div>
                </div><span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><FavoriteButton memberId={a.user?._id} memberName={a.user?.name} onChange={load} /><span className="chip green"><span className="dot" />Training</span></span>
              </div>
            ))}
          </div>
          <div className="divider" />
          <h3 style={{ fontSize: 14 }}>Today's workout activity</h3>
          {(d.currentWorkoutActivities || []).length === 0
            ? <p className="hint" style={{ marginTop: 8 }}>No exercises logged today yet.</p>
            : <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
                {d.currentWorkoutActivities.map((a, i) => (
                  <div key={i} className="small"><b>{a.category}</b> — {a.exercise} <span className="faint">completed</span></div>
                ))}
              </div>}
        </div>
      </div>

      <div className="card">
        <div className="row-between"><div><h3>Recent check-outs</h3><p className="hint">Latest finished sessions · {fmtDateLong(new Date())}</p></div></div>
        {(d.recentCheckOuts || []).length === 0 ? <div className="empty">No check-outs yet today ({fmtDate(new Date())}).</div> : (
          <div className="table-wrap"><table className="table"><thead><tr><th>Member</th><th>Date</th><th>Check-in</th><th>Check-out</th><th>Duration</th></tr></thead>
            <tbody>{d.recentCheckOuts.map(r => <AttendanceRow key={r._id} row={r} />)}</tbody></table></div>
        )}
      </div>
    </div>
  );
}
