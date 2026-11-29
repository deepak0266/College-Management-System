import mongoose from 'mongoose';

const subjectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, uppercase: true, trim: true },
    classRoom: { type: mongoose.Schema.Types.ObjectId, ref: 'ClassRoom', required: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher' },
    semester: { type: Number, min: 1, max: 8, required: true },
    credits: { type: Number, min: 1, max: 6, default: 4 },
  },
  { timestamps: true }
);

subjectSchema.index({ classRoom: 1, code: 1 }, { unique: true });

export default mongoose.model('Subject', subjectSchema);
