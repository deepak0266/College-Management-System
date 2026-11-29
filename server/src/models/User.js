import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    phone: { type: String, unique: true, sparse: true, match: [/^[6-9]\d{9}$/, 'Phone must be a valid 10-digit number'] },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['admin', 'teacher', 'student', 'parent'], required: true },
    mustChangePassword: { type: Boolean, default: false },
  },
  { timestamps: true }
);

userSchema.pre('validate', function (next) {
  if (!this.email && !this.phone) this.invalidate('email', 'Email or phone is required');
  next();
});

export default mongoose.model('User', userSchema);
