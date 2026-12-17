const toKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const todayKey = () => toKey(new Date());
function startOfDay(d = new Date()) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
// Monday of the week containing `d`
function getWeekStart(d = new Date()) {
  const x = startOfDay(d);
  const day = x.getDay(); // 0 Sun … 6 Sat
  const diff = day === 0 ? -6 : 1 - day;
  x.setDate(x.getDate() + diff);
  return x;
}
function weekLabel(start) {
  const end = new Date(start); end.setDate(end.getDate() + 6);
  const f = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return `${f(start)} – ${f(end)}`;
}
// Inclusive date-key list between two keys
function dateKeyRange(fromKey, toKeyVal) {
  const out = []; const cur = new Date(`${fromKey}T00:00:00`);
  const end = new Date(`${toKeyVal}T00:00:00`);
  while (cur <= end) { out.push(toKey(cur)); cur.setDate(cur.getDate() + 1); }
  return out;
}
module.exports = { toKey, todayKey, startOfDay, getWeekStart, weekLabel, dateKeyRange };
