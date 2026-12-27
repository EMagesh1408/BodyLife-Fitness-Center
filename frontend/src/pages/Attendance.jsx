import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { attendanceApi, errMsg } from '../services/api';
import AttendanceRow from '../components/attendance/AttendanceRow';
import StatCard from '../components/common/StatCard';
import WeeklyChart from '../components/dashboard/WeeklyChart';
import { fmtTime, fmtDate, fmtDateLong, fmtDateTime, fmtDuration, fmtElapsed, relativeDay, todayKey } from '../utils/date';
import FavoriteButton from '../components/common/FavoriteButton';
import EmptyState from '../components/common/EmptyState';
import Icon from '../components/common/Icon';
import heroImg from '../assets/workouts/cardio.jpg';

export default function Attendance() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [status, setStatus] = useState(null);
  const [current, setCurrent] = useState([]);
  const [rows, setRows] = useState([]);
  const [stats, setStats] = useState(null);
  const [range, setRange] = useState('all');
  const [dateFilter, setDateFilter] = useState(''); // specific YYYY-MM-DD, overrides range when set
  const [days, setDays] = useState(7);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());
  const [query, setQuery] = useState('');

  // Live clock (1s tick) — drives the hero date/time and the in-gym elapsed timer.
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  // Auto-dismiss success toast.
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 6000); return () => clearTimeout(t); }, [toast]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = dateFilter ? { date: dateFilter } : { range };
      const [st, cur, list, s] = await Promise.all([
        attendanceApi.status(),
        attendanceApi.current(),
        attendanceApi.list(params),
        attendanceApi.stats(days),
      ]);
      setStatus(st.data); setCurrent(cur.data); setRows(list.data); setStats(s.data);
    } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
  }, [range, days, dateFilter]);

  useEffect(() => { load(); }, [load]);

  const toggle = async () => {
    setBusy(true); setError(''); setToast('');
    try {
      if (status?.inside) {
        const { data } = await attendanceApi.checkOut();
        const a = data.attendance;
        setToast(`Checked out on ${fmtDateTime(a.checkOut)} (${fmtDuration(a.durationMinutes)}). Session saved to your permanent history.`);
      } else {
        const { data } = await attendanceApi.checkIn();
        const a = data.attendance;
        setToast(`Checked in on ${fmtDateTime(a.checkIn)} — your session timer has started.`);
      }
      await load();
    } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };

  const visibleRows = query
    ? rows.filter(r => (r.user?.name || user?.name || '').toLowerCase().includes(query.toLowerCase()))
    : rows;
  const exportCsv = () => {
    const head = 'Member,Date,Check-in,Check-out,Duration (min)\n';
    const body = visibleRows.map(r => [
      `"${(r.user?.name || user?.name || 'You').replace(/"/g, '""')}"`, r.date || '', r.checkIn || '', r.checkOut || '', r.durationMinutes ?? '',
    ].join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([head + body], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = `attendance-${dateFilter || range}.csv`; a.click(); URL.revokeObjectURL(url);
  };

  const myToday = status?.attendance;
  const todayLabel = fmtDateLong(now);
  const doneToday = !status?.inside && myToday?.checkOut;

  return (
    <div className="grid" style={{ gap: 18 }}>
      {toast && <div className="alert ok" role="status">✅ {toast}</div>}
      {error && <div className="alert err" role="alert">{error}</div>}

      <div className="hero-card rise">
        <img className="hero-bg" src={heroImg} alt="" aria-hidden="true" />
        <div className="hero-shade" aria-hidden="true" />
        <div className="row-between">
          <div>
            <div className="small" style={{ color: 'var(--accent)', fontWeight: 800, letterSpacing: '.14em', textTransform: 'uppercase' }}>
              📅 {todayLabel} · {fmtTime(now)}
            </div>
            <h2 className="hero-title">{status?.inside ? "You're in the gym 💪" : doneToday ? 'Session complete — see you tomorrow' : 'Not checked in yet'}</h2>
            <p style={{ color: '#aab3c5', margin: 0 }}>
              {myToday
                ? <>Checked in <b style={{ color: '#fff' }}>{fmtDateTime(myToday.checkIn)}</b>{myToday.checkOut
                    ? <> · checked out <b style={{ color: '#fff' }}>{fmtDateTime(myToday.checkOut)}</b> ({fmtDuration(myToday.durationMinutes)})</>
                    : <> · in gym for <b style={{ color: 'var(--accent)' }}>{fmtElapsed(myToday.checkIn, now)}</b></>}</>
                : 'Tap below — today\'s date & current time are recorded automatically.'}
            </p>
          </div>
          <div className="hero-actions">
            <span className="live-pill" title="Current date & time"><span className="dot" />{fmtDate(now)} · <span className="live-clock">{fmtTime(now)}</span></span>
            <button className="btn btn-primary btn-lg" onClick={toggle} disabled={busy || doneToday}
              title={doneToday ? `Today's session (${fmtDate(now)}) is already complete` : `Check ${status?.inside ? 'out' : 'in'} on ${todayLabel}`}>
              {busy ? '…' : status?.inside ? `⏱ Check out · ${fmtDate(now)}` : doneToday ? '✓ Done for today' : `▶ Check in · ${fmtDate(now)}`}
            </button>
          </div>
        </div>
      </div>

      <div className="grid stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))' }}>
        <StatCard label="Inside right now" value={current.length} foot={`Live · ${fmtDateLong(now)}`} icon="🟢" tint="#2ed573" />
        <StatCard label={`${days === 7 ? 'This week' : days === 30 ? 'This month' : 'Period'} check-ins`} value={stats?.totalCheckIns ?? '—'} foot={`${stats?.activeDays || 0} active days`} icon="📅" tint="#7c6cff" />
        <StatCard label="Training minutes" value={stats ? Math.round((stats.totalMinutes || 0) / 60 * 10) / 10 : '—'} foot="Hours in selected period" icon="⏱" tint="#ffb020" />
        <StatCard label="Your status" value={status?.inside ? 'Inside' : myToday ? 'Checked out' : 'Away'} foot={myToday ? `In ${fmtDateTime(myToday.checkIn)}` : `Not checked in · ${fmtDate(now)}`} icon="◎" tint="#38bdf8" />
      </div>

      <div className="grid two-col">
        <div className="card">
          <div className="row-between">
            <div><h3>{days === 7 ? 'Daily — last 7 days' : days === 30 ? 'Daily — last 30 days' : 'Attendance trend'}</h3><p className="hint">{isAdmin ? 'All members' : 'Your check-ins'} · up to {fmtDateLong(now)}</p></div>
            <div className="filter-chips">
              {[7, 30].map(d => <button key={d} className={`fchip ${days === d ? 'active' : ''}`} onClick={() => setDays(d)}>{d}d</button>)}
            </div>
          </div>
          <WeeklyChart series={stats?.series || []} />
        </div>
        <div className="card">
          <h3>Currently inside the gym</h3><p className="hint">On {todayLabel}</p>
          <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {current.length === 0 && <EmptyState icon="moon" title="The gym is empty" hint="No one is inside right now." />}
            {current.map(a => (
              <div key={a._id} className="row-between">
                <div style={{ fontWeight: 700 }}>{a.user?.name} <span className="faint small">· in since {fmtDateTime(a.checkIn)} · {fmtElapsed(a.checkIn, now)}</span></div>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><FavoriteButton memberId={a.user?._id} memberName={a.user?.name} onChange={load} /><span className="chip green"><span className="dot" />Inside</span></span>
              </div>
            ))}
          </div>
          <button className="btn btn-outline btn-sm" style={{ marginTop: 16 }} onClick={load}><Icon name="refresh" size={14} /> Refresh live floor</button>
        </div>
      </div>

      <div className="card">
        <div className="row-between">
          <div><h3>{isAdmin ? "All members' attendance" : 'Your attendance history'}</h3><p className="hint">Date, check-in & check-out — permanent record, never deleted by weekly cycles</p></div>
          <div className="filter-chips">
            {[['today', 'Today'], ['week', 'Week'], ['month', 'Month'], ['all', 'All time']].map(([v, l]) =>
              <button key={v} className={`fchip ${!dateFilter && range === v ? 'active' : ''}`} onClick={() => { setRange(v); setDateFilter(''); }}>{l}</button>)}
          </div>
        </div>
        <div className="date-filter-row">
          <div className="search-wrap" style={{ flex: '1 1 220px', maxWidth: 320 }}>
            <Icon name="search" size={16} />
            <input className="input" placeholder="Search member name…" value={query} onChange={e => setQuery(e.target.value)} aria-label="Search attendance by member name" />
          </div>
          <button className="btn btn-outline btn-sm" onClick={exportCsv} disabled={!visibleRows.length}><Icon name="download" size={15} /> Export CSV</button>
          {query && <span className="chip">{visibleRows.length} result{visibleRows.length === 1 ? '' : 's'}</span>}
        </div>
        <div className="date-filter-row">
          <label htmlFor="att-date">📅 Specific date</label>
          <input id="att-date" type="date" className="input date-input" value={dateFilter} max={todayKey()}
            onChange={(e) => setDateFilter(e.target.value)} />
          {dateFilter && <>
            <span className="chip">{relativeDay(dateFilter)}</span>
            <button className="btn btn-ghost btn-sm" onClick={() => setDateFilter('')}>Clear date ✕</button>
          </>}
        </div>
        {loading ? <div className="spinner" /> : visibleRows.length === 0 ? (
          <EmptyState icon="calendar" title="No attendance records" hint={`${query ? `Nothing matches “${query}”.` : dateFilter ? `Nothing on ${fmtDateLong(`${dateFilter}T00:00:00`)}.` : 'No sessions for this period yet.'}`} />
        ) : (
          <div className="table-wrap" style={{ marginTop: 10 }}>
            <table className="table"><thead><tr><th>{isAdmin ? 'Member' : 'Member'}</th><th>Date</th><th>Check-in</th><th>Check-out</th><th>Duration</th></tr></thead>
              <tbody>{visibleRows.map(r => isAdmin ? <AttendanceRow key={r._id} row={r} /> : (
                <tr key={r._id}>
                  <td style={{ fontWeight: 700 }}>{user?.name || 'You'}</td>
                  <td><div className="dt-cell"><span className="dt-time" style={{ fontWeight: 700 }}>{relativeDay(r.date)}</span><span className="dt-date">{fmtDate(`${r.date}T00:00:00`)} {new Date(`${r.date}T00:00:00`).getFullYear()}</span></div></td>
                  <td>{fmtDateTime(r.checkIn)}</td>
                  <td>{r.checkOut ? fmtDateTime(r.checkOut) : <span className="chip green"><span className="dot" />In gym</span>}</td>
                  <td>{fmtDuration(r.durationMinutes)}</td>
                </tr>
              ))}</tbody></table>
          </div>
        )}
      </div>
    </div>
  );
}
