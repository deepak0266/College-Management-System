import mongoose from 'mongoose';

// One document per class + subject + date keeps the collection small enough for Atlas M0.
const attendanceSchema = new mongoose.Schema(
  {
    classRoom: { type: mongoose.Schema.Types.ObjectId, ref: 'ClassRoom', required: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    date: { type: Date, required: true },
    // Lecture number in the day, so a subject can have more than one lecture per date.
    period: { type: Number, min: 1, max: 8, default: 1 },
    records: [
      {
        _id: false,
        student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
        status: { type: String, enum: ['present', 'absent'], required: true },
      },
    ],
  },
  { timestamps: true }
);

attendanceSchema.index({ subject: 1, date: 1, period: 1 }, { unique: true });
attendanceSchema.index({ 'records.student': 1 });

export default mongoose.model('Attendance', attendanceSchema);
