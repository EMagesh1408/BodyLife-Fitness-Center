export const toKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const todayKey = () => toKey();
export function getWeekStart(d = new Date()) {
  const x = new Date(d); x.setHours(0, 0, 0, 0);
  const diff = x.getDay() === 0 ? -6 : 1 - x.getDay();
  x.setDate(x.getDate() + diff); return x;
}
export const fmtTime = (v) => v ? new Date(v).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '—';
export const fmtDate = (v) => v ? new Date(v).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }) : '—';
export const fmtDuration = (mins) => {
  if (mins == null) return 'In gym';
  if (mins < 60) return `${mins} min`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
};
export const initials = (name = '?') => name.trim().split(/\s+/).slice(0, 2).map(s => s[0]).join('').toUpperCase();
export const dayShort = (key) => new Date(`${key}T00:00:00`).toLocaleDateString([], { weekday: 'short' });
