const User = require('../models/User');

/**
 * The single admin account comes ONLY from backend/.env:
 *   ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_EMAIL, ADMIN_NAME
 * On every server start this creates the admin if missing, or syncs
 * role/username/email/password from .env so the env login always works.
 * No demo accounts are ever created here.
 */
async function ensureAdmin() {
  const username = (process.env.ADMIN_USERNAME || '').trim();
  const password = process.env.ADMIN_PASSWORD || '';
  const email = (process.env.ADMIN_EMAIL || 'admin@bodylifefitness.com').toLowerCase().trim();
  const name = (process.env.ADMIN_NAME || username || 'Admin').trim();
  if (!username || !password) {
    console.warn('ADMIN_USERNAME / ADMIN_PASSWORD not set in .env — no admin account ensured');
    return null;
  }
  let user = await User.findOne({
    $or: [
      { email },
      { username: { $regex: `^${username}$`, $options: 'i' } },
    ],
  });
  if (!user) {
    user = await User.create({ name, username, email, password, role: 'admin', isActive: true });
    console.log(`Admin account created from .env: username "${username}"`);
  } else {
    user.name = name;
    user.username = username;
    // keep email unique-safe: only change if no other account owns it
    const clash = await User.findOne({ email, _id: { $ne: user._id } });
    if (!clash) user.email = email;
    user.role = 'admin';
    user.isActive = true;
    user.password = password; // pre-save hook bcrypt-hashes it; .env is the source of truth
    await user.save();
    console.log(`Admin account synced from .env: username "${username}"`);
  }
  return user;
}

module.exports = ensureAdmin;
