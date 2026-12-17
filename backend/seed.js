require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Attendance = require('./models/Attendance');
const WorkoutCycle = require('./models/WorkoutCycle');
const GymSettings = require('./models/GymSettings');
const { ensureSeeded } = require('./controllers/workoutController');
const ensureAdmin = require('./utils/ensureAdmin');

// Legacy demo accounts that must never exist in a real deployment
const DEMO_EMAILS = ['admin@gym.com', 'member@gym.com', 'sam@gym.com', 'jordan@gym.com'];

(async () => {
  await connectDB();

  // 1) Remove ALL demo data: demo users + their attendance & workout records
  const demoUsers = await User.find({ email: { $in: DEMO_EMAILS } }).select('_id email');
  if (demoUsers.length) {
    const ids = demoUsers.map(u => u._id);
    await Attendance.deleteMany({ user: { $in: ids } });
    await WorkoutCycle.deleteMany({ user: { $in: ids } });
    await User.deleteMany({ _id: { $in: ids } });
    console.log(`Removed ${demoUsers.length} demo account(s): ${demoUsers.map(u => u.email).join(', ')} (with their attendance & workout history)`);
  } else {
    console.log('No demo accounts found — database already clean.');
  }

  // 2) Default workout library (8 categories / 64 exercises) — real app data, seeded if empty
  await ensureSeeded();
  console.log('Workout library ready (Chest, Back, Shoulders, Biceps, Triceps, Legs, Abs, Cardio).');

  // 3) Gym settings defaults
  if (!(await GymSettings.findOne())) await GymSettings.create({});
  console.log('Gym settings ready: Body Life Fitness Center.');

  // 4) The ONLY pre-created account: admin from backend/.env (ADMIN_USERNAME / ADMIN_PASSWORD)
  const admin = await ensureAdmin();
  if (admin) console.log(`Admin login ready — username: "${admin.username}" (password is stored only in backend/.env)`);

  console.log('\nDone. No demo members exist — real members join via the Register page or Admin Panel → Add member.');
  await mongoose.disconnect();
  process.exit(0);
})().catch(async (e) => { console.error(e); await mongoose.disconnect().catch(() => {}); process.exit(1); });
