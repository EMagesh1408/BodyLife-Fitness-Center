import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { attendanceApi, errMsg } from '../services/api';
import AttendanceRow from '../components/attendance/AttendanceRow';
import StatCard from '../components/common/StatCard';
import WeeklyChart from '../components/dashboard/WeeklyChart';
import { fmtTime, fmtDuration } from '../utils/date';

export default function Attendance() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [status, setStatus] = useState(null);
  const [current, setCurrent] = useState([]);
  const [rows, setRows] = useState([]);
  const [stats, setStats] = useState(null);
  const [range, setRange] = useState('all');
  const [days, setDays] = useState(7);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [st, cur, list, s] = await Promise.all([
        attendanceApi.status(),
        attendanceApi.current(),
        attendanceApi.list({ range }),
        attendanceApi.stats(days),
      ]);
      setStatus(st.data); setCurrent(cur.data); setRows(list.data); setStats(s.data);
    } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
  }, [range, days]);

  useEffect(() => { load(); }, [load]);

  const toggle = async () => {
    setBusy(true); setError(''); setToast('');
    try {
      if (status?.inside) { await attendanceApi.checkOut(); setToast('Checked out. Session saved to your permanent history.'); }
      else { await attendanceApi.checkIn(); setToast('Checked in — your session timer has started.'); }
      await load();
    } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };

  const myToday = status?.attendance;

  return (
    <div className="grid" style={{ gap: 18 }}>
      {toast && <div className="alert ok">{toast}</div>}
      {error && <div className="alert err">{error}</div>}

      <div className="hero-card rise">
        <div style={{ position: 'relative', zIndex: 1 }} className="row-between">
          <div>
            <div className="small" style={{ color: 'var(--accent)', fontWeight: 800, letterSpacing: '.14em', textTransform: 'uppercase' }}>Today · {new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}</div>
            <h2 style={{ fontSize: 26, margin: '8px 0 6px' }}>{status?.inside ? "You're in the gym 💪" : "Not checked in yet"}</h2>
            <p style={{ color: '#aab3c5', margin: 0 }}>
              {myToday ? `Checked in at ${fmtTime(myToday.checkIn)}${myToday.checkOut ? ` · out at ${fmtTime(myToday.checkOut)} (${fmtDuration(myToday.durationMinutes)})` : ' · currently training'}` : 'Tap below — date & time are recorded automatically.'}
            </p>
          </div>
          <button className="btn btn-primary btn-lg" onClick={toggle} disabled={busy || (!status?.inside && myToday?.checkOut)} title={!status?.inside && myToday?.checkOut ? 'Today\'s session is already complete' : ''}>
            {busy ? '…' : status?.inside ? '⏱ Check out' : myToday?.checkOut ? '✓ Done for today' : '▶ Check in'}
          </button>
        </div>
      </div>

      <div className="grid stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))' }}>
        <StatCard label="Inside right now" value={current.length} foot="Live from today's check-ins" icon="🟢" tint="#2ed573" />
        <StatCard label={`${days === 7 ? 'This week' : days === 30 ? 'This month' : 'Period'} check-ins`} value={stats?.totalCheckIns ?? '—'} foot={`${stats?.activeDays || 0} active days`} icon="📅" tint="#7c6cff" />
        <StatCard label="Training minutes" value={stats ? Math.round((stats.totalMinutes || 0) / 60 * 10) / 10 : '—'} foot="Hours in selected period" icon="⏱" tint="#ffb020" />
        <StatCard label="Your status" value={status?.inside ? 'Inside' : myToday ? 'Checked out' : 'Away'} foot={myToday ? fmtTime(myToday.checkIn) : 'Not checked in today'} icon="◎" tint="#38bdf8" />
      </div>

      <div className="grid two-col">
        <div className="card">
          <div className="row-between">
            <div><h3>{days === 7 ? 'Daily — last 7 days' : days === 30 ? 'Daily — last 30 days' : 'Attendance trend'}</h3><p className="hint">{isAdmin ? 'All members' : 'Your check-ins'}</p></div>
            <div className="filter-chips">
              {[7, 30].map(d => <button key={d} className={`fchip ${days === d ? 'active' : ''}`} onClick={() => setDays(d)}>{d}d</button>)}
            </div>
          </div>
          <WeeklyChart series={stats?.series || []} />
        </div>
        <div className="card">
          <h3>Currently inside the gym</h3><p className="hint">Live floor — updates on refresh</p>
          <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {current.length === 0 && <div className="empty" style={{ padding: 16 }}>🌙 The gym is empty right now.</div>}
            {current.map(a => (
              <div key={a._id} className="row-between">
                <div style={{ fontWeight: 700 }}>{a.user?.name} <span className="faint small">· since {fmtTime(a.checkIn)}</span></div>
                <span className="chip green"><span className="dot" />Inside</span>
              </div>
            ))}
          </div>
          <button className="btn btn-outline btn-sm" style={{ marginTop: 16 }} onClick={load}>↻ Refresh live floor</button>
        </div>
      </div>

      <div className="card">
        <div className="row-between">
          <div><h3>{isAdmin ? "All members' attendance" : 'Your attendance history'}</h3><p className="hint">Permanent record — never deleted by weekly cycles</p></div>
          <div className="filter-chips">
            {[['today', 'Today'], ['week', 'Week'], ['month', 'Month'], ['all', 'All time']].map(([v, l]) =>
              <button key={v} className={`fchip ${range === v ? 'active' : ''}`} onClick={() => setRange(v)}>{l}</button>)}
          </div>
        </div>
        {loading ? <div className="spinner" /> : rows.length === 0 ? <div className="empty"><div className="big">🗓️</div>No attendance records for this period.</div> : (
          <div className="table-wrap" style={{ marginTop: 10 }}>
            <table className="table"><thead><tr><th>{isAdmin ? 'Member' : 'Date'}</th><th>Check-in</th><th>Check-out</th><th>Duration</th></tr></thead>
              <tbody>{rows.map(r => isAdmin ? <AttendanceRow key={r._id} row={r} /> : (
                <tr key={r._id}><td style={{ fontWeight: 700 }}>{r.date}</td><td>{fmtTime(r.checkIn)}</td><td>{r.checkOut ? fmtTime(r.checkOut) : <span className="chip green"><span className="dot" />In gym</span>}</td><td>{fmtDuration(r.durationMinutes)}</td></tr>
              ))}</tbody></table>
          </div>
        )}
      </div>
    </div>
  );
}
