const User = require('../models/User');
const Attendance = require('../models/Attendance');
const WorkoutCycle = require('../models/WorkoutCycle');
const { asyncHandler } = require('../middleware/auth');
const { todayKey, getWeekStart, dateKeyRange, toKey, enrichAttendance } = require('../utils/week');
const workoutCtrl = require('./workoutController');

// GET /api/dashboard — live gym overview
exports.getDashboard = asyncHandler(async (req, res) => {
  await workoutCtrl.ensureSeeded();
  const today = todayKey();
  const weekStart = getWeekStart();
  const [totalMembers, inside, todayCheckIns, recentOuts, weekCycles] = await Promise.all([
    User.countDocuments({ isActive: true, role: 'member' }),
    Attendance.find({ date: today, checkOut: null }).populate('user', 'name email avatar').sort({ checkIn: -1 }).lean(),
    Attendance.countDocuments({ date: today }),
    Attendance.find({ date: today, checkOut: { $ne: null } }).populate('user', 'name email avatar').sort({ checkOut: -1 }).limit(6).lean(),
    WorkoutCycle.find({ weekStart }),
  ]);
  // Weekly attendance series (Mon–Sun of current week + trailing 7 days for chart)
  const end = new Date(`${today}T00:00:00`);
  const start7 = new Date(end); start7.setDate(start7.getDate() - 6);
  const keys = dateKeyRange(toKey(start7), today);
  const weekAtt = await Attendance.find({ date: { $in: keys } }).select('date checkIn checkOut').lean();
  const byDay = {}; keys.forEach(k => { byDay[k] = { date: k, checkIns: 0, minutes: 0 }; });
  weekAtt.forEach(a => { byDay[a.date].checkIns++; if (a.checkOut) byDay[a.date].minutes += Math.round((new Date(a.checkOut) - new Date(a.checkIn)) / 60000); });

  // Workout completion (my week + gym-wide week)
  let myProgress = { done: 0, total: 0, percent: 0 };
  let gymDone = 0, gymTotal = 0;
  weekCycles.forEach(c => {
    let t = 0, d = 0; c.categories.forEach(cat => cat.exercises.forEach(e => { t++; if (e.completed) d++; }));
    gymTotal += t; gymDone += d;
    if (String(c.user) === String(req.user._id)) myProgress = { done: d, total: t, percent: t ? Math.round(d / t * 100) : 0 };
  });
  // Current workout activity: exercises completed today across cycles
  const todayLogs = [];
  weekCycles.forEach(c => c.categories.forEach(cat => cat.exercises.forEach(e => {
    if (e.logs.some(l => l.date === today)) todayLogs.push({ user: c.user, category: cat.categoryName, exercise: e.name });
  })));

  res.json({
    today,
    totalMembers,
    currentlyInside: inside.length,
    insideList: inside.map(enrichAttendance),
    todayCheckIns,
    recentCheckOuts: recentOuts.map(enrichAttendance),
    weeklyAttendance: Object.values(byDay),
    myProgress,
    gymProgress: { done: gymDone, total: gymTotal, percent: gymTotal ? Math.round(gymDone / gymTotal * 100) : 0 },
    currentWorkoutActivities: todayLogs.slice(0, 8),
    weekLabel: weekCycles[0]?.weekLabel || '',
    myStatus: inside.some(a => String(a.user?._id || a.user) === String(req.user._id)),
  });
});
