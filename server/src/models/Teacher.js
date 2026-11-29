import mongoose from 'mongoose';

const teacherSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, match: [/^[6-9]\d{9}$/, 'Phone must be a valid 10-digit number'] },
    department: { type: String, required: true },
    qualification: { type: String, required: true },
    joiningDate: { type: Date, required: true },
  },
  { timestamps: true }
);

export default mongoose.model('Teacher', teacherSchema);
