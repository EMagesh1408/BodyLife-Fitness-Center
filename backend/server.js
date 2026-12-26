require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { errorHandler } = require('./middleware/auth');
const { ensureSeeded } = require('./controllers/workoutController');
const ensureAdmin = require('./utils/ensureAdmin');

const app = express();
// CLIENT_URL may be one URL or a comma-separated list (local dev + production frontend)
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map(s => s.trim()).filter(Boolean);
app.use(cors({
  origin: (origin, cb) => (!origin || allowedOrigins.includes(origin)) ? cb(null, true) : cb(new Error('CORS: origin not allowed')),
  credentials: true,
}));
app.use(express.json({ limit: '3mb' })); // allows profile-photo data URLs

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/attendance', require('./routes/attendanceRoutes'));
app.use('/api/workouts', require('./routes/workoutRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/settings', require('./routes/settingsRoutes'));
app.use('/api/push', require('./routes/pushRoutes'));
app.use('/api', (req, res) => res.status(404).json({ message: 'API route not found' }));
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
connectDB().then(async () => {
  await ensureSeeded().catch(e => console.error('Workout library seed:', e.message));
  await ensureAdmin().catch(e => console.error('Admin ensure:', e.message));
  app.listen(PORT, () => console.log(`API server running on http://localhost:${PORT}`));
});
