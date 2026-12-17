const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  date: { type: String, required: true, index: true }, // YYYY-MM-DD (local day)
  checkIn: { type: Date, required: true },
  checkOut: { type: Date, default: null },
}, { timestamps: true });

attendanceSchema.virtual('durationMinutes').get(function () {
  return this.checkOut ? Math.round((this.checkOut - this.checkIn) / 60000) : null;
});

// One attendance session per member per day keeps history clean & prevents duplicate active check-ins.
attendanceSchema.index({ user: 1, date: 1 }, { unique: true });
attendanceSchema.index({ checkOut: 1, checkIn: -1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
