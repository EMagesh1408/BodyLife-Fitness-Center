const Attendance = require('../models/Attendance');
const { asyncHandler } = require('../middleware/auth');
const { todayKey, dateKeyRange, toKey, enrichAttendance, isDateKey } = require('../utils/week');
const { notifyFavoritesOf } = require('../utils/push');

const populate = (q) => q.populate('user', 'name email role phone avatar').sort({ checkIn: -1 });
const full = async (id) => enrichAttendance(await Attendance.findById(id).populate('user', 'name email role avatar').lean());

// POST /api/attendance/check-in  — blocks duplicate active check-ins; records the current date/time.
// Body (optional): { date: "YYYY-MM-DD" } — defaults to today (current date) when omitted.
exports.checkIn = asyncHandler(async (req, res) => {
  const date = isDateKey(req.body?.date) ? req.body.date : todayKey();
  if (req.body?.date && !isDateKey(req.body.date)) return res.status(400).json({ message: 'Invalid date. Use YYYY-MM-DD.' });
  const existing = await Attendance.findOne({ user: req.user._id, date });
  if (existing && !existing.checkOut)
    return res.status(409).json({ message: 'You are already checked in. Check out before checking in again.', attendance: enrichAttendance(existing.toObject()) });
  if (existing && existing.checkOut)
    return res.status(409).json({ message: 'You already completed this day\'s session. It is saved in your history.', attendance: enrichAttendance(existing.toObject()) });
  const when = date === todayKey() ? new Date() : new Date(`${date}T${new Date().toTimeString().slice(0, 8)}`);
  const att = await Attendance.create({ user: req.user._id, date, checkIn: when });
  req.user.lastSeenAt = new Date(); await req.user.save();
  // Favorite-member push — after the DB write; a failed push must never break check-in.
  notifyFavoritesOf(req.user, 'check-in').catch(e => console.error('[push]', e.message));
  res.status(201).json({ attendance: await full(att._id) });
});

// POST /api/attendance/check-out  — records the current date/time of check-out.
exports.checkOut = asyncHandler(async (req, res) => {
  const att = await Attendance.findOne({ user: req.user._id, checkOut: null }).sort({ checkIn: -1 });
  if (!att) return res.status(404).json({ message: 'No active check-in found' });
  att.checkOut = new Date();
  // If check-out lands on a later day (forgotten check-out), move the session date to the check-out day when free.
  if (toKey(att.checkOut) !== att.date && !await Attendance.findOne({ user: req.user._id, date: toKey(att.checkOut), _id: { $ne: att._id } }))
    att.date = toKey(att.checkOut);
  await att.save();
  notifyFavoritesOf(req.user, 'check-out').catch(e => console.error('[push]', e.message));
  res.json({ attendance: await full(att._id) });
});

// GET /api/attendance/my  — own history (each row carries date, checkInDate, checkOutDate, durationMinutes)
exports.myAttendance = asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 90, 365);
  const rows = await Attendance.find({ user: req.user._id }).sort({ checkIn: -1 }).limit(limit).lean();
  res.json(rows.map(enrichAttendance));
});

// GET /api/attendance?range=today|week|month|all&date=YYYY-MM-DD&userId=  (admin: all members; member: own only)
exports.listAttendance = asyncHandler(async (req, res) => {
  const range = req.query.range || 'all';
  if (req.query.date && !isDateKey(req.query.date)) return res.status(400).json({ message: 'Invalid date. Use YYYY-MM-DD.' });
  const today = new Date(`${todayKey()}T00:00:00`);
  const filter = {};
  if (req.user.role !== 'admin') filter.user = req.user._id;
  else if (req.query.userId) filter.user = req.query.userId;
  if (req.query.date) filter.date = req.query.date;
  else if (range === 'today') filter.date = todayKey();
  else if (range === 'week' || range === 'month') {
    const from = new Date(today); from.setDate(from.getDate() - (range === 'week' ? 6 : 29));
    filter.date = { $gte: toKey(from), $lte: todayKey() };
  }
  const rows = await populate(Attendance.find(filter)).limit(500).lean();
  res.json(rows.map(enrichAttendance));
});

// GET /api/attendance/current  — who is inside right now
exports.currentlyInside = asyncHandler(async (req, res) => {
  const rows = await populate(Attendance.find({ date: todayKey(), checkOut: null })).lean();
  res.json(rows.map(enrichAttendance));
});

// GET /api/attendance/status  — my status today (attendance includes its date + check-in/out dates)
exports.myStatus = asyncHandler(async (req, res) => {
  const att = await Attendance.findOne({ user: req.user._id, date: todayKey() }).lean();
  res.json({ inside: !!(att && !att.checkOut), today: todayKey(), attendance: att ? enrichAttendance(att) : null });
});

// GET /api/attendance/stats?days=7|30  — daily / weekly / monthly series
exports.stats = asyncHandler(async (req, res) => {
  const days = parseInt(req.query.days) || 7;
  const end = new Date(`${todayKey()}T00:00:00`);
  const start = new Date(end); start.setDate(start.getDate() - (days - 1));
  const keys = dateKeyRange(toKey(start), todayKey());
  const filter = { date: { $in: keys } };
  if (req.user.role !== 'admin') filter.user = req.user._id;
  const rows = await Attendance.find(filter).select('date checkIn checkOut').lean();
  const byDay = {};
  keys.forEach(k => { byDay[k] = { date: k, checkIns: 0, minutes: 0 }; });
  rows.forEach(r => { byDay[r.date].checkIns++; if (r.checkOut) byDay[r.date].minutes += Math.round((new Date(r.checkOut) - new Date(r.checkIn)) / 60000); });
  const totalMinutes = Object.values(byDay).reduce((s, d) => s + d.minutes, 0);
  res.json({ series: Object.values(byDay), totalCheckIns: rows.length, totalMinutes, activeDays: Object.values(byDay).filter(d => d.checkIns).length });
});
