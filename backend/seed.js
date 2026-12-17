require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Attendance = require('./models/Attendance');
const GymSettings = require('./models/GymSettings');
const { ensureSeeded } = require('./controllers/workoutController');
const { todayKey } = require('./utils/week');

(async () => {
  await connectDB();
  await ensureSeeded();
  if (!(await GymSettings.findOne())) await GymSettings.create({});

  const upsert = async (data) => {
    const u = await User.findOne({ email: data.email });
    if (u) return u;
    return User.create(data);
  };
  const admin = await upsert({ name: 'Gym Admin', email: 'admin@gym.com', password: 'Admin123!', role: 'admin', phone: '+1 555 0100' });
  const member = await upsert({ name: 'Alex Morgan', email: 'member@gym.com', password: 'Member123!', role: 'member', phone: '+1 555 0101', weightKg: 78, heightCm: 178, goal: 'Build muscle & stay consistent' });
  await upsert({ name: 'Sam Carter', email: 'sam@gym.com', password: 'Member123!', role: 'member', phone: '+1 555 0102', weightKg: 68, heightCm: 172, goal: 'Lose fat, improve cardio' });
  await upsert({ name: 'Jordan Lee', email: 'jordan@gym.com', password: 'Member123!', role: 'member', weightKg: 85, heightCm: 182, goal: 'Strength — squat 120kg' });

  // One sample completed session today for the demo member (idempotent)
  const today = todayKey();
  const exists = await Attendance.findOne({ user: member._id, date: today });
  if (!exists) {
    const in30 = new Date(Date.now() - 52 * 60000);
    await Attendance.create({ user: member._id, date: today, checkIn: in30, checkOut: new Date(Date.now() - 4 * 60000) });
  }
  console.log('\nSeed complete. Demo accounts:');
  console.log('  Admin:  admin@gym.com / Admin123!');
  console.log('  Member: member@gym.com / Member123!  (also sam@ / jordan@)');
  await mongoose.disconnect();
  process.exit(0);
})().catch(async (e) => { console.error(e); await mongoose.disconnect().catch(() => {}); process.exit(1); });
