const mongoose = require('mongoose');

// One cycle per member per week. Exercises are snapshotted when the cycle is created,
// so admin edits to the library never rewrite a member's past weeks.
// Completed exercises stay completed; pending ones are shown next session in the same week.
const logSchema = new mongoose.Schema({
  date: { type: String, required: true }, // YYYY-MM-DD
  sets: { type: Number, default: 0 },
  reps: { type: Number, default: 0 },
  weightKg: { type: Number, default: 0 },
  notes: { type: String, default: '' },
}, { _id: true });

const exerciseEntrySchema = new mongoose.Schema({
  exercise: { type: mongoose.Schema.Types.ObjectId, ref: 'Exercise', default: null },
  name: { type: String, required: true },
  targetMuscle: { type: String, default: '' },
  variation: { type: String, default: '' },
  met: { type: Number, default: 0 },
  defaultSets: { type: Number, default: 4 },
  defaultReps: { type: Number, default: 10 },
  restSeconds: { type: Number, default: 60 },
  guideSteps: [{ type: String }],
  animationUrl: { type: String, default: '' },
  kcalEstimate: { type: Number, default: 0 }, // filled on log/toggle from sets×reps×MET
  completed: { type: Boolean, default: false },
  completedAt: { type: Date, default: null },
  logs: [logSchema],
}, { _id: true });

const categoryEntrySchema = new mongoose.Schema({
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'WorkoutCategory', default: null },
  categoryName: { type: String, required: true },
  exercises: [exerciseEntrySchema],
}, { _id: true });

const workoutCycleSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  weekStart: { type: Date, required: true },
  weekEnd: { type: Date, required: true },
  weekLabel: { type: String, required: true },
  status: { type: String, enum: ['active', 'completed'], default: 'active' },
  planMode: { type: String, enum: ['fixed', 'custom'], default: 'fixed' },
  rotationLabel: { type: String, default: '' }, // e.g. "Week A of 2" — next week gets the other chunk
  nextWeekNames: [{ type: String }], // preview: exercises coming next week (already-done ones excluded)
  categories: [categoryEntrySchema],
}, { timestamps: true });

workoutCycleSchema.index({ user: 1, weekStart: 1 }, { unique: true });

workoutCycleSchema.methods.progress = function () {
  let total = 0, done = 0, kcalBurned = 0;
  this.categories.forEach(c => c.exercises.forEach(e => { total++; if (e.completed) done++; kcalBurned += e.kcalEstimate || 0; }));
  return { total, done, percent: total ? Math.round((done / total) * 100) : 0, kcalBurned };
};

module.exports = mongoose.model('WorkoutCycle', workoutCycleSchema);
