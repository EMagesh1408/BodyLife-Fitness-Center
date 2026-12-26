const WorkoutCategory = require('../models/WorkoutCategory');
const Exercise = require('../models/Exercise');
const WorkoutCycle = require('../models/WorkoutCycle');
const { asyncHandler } = require('../middleware/auth');
const { getWeekStart, weekLabel, todayKey } = require('../utils/week');
const { CATEGORIES } = require('../utils/seedData');
const { metFor, guideStepsFor, estimateKcal, rotateChunk } = require('../utils/fitness');
const User = require('../models/User');

/** Seed the default library when empty; backfill kcal/guide data on older libraries. */
async function ensureSeeded() {
  if (!(await WorkoutCategory.countDocuments())) {
    for (const cat of CATEGORIES) {
      const created = await WorkoutCategory.create({ name: cat.name, icon: cat.icon, color: cat.color, description: cat.description, order: cat.order });
      await Exercise.insertMany(cat.exercises.map((e, i) => ({
        category: created._id, name: e[0], targetMuscle: e[1], variation: e[2], defaultSets: e[3], defaultReps: e[4], order: i + 1,
        met: metFor(e[0], cat.name), guideSteps: guideStepsFor(e[0], e[2], e[1]),
      })));
    }
    return;
  }
  const stale = await Exercise.find({ $or: [{ met: 0 }, { met: { $exists: false } }] }).lean();
  if (stale.length) {
    const cats = await WorkoutCategory.find().select('name').lean();
    const nameOf = Object.fromEntries(cats.map(c => [String(c._id), c.name]));
    await Promise.all(stale.map(e => Exercise.updateOne({ _id: e._id },
      { $set: { met: metFor(e.name, nameOf[String(e.category)]), guideSteps: guideStepsFor(e.name, e.variation, e.targetMuscle) } })));
  }
}

const snapshot = (e) => ({
  exercise: e._id, name: e.name, targetMuscle: e.targetMuscle, variation: e.variation || '',
  met: e.met || metFor(e.name), defaultSets: e.defaultSets || 4, defaultReps: e.defaultReps || 10,
  restSeconds: e.restSeconds || 60, guideSteps: e.guideSteps?.length ? e.guideSteps : guideStepsFor(e.name, e.variation, e.targetMuscle),
  animationUrl: e.animationUrl || '',
});

/** Pick this week's exercises per category.
 *  fixed:  rotate chunks — 8 chest exercises at 4/week → this week 1-4, next week 5-8 (no repeat).
 *  custom: the member's saved picks (by id, falling back to name). */
function planForWeek(user, categories, exercises, ws) {
  const perWeek = Math.max(1, Math.min(12, Number(user?.weeklyExerciseCount) || 4));
  let rotationLabel = '', nextWeekNames = [];
  const isCustom = user?.planMode === 'custom' && (user.customPlan || []).length;
  const picked = new Map((user?.customPlan || []).map(p => [String(p.category || p.categoryName), p]));
  const cats = categories.map(c => {
    const pool = exercises.filter(e => String(e.category) === String(c._id));
    let chosen = pool;
    if (isCustom) {
      const p = picked.get(String(c._id)) || picked.get(c.name);
      if (p) {
        const ids = new Set((p.exerciseIds || []).map(String));
        chosen = pool.filter(e => ids.has(String(e._id)) || (p.exerciseNames || []).includes(e.name));
        if (!chosen.length) chosen = pool.slice(0, perWeek);
      } else chosen = [];
    } else {
      const r = rotateChunk(pool, ws, perWeek);
      chosen = r.selected; rotationLabel = r.label;
      nextWeekNames.push(...r.next.map(e => e.name));
    }
    return { category: c._id, categoryName: c.name, exercises: chosen.map(snapshot) };
  }).filter(c => c.exercises.length);
  return { categories: cats, planMode: isCustom ? 'custom' : 'fixed', rotationLabel, nextWeekNames };
}

/** Get (or create) this member's weekly cycle — remaining exercises stay pending. */
async function getOrCreateCycle(userId, weekStartDate) {
  const ws = getWeekStart(weekStartDate || new Date());
  let cycle = await WorkoutCycle.findOne({ user: userId, weekStart: ws });
  if (cycle) return cycle;
  await ensureSeeded();
  const member = await User.findById(userId).select('planMode weeklyExerciseCount customPlan weightKg').lean();
  const categories = await WorkoutCategory.find({ isActive: true }).sort({ order: 1 });
  const exercises = await Exercise.find({ isActive: true }).sort({ order: 1 });
  const we = new Date(ws); we.setDate(we.getDate() + 6); we.setHours(23, 59, 59, 999);
  const plan = planForWeek(member || {}, categories, exercises, ws);
  cycle = await WorkoutCycle.create({
    user: userId, weekStart: ws, weekEnd: we, weekLabel: weekLabel(ws),
    planMode: plan.planMode, rotationLabel: plan.rotationLabel, nextWeekNames: plan.nextWeekNames,
    categories: plan.categories,
  });
  return cycle;
}

const cycleJSON = (cycle, userName) => {
  const p = cycle.progress();
  return { _id: cycle._id, weekStart: cycle.weekStart, weekEnd: cycle.weekEnd, weekLabel: cycle.weekLabel, status: cycle.status, planMode: cycle.planMode, rotationLabel: cycle.rotationLabel, nextWeekNames: cycle.nextWeekNames, user: cycle.user, userName, ...p, categories: cycle.categories };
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
  if (completed && !ex.logs.length) ex.logs.push({ date: todayKey(), sets: ex.defaultSets || 0, reps: ex.defaultReps || 0, weightKg: 0 });
  const last = ex.logs[ex.logs.length - 1];
  ex.kcalEstimate = completed ? estimateKcal({ weightKg: req.user.weightKg, sets: last?.sets || ex.defaultSets, reps: last?.reps || ex.defaultReps, met: ex.met, name: ex.name, categoryName: cat.categoryName, restSeconds: ex.restSeconds }) : 0;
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
  ex.kcalEstimate = estimateKcal({ weightKg: req.user.weightKg, sets: ex.logs[ex.logs.length - 1]?.sets, reps: ex.logs[ex.logs.length - 1]?.reps, met: ex.met, name: ex.name, categoryName: cat.categoryName, restSeconds: ex.restSeconds });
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

// GET /api/workouts/my-plan — my fixed/custom plan preference + what next week will bring
exports.myPlan = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('planMode weeklyExerciseCount customPlan').lean();
  const cycle = await getOrCreateCycle(req.user._id, new Date());
  res.json({ planMode: user.planMode, weeklyExerciseCount: user.weeklyExerciseCount, customPlan: user.customPlan, rotationLabel: cycle.rotationLabel, nextWeekNames: cycle.nextWeekNames });
});

// PUT /api/workouts/my-plan {planMode, weeklyExerciseCount, customPlan}
// Applies immediately to a fresh (not-yet-started) current week; otherwise from next week.
exports.saveMyPlan = asyncHandler(async (req, res) => {
  const { planMode, weeklyExerciseCount, customPlan } = req.body || {};
  if (planMode !== undefined) req.user.planMode = planMode === 'custom' ? 'custom' : 'fixed';
  if (weeklyExerciseCount !== undefined) req.user.weeklyExerciseCount = Math.max(1, Math.min(12, Number(weeklyExerciseCount) || 4));
  if (Array.isArray(customPlan)) req.user.customPlan = customPlan;
  await req.user.save();
  const ws = getWeekStart(new Date());
  const current = await WorkoutCycle.findOne({ user: req.user._id, weekStart: ws });
  const started = current?.categories.some(c => c.exercises.some(e => e.completed));
  if (current && !started) await WorkoutCycle.deleteOne({ _id: current._id }); // rebuild with new plan on next load
  const cycle = await getOrCreateCycle(req.user._id, new Date());
  res.json({ ...cycleJSON(cycle), appliedFrom: current && started ? 'next week (this week already started)' : 'now' });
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
