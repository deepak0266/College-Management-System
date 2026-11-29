import mongoose from 'mongoose';

const noticeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    content: { type: String, required: true, maxlength: 3000 },
    audience: { type: String, enum: ['all', 'teachers', 'students', 'class'], default: 'all' },
    classRoom: { type: mongoose.Schema.Types.ObjectId, ref: 'ClassRoom' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export default mongoose.model('Notice', noticeSchema);
