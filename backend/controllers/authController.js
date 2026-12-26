const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const { asyncHandler } = require('../middleware/auth');

const sendAuth = (res, user, status = 200) =>
  res.status(status).json({ token: generateToken(user), user: user.toSafeJSON() });

// POST /api/auth/register  (public — first account / self sign-up becomes member; promote via admin panel)
exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, weightKg, heightCm, goal, gender, dateOfBirth, avatar } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
  if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'An account with this email already exists' });
  const user = await User.create({ name, email, password, phone, weightKg, heightCm, goal, gender, dateOfBirth, avatar, role: 'member' });
  sendAuth(res, user, 201);
});

// POST /api/auth/login — accepts email OR username (admin uses the .env username)
exports.login = asyncHandler(async (req, res) => {
  const identifier = String(req.body.email || req.body.username || '').trim().toLowerCase();
  const { password } = req.body;
  const user = await User.findOne({ $or: [{ email: identifier }, { username: identifier }] }).select('+password');
  if (!user || !(await user.comparePassword(password || '')))
    return res.status(401).json({ message: 'Invalid email or password' });
  if (!user.isActive) return res.status(403).json({ message: 'This account has been deactivated. Contact the gym admin.' });
  user.lastSeenAt = new Date(); await user.save();
  sendAuth(res, user);
});

// GET /api/auth/me
exports.me = asyncHandler(async (req, res) => res.json({ user: req.user.toSafeJSON() }));

// PUT /api/auth/profile — name, email, photo, gender, DOB, phone, body stats & goal are all editable
exports.updateProfile = asyncHandler(async (req, res) => {
  if (req.body.email) {
    const newEmail = String(req.body.email).toLowerCase().trim();
    const taken = await User.findOne({ email: newEmail, _id: { $ne: req.user._id } });
    if (taken) return res.status(409).json({ message: 'That email is already used by another account' });
    req.user.email = newEmail;
  }
  const allowed = ['name', 'phone', 'weightKg', 'heightCm', 'goal', 'gender', 'dateOfBirth', 'avatar', 'notifyFavorites', 'activityLevel'];
  allowed.forEach(k => { if (req.body[k] !== undefined) req.user[k] = req.body[k]; });
  await req.user.save();
  res.json({ user: req.user.toSafeJSON() });
});

// PUT /api/auth/change-password
exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword || ''))) return res.status(401).json({ message: 'Current password is incorrect' });
  if (!newPassword || newPassword.length < 6) return res.status(400).json({ message: 'New password must be at least 6 characters' });
  user.password = newPassword; await user.save();
  res.json({ message: 'Password updated' });
});
