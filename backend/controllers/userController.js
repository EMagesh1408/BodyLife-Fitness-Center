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

// GET /api/users/members — lite member list for any logged-in user (favorites picker)
exports.listMembers = asyncHandler(async (req, res) => {
  const members = await User.find({ isActive: true, _id: { $ne: req.user._id } }).select('name avatar role').sort({ name: 1 }).lean();
  const inside = await Attendance.find({ date: todayKey(), checkOut: null }).select('user').lean();
  const insideIds = new Set(inside.map(a => String(a.user)));
  res.json(members.map(m => ({ ...m, isInside: insideIds.has(String(m._id)) })));
});

// GET /api/users/me/favorites — my favorite members
exports.myFavorites = asyncHandler(async (req, res) => {
  const favs = await User.find({ _id: { $in: req.user.favorites || [] } }).select('name avatar role').sort({ name: 1 }).lean();
  res.json(favs);
});

// POST /api/users/me/favorites {favoriteId} — add favorite (idempotent)
exports.addFavorite = asyncHandler(async (req, res) => {
  const id = req.body?.favoriteId || req.body?.userId;
  if (!id || String(id) === String(req.user._id)) return res.status(400).json({ message: 'You cannot favorite yourself.' });
  if (!(await User.findById(id).select('_id'))) return res.status(404).json({ message: 'Member not found' });
  if (!req.user.favorites.some(f => String(f) === String(id))) req.user.favorites.push(id);
  await req.user.save();
  res.status(201).json({ favorites: req.user.favorites });
});

// DELETE /api/users/me/favorites/:id — remove favorite
exports.removeFavorite = asyncHandler(async (req, res) => {
  req.user.favorites = req.user.favorites.filter(f => String(f) !== String(req.params.id));
  await req.user.save();
  res.json({ favorites: req.user.favorites });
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
  await User.updateMany({ favorites: user._id }, { $pull: { favorites: user._id } });
  await require('../models/PushSubscription').deleteMany({ user: user._id });
  await user.deleteOne();
  res.json({ message: 'Member removed' });
});
