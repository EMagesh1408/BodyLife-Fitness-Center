const WorkoutCategory = require('../models/WorkoutCategory');
const Exercise = require('../models/Exercise');
const WorkoutCycle = require('../models/WorkoutCycle');
const { asyncHandler } = require('../middleware/auth');
const { getWeekStart, weekLabel, todayKey } = require('../utils/week');
const { CATEGORIES } = require('../utils/seedData');

/** Seed the default library when the categories collection is empty. */
async function ensureSeeded() {
  if (await WorkoutCategory.countDocuments()) return;
  for (const cat of CATEGORIES) {
    const created = await WorkoutCategory.create({ name: cat.name, icon: cat.icon, color: cat.color, description: cat.description, order: cat.order });
    await Exercise.insertMany(cat.exercises.map((e, i) => ({
      category: created._id, name: e[0], targetMuscle: e[1], variation: e[2], defaultSets: e[3], defaultReps: e[4], order: i + 1,
    })));
  }
}

/** Get (or create) this member's weekly cycle — remaining exercises stay pending. */
async function getOrCreateCycle(userId, weekStartDate) {
  const ws = getWeekStart(weekStartDate || new Date());
  let cycle = await WorkoutCycle.findOne({ user: userId, weekStart: ws });
  if (cycle) return cycle;
  await ensureSeeded();
  const categories = await WorkoutCategory.find({ isActive: true }).sort({ order: 1 });
  const exercises = await Exercise.find({ isActive: true }).sort({ order: 1 });
  const we = new Date(ws); we.setDate(we.getDate() + 6); we.setHours(23, 59, 59, 999);
  cycle = await WorkoutCycle.create({
    user: userId, weekStart: ws, weekEnd: we, weekLabel: weekLabel(ws),
    categories: categories.map(c => ({
      category: c._id, categoryName: c.name,
      exercises: exercises.filter(e => String(e.category) === String(c._id)).map(e => ({ exercise: e._id, name: e.name, targetMuscle: e.targetMuscle })),
    })),
  });
  return cycle;
}

const cycleJSON = (cycle, userName) => {
  const p = cycle.progress();
  return { _id: cycle._id, weekStart: cycle.weekStart, weekEnd: cycle.weekEnd, weekLabel: cycle.weekLabel, status: cycle.status, user: cycle.user, userName, ...p, categories: cycle.categories };
};

// GET /api/workouts/categories — library with exercises
exports.listCategories = asyncHandler(async (req, res) => {
  await ensureSeeded();
  const categories = await WorkoutCategory.find().sort({ order: 1, name: 1 }).lean();
  const exercises = await Exercise.find().sort({ order: 1 }).lean();
  res.json(categories.map(c => ({ ...c, exercises: exercises.filter(e => String(e.category) === String(c._id)) })));
});

// GET /api/workouts/weekly?date=YYYY-MM-DD — current (or requested) week cycle for me
exports.getWeekly = asyncHandler(async (req, res) => {
  const date = req.query.date ? new Date(`${req.query.date}T00:00:00`) : new Date();
  const cycle = await getOrCreateCycle(req.user._id, date);
  res.json(cycleJSON(cycle));
});

// GET /api/workouts/history — all past cycles for me (or ?userId for admin)
exports.history = asyncHandler(async (req, res) => {
  const userId = req.query.userId && req.user.role === 'admin' ? req.query.userId : req.user._id;
  const cycles = await WorkoutCycle.find({ user: userId }).sort({ weekStart: -1 }).limit(52);
  res.json(cycles.map(c => cycleJSON(c)));
});

// POST /api/workouts/toggle {categoryId, exerciseId, completed, weekStart?} — smart checkbox
exports.toggleExercise = asyncHandler(async (req, res) => {
  const { categoryId, exerciseId, completed, weekStart } = req.body;
  const cycle = await getOrCreateCycle(req.user._id, weekStart ? new Date(weekStart) : new Date());
  const cat = cycle.categories.id(categoryId) || cycle.categories.find(c => String(c._id) === String(categoryId));
  if (!cat) return res.status(404).json({ message: 'Category not found in this week\'s plan' });
  const ex = cat.exercises.id(exerciseId) || cat.exercises.find(e => String(e._id) === String(exerciseId));
  if (!ex) return res.status(404).json({ message: 'Exercise not found in this week\'s plan' });
  ex.completed = !!completed;
  ex.completedAt = completed ? new Date() : null;
  if (completed && !ex.logs.length) ex.logs.push({ date: todayKey(), sets: 0, reps: 0, weightKg: 0 });
  const p = cycle.progress();
  cycle.status = p.total && p.done === p.total ? 'completed' : 'active';
  await cycle.save();
  res.json(cycleJSON(cycle));
});

// POST /api/workouts/log {categoryId, exerciseId, date, sets, reps, weightKg, notes} — sets/reps/weight for an exercise
exports.logExercise = asyncHandler(async (req, res) => {
  const { categoryId, exerciseId, date, sets, reps, weightKg, notes } = req.body;
  const cycle = await getOrCreateCycle(req.user._id, date ? new Date(date) : new Date());
  const cat = cycle.categories.find(c => String(c._id) === String(categoryId));
  const ex = cat?.exercises.find(e => String(e._id) === String(exerciseId));
  if (!ex) return res.status(404).json({ message: 'Exercise not found' });
  const key = date || todayKey();
  const existing = ex.logs.find(l => l.date === key);
  if (existing) { existing.sets = sets ?? existing.sets; existing.reps = reps ?? existing.reps; existing.weightKg = weightKg ?? existing.weightKg; existing.notes = notes ?? existing.notes; }
  else ex.logs.push({ date: key, sets: sets || 0, reps: reps || 0, weightKg: weightKg || 0, notes: notes || '' });
  ex.completed = true; ex.completedAt = ex.completedAt || new Date();
  await cycle.save();
  res.json(cycleJSON(cycle));
});

// POST /api/workouts/new-week — explicitly start next/this fresh cycle (history is never deleted)
exports.startNewWeek = asyncHandler(async (req, res) => {
  const ws = getWeekStart(new Date());
  const existing = await WorkoutCycle.findOne({ user: req.user._id, weekStart: ws });
  if (existing) { existing.status = 'completed'; await existing.save(); }
  // Fresh cycle for same week gets a distinct snapshot by completing current then recreating next Monday isn't needed:
  // we create next week's cycle early so previous records remain untouched.
  const next = new Date(ws); next.setDate(next.getDate() + 7);
  const cycle = await getOrCreateCycle(req.user._id, next);
  res.status(201).json(cycleJSON(cycle));
});

// ---- Admin: category & exercise management ----
exports.createCategory = asyncHandler(async (req, res) => {
  const cat = await WorkoutCategory.create({ ...req.body, order: req.body.order || Date.now() % 1000 });
  res.status(201).json({ ...cat.toObject(), exercises: [] });
});
exports.updateCategory = asyncHandler(async (req, res) => {
  const cat = await WorkoutCategory.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!cat) return res.status(404).json({ message: 'Category not found' });
  res.json(cat);
});
exports.deleteCategory = asyncHandler(async (req, res) => {
  await Exercise.deleteMany({ category: req.params.id });
  await WorkoutCategory.findByIdAndDelete(req.params.id);
  res.json({ message: 'Category removed (future weeks only; past cycles keep their snapshots)' });
});
exports.createExercise = asyncHandler(async (req, res) => {
  const ex = await Exercise.create(req.body);
  res.status(201).json(ex);
});
exports.updateExercise = asyncHandler(async (req, res) => {
  const ex = await Exercise.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!ex) return res.status(404).json({ message: 'Exercise not found' });
  res.json(ex);
});
exports.deleteExercise = asyncHandler(async (req, res) => {
  await Exercise.findByIdAndDelete(req.params.id);
  res.json({ message: 'Exercise removed from library' });
});

// GET /api/workouts/admin/progress — every member's current-week progress (admin)
exports.adminProgress = asyncHandler(async (req, res) => {
  const ws = getWeekStart();
  const User = require('../models/User');
  const members = await User.find({ isActive: true }).select('name email role').sort({ name: 1 }).lean();
  const cycles = await WorkoutCycle.find({ weekStart: ws }).lean();
  const byUser = {};
  cycles.forEach(c => { let t = 0, d = 0; c.categories.forEach(cat => cat.exercises.forEach(e => { t++; if (e.completed) d++; })); byUser[String(c.user)] = { total: t, done: d, percent: t ? Math.round(d / t * 100) : 0 }; });
  res.json(members.map(m => ({ ...m, progress: byUser[String(m._id)] || { total: 0, done: 0, percent: 0 } })));
});

module.exports.ensureSeeded = ensureSeeded;
module.exports.getOrCreateCycle = getOrCreateCycle;
