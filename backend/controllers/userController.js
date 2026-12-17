const User = require('../models/User');
const Attendance = require('../models/Attendance');
const WorkoutCycle = require('../models/WorkoutCycle');
const { asyncHandler } = require('../middleware/auth');
const { getWeekStart, todayKey } = require('../utils/week');

// GET /api/users  (admin)
exports.listUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 }).lean();
  const today = todayKey();
  const inside = await Attendance.find({ date: today, checkOut: null }).select('user').lean();
  const insideIds = new Set(inside.map(a => String(a.user)));
  const weekStart = getWeekStart();
  const cycles = await WorkoutCycle.find({ weekStart }).lean();
  const progress = {};
  cycles.forEach(c => {
    let total = 0, done = 0;
    c.categories.forEach(cat => cat.exercises.forEach(e => { total++; if (e.completed) done++; }));
    progress[String(c.user)] = total ? Math.round((done / total) * 100) : 0;
  });
  res.json(users.map(u => ({ ...u, password: undefined, isInside: insideIds.has(String(u._id)), weekProgress: progress[String(u._id)] || 0 })));
});

// POST /api/users  (admin creates a member)
exports.createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone, weightKg, heightCm, goal } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
  if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email already registered' });
  const user = await User.create({ name, email, password, role: role === 'admin' ? 'admin' : 'member', phone, weightKg, heightCm, goal });
  res.status(201).json({ user: user.toSafeJSON() });
});

// PUT /api/users/:id  (admin edits member — never password here)
exports.updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'Member not found' });
  ['name', 'phone', 'weightKg', 'heightCm', 'goal', 'role', 'isActive'].forEach(k => { if (req.body[k] !== undefined) user[k] = req.body[k]; });
  if (req.body.email) user.email = req.body.email.toLowerCase();
  if (req.body.password) user.password = req.body.password;
  if (user._id.equals(req.user._id) && req.body.isActive === false) return res.status(400).json({ message: 'You cannot deactivate your own account' });
  await user.save();
  res.json({ user: user.toSafeJSON() });
});

// DELETE /api/users/:id  (admin removes member + their records)
exports.deleteUser = asyncHandler(async (req, res) => {
  if (req.params.id === String(req.user._id)) return res.status(400).json({ message: 'You cannot delete your own account' });
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'Member not found' });
  await Attendance.deleteMany({ user: user._id });
  await WorkoutCycle.deleteMany({ user: user._id });
  await user.deleteOne();
  res.json({ message: 'Member removed' });
});
