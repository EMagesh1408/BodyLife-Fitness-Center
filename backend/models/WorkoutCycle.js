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
  categories: [categoryEntrySchema],
}, { timestamps: true });

workoutCycleSchema.index({ user: 1, weekStart: 1 }, { unique: true });

workoutCycleSchema.methods.progress = function () {
  let total = 0, done = 0;
  this.categories.forEach(c => c.exercises.forEach(e => { total++; if (e.completed) done++; }));
  return { total, done, percent: total ? Math.round((done / total) * 100) : 0 };
};

module.exports = mongoose.model('WorkoutCycle', workoutCycleSchema);
