export const toKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const todayKey = () => toKey();
export function getWeekStart(d = new Date()) {
  const x = new Date(d); x.setHours(0, 0, 0, 0);
  const diff = x.getDay() === 0 ? -6 : 1 - x.getDay();
  x.setDate(x.getDate() + diff); return x;
}
export const fmtTime = (v) => v ? new Date(v).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '—';
export const fmtTimeSec = (v) => v ? new Date(v).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' }) : '—';
export const fmtDate = (v) => v ? new Date(v).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }) : '—';
// Full calendar date, e.g. "Tuesday, 22 December 2026"
export const fmtDateLong = (v) => v ? new Date(v).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '—';
// Date + time together, e.g. "Tue, 22 Dec 2026 · 6:30 AM" — used for every check-in / check-out display.
export const fmtDateTime = (v) => v ? `${fmtDate(v)}, ${new Date(v).getFullYear()} · ${fmtTime(v)}` : '—';
export const isTodayKey = (key) => key === todayKey();
// "Today" / "Yesterday" / "Tue, 22 Dec 2026" for a YYYY-MM-DD key or timestamp.
export const relativeDay = (v) => {
  if (!v) return '—';
  const key = typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : toKey(new Date(v));
  if (key === todayKey()) return 'Today';
  const y = new Date(); y.setDate(y.getDate() - 1);
  if (key === toKey(y)) return 'Yesterday';
  return fmtDateLong(`${key}T00:00:00`);
};
// Live elapsed time since a check-in, e.g. "1h 5m 20s" (updates every second in the UI).
export const fmtElapsed = (since, now = new Date()) => {
  if (!since) return '—';
  const s = Math.max(0, Math.floor((new Date(now) - new Date(since)) / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h ? `${h}h ${m}m ${sec}s` : `${m}m ${sec}s`;
};
export const fmtDuration = (mins) => {
  if (mins == null) return 'In gym';
  if (mins < 60) return `${mins} min`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
};
export const initials = (name = '?') => name.trim().split(/\s+/).slice(0, 2).map(s => s[0]).join('').toUpperCase();
export const dayShort = (key) => new Date(`${key}T00:00:00`).toLocaleDateString([], { weekday: 'short' });
