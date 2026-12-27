import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardApi, attendanceApi, favoritesApi, errMsg } from '../services/api';
import StatCard from '../components/common/StatCard';
import WeeklyChart from '../components/dashboard/WeeklyChart';
import AttendanceRow from '../components/attendance/AttendanceRow';
import ProgressRing from '../components/common/ProgressRing';
import EmptyState from '../components/common/EmptyState';
import Icon from '../components/common/Icon';
import { fmtTime, fmtDate, fmtDateLong, fmtDateTime, fmtDuration } from '../utils/date';
import Avatar from '../components/common/Avatar';
import FavoriteButton from '../components/common/FavoriteButton';
import heroImg from '../assets/workouts/chest.jpg';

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
        setToast(`Checked out on ${fmtDateTime(res.attendance.checkOut)} (${fmtDuration(res.attendance.durationMinutes)}). See you next time!`);
      } else {
        const { data: res } = await attendanceApi.checkIn();
        setToast(`Checked in on ${fmtDateTime(res.attendance.checkIn)} — welcome to Body Life Fitness Center!`);
      }
      await load();
    } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };

  if (!data && !error) return <div className="spinner" aria-label="Loading dashboard" />;
  if (error && !data) return <div className="alert err">{error}</div>;
  const d = data || {};
  const pct = d.myProgress?.percent || 0;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const motivation = pct === 100
    ? 'Week complete — you showed up for every session. Enjoy your rest day, champion.'
    : pct >= 60 ? 'More than halfway there. Finish the week strong — the remaining exercises are waiting.'
    : pct > 0 ? 'Great start. Tick a few more exercises today and keep the streak alive.'
    : 'A fresh week, a fresh checklist. One exercise at a time — start with today’s focus.';

  const quickActions = [
    { to: '/workout', icon: 'dumbbell', color: '#a6e813', title: 'Today’s workout', sub: `${d.myProgress?.total - (d.myProgress?.done || 0) || 0} exercises remaining` },
    { to: '/attendance', icon: 'clock', color: '#38bdf8', title: 'Attendance', sub: `${d.currentlyInside ?? 0} on the floor now` },
    { to: '/workout-history', icon: 'history', color: '#ffb020', title: 'History', sub: 'Every week you’ve trained' },
    { to: '/profile', icon: 'scale', color: '#ff6b81', title: 'BMI & calories', sub: 'Your personal fuel plan' },
  ];

  return (
    <div className="grid" style={{ gap: 18 }}>
      {toast && <div className="alert ok" role="status">{toast}</div>}
      <div className="hero-card rise">
        <img className="hero-bg" src={heroImg} alt="" aria-hidden="true" />
        <div className="hero-shade" aria-hidden="true" />
        <div className="row-between">
          <div style={{ minWidth: 0 }}>
            <div className="eyebrow">📅 {fmtDateLong(new Date())} · {fmtTime(new Date())}</div>
            <h2 className="hero-title">{greeting}, {user?.name?.split(' ')[0]} — ready to train?</h2>
            <p style={{ color: '#b6beca', margin: 0, maxWidth: 540, lineHeight: 1.6 }}>
              You've completed {d.myProgress?.done || 0} of {d.myProgress?.total || 0} exercises this week ({pct}%). {motivation}
            </p>
            <div className="stat-inline" style={{ marginTop: 16 }}>
              <div className="si"><b>{d.myProgress?.done || 0}/{d.myProgress?.total || 0}</b><span>Exercises done</span></div>
              <div className="si"><b>{(d.myProgress?.total || 0) - (d.myProgress?.done || 0)}</b><span>Remaining</span></div>
              <div className="si"><b>{d.todayCheckIns ?? '—'}</b><span>Check-ins today</span></div>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
              <button className="btn btn-primary btn-lg" onClick={toggleAttendance} disabled={busy} title={`${d.myStatus ? 'Check out' : 'Check in'} — ${fmtDateLong(new Date())}, ${fmtTime(new Date())}`}>
                {busy ? <><span className="btn-spinner" /> One moment…</> : d.myStatus
                  ? <><Icon name="stop" size={16} /> Check out · {fmtDate(new Date())}</>
                  : <><Icon name="play" size={16} /> Check in · {fmtDate(new Date())}</>}
              </button>
              <Link to="/workout" className="btn btn-outline btn-lg" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.28)' }}>Open workout <Icon name="arrow" size={17} /></Link>
            </div>
          </div>
          <ProgressRing percent={pct} size={132} label="This week" />
        </div>
      </div>

      <div className="quick-actions" aria-label="Quick actions">
        {quickActions.map(a => (
          <Link key={a.to} to={a.to} className="quick-action rise">
            <span className="quick-ic" style={{ background: a.color }}><Icon name={a.icon} size={20} /></span>
            <span><b>{a.title}</b><span>{a.sub}</span></span>
          </Link>
        ))}
      </div>

      <div className="grid stats-grid">
        <StatCard label="Registered members" value={d.totalMembers ?? '—'} foot="Active members in the gym" icon="👥" tint="#7c6cff" to="/admin" />
        <StatCard label="Currently inside" value={d.currentlyInside ?? '—'} foot={`${d.recentCheckOuts?.length || 0} recent check-outs`} icon="🟢" tint="#2ed573" to="/attendance" />
        <StatCard label="Today's check-ins" value={d.todayCheckIns ?? '—'} foot={`Sessions started ${fmtDate(new Date())}`} icon="⏱" tint="#ffb020" to="/attendance" />
        <StatCard label="Gym workout progress" value={`${d.gymProgress?.percent || 0}%`} foot={`${d.gymProgress?.done || 0}/${d.gymProgress?.total || 0} exercises this week`} icon="📈" tint="#ff6b81" />
      </div>

      {favMembers.length > 0 && (
        <div className="card fav-strip rise">
          <div className="row-between">
            <div><h3>⭐ Your favorites</h3><p className="hint">Live status · you'll get a push when they check in/out</p></div>
            <Link to="/profile" className="btn btn-ghost btn-sm">Manage favorites <Icon name="arrow" size={14} /></Link>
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
          <div className="row-between"><div><h3>Weekly attendance</h3><p className="hint">Check-ins per day · last 7 days</p></div><Link to="/attendance" className="btn btn-ghost btn-sm">Attendance <Icon name="arrow" size={14} /></Link></div>
          <WeeklyChart series={d.weeklyAttendance || []} />
        </div>
        <div className="card">
          <h3>On the floor now</h3><p className="hint">Members currently inside the gym</p>
          <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {(d.insideList || []).length === 0 && <EmptyState icon="moon" title="All quiet right now" hint="Nobody is training at the moment — be the first to check in today." />}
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
                  <div key={i} className="small" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span className="done-pill"><Icon name="check" size={12} /></span><span><b>{a.category}</b> — {a.exercise}</span></div>
                ))}
              </div>}
        </div>
      </div>

      <div className="card">
        <div><h3>Recent check-outs</h3><p className="hint">Latest finished sessions · {fmtDateLong(new Date())}</p></div>
        {(d.recentCheckOuts || []).length === 0 ? <EmptyState icon="clock" title="No check-outs yet" hint={`No completed sessions on ${fmtDateLong(new Date())} so far.`} /> : (
          <div className="table-wrap" style={{ marginTop: 10 }}><table className="table"><thead><tr><th>Member</th><th>Date</th><th>Check-in</th><th>Check-out</th><th>Duration</th></tr></thead>
            <tbody>{d.recentCheckOuts.map(r => <AttendanceRow key={r._id} row={r} />)}</tbody></table></div>
        )}
      </div>
    </div>
  );
}
