import mongoose from 'mongoose';

export const MAX = { internal: 20, mid: 30, final: 50 };

export function gradeFor(pct) {
  if (pct >= 90) return 'O';
  if (pct >= 80) return 'A+';
  if (pct >= 70) return 'A';
  if (pct >= 60) return 'B+';
  if (pct >= 50) return 'B';
  if (pct >= 40) return 'C';
  return 'F';
}

export const GRADE_POINTS = { O: 10, 'A+': 9, A: 8, 'B+': 7, B: 6, C: 5, F: 0 };

const markSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    internal: { type: Number, min: 0, max: MAX.internal, required: true },
    mid: { type: Number, min: 0, max: MAX.mid, required: true },
    final: { type: Number, min: 0, max: MAX.final, required: true },
    total: Number,
    percentage: Number,
    grade: String,
  },
  { timestamps: true }
);

markSchema.index({ student: 1, subject: 1 }, { unique: true });
markSchema.index({ subject: 1 });

export function computeMark(m) {
  const total = m.internal + m.mid + m.final;
  const percentage = Math.round((total / 100) * 10000) / 100;
  return { ...m, total, percentage, grade: gradeFor(percentage) };
}

export default mongoose.model('Mark', markSchema);
