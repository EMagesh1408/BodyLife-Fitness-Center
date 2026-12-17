const Attendance = require('../models/Attendance');
const { asyncHandler } = require('../middleware/auth');
const { todayKey, dateKeyRange, toKey } = require('../utils/week');

const populate = (q) => q.populate('user', 'name email role phone avatar').sort({ checkIn: -1 });

// POST /api/attendance/check-in  — blocks duplicate active check-ins
exports.checkIn = asyncHandler(async (req, res) => {
  const today = todayKey();
  const existing = await Attendance.findOne({ user: req.user._id, date: today });
  if (existing && !existing.checkOut)
    return res.status(409).json({ message: 'You are already checked in. Check out before checking in again.', attendance: existing });
  if (existing && existing.checkOut)
    return res.status(409).json({ message: 'You already completed today\'s session. It is saved in your history.', attendance: existing });
  const att = await Attendance.create({ user: req.user._id, date: today, checkIn: new Date() });
  req.user.lastSeenAt = new Date(); await req.user.save();
  const full = await Attendance.findById(att._id).populate('user', 'name email role avatar');
  res.status(201).json({ attendance: full });
});

// POST /api/attendance/check-out
exports.checkOut = asyncHandler(async (req, res) => {
  const att = await Attendance.findOne({ user: req.user._id, date: todayKey(), checkOut: null });
  if (!att) return res.status(404).json({ message: 'No active check-in found for today' });
  att.checkOut = new Date(); await att.save();
  const full = await Attendance.findById(att._id).populate('user', 'name email role avatar');
  res.json({ attendance: full });
});

// GET /api/attendance/my  — own history
exports.myAttendance = asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 90, 365);
  const rows = await Attendance.find({ user: req.user._id }).sort({ checkIn: -1 }).limit(limit).lean();
  res.json(rows);
});

// GET /api/attendance?range=today|week|month|all&userId=  (admin: all members; member: own only)
exports.listAttendance = asyncHandler(async (req, res) => {
  const range = req.query.range || 'all';
  const today = new Date(`${todayKey()}T00:00:00`);
  const filter = {};
  if (req.user.role !== 'admin') filter.user = req.user._id;
  else if (req.query.userId) filter.user = req.query.userId;
  if (range === 'today') filter.date = todayKey();
  else if (range === 'week' || range === 'month') {
    const from = new Date(today); from.setDate(from.getDate() - (range === 'week' ? 6 : 29));
    filter.date = { $gte: toKey(from), $lte: todayKey() };
  }
  const rows = await populate(Attendance.find(filter)).limit(500).lean();
  // attach durationMinutes for lean results
  rows.forEach(r => { r.durationMinutes = r.checkOut ? Math.round((new Date(r.checkOut) - new Date(r.checkIn)) / 60000) : null; });
  res.json(rows);
});

// GET /api/attendance/current  — who is inside right now
exports.currentlyInside = asyncHandler(async (req, res) => {
  const rows = await populate(Attendance.find({ date: todayKey(), checkOut: null })).lean();
  res.json(rows);
});

// GET /api/attendance/status  — my status today
exports.myStatus = asyncHandler(async (req, res) => {
  const att = await Attendance.findOne({ user: req.user._id, date: todayKey() }).lean();
  res.json({ inside: !!(att && !att.checkOut), attendance: att || null });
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
