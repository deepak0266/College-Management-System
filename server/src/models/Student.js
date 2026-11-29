import mongoose from 'mongoose';

const phone = { type: String, match: [/^[6-9]\d{9}$/, 'Phone must be a valid 10-digit number'] };

const studentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true },
    rollNo: { type: String, required: true, unique: true, uppercase: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { ...phone, required: true },
    gender: { type: String, enum: ['Male', 'Female', 'Other'], required: true },
    dob: { type: Date, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    classRoom: { type: mongoose.Schema.Types.ObjectId, ref: 'ClassRoom', required: true },
    course: { type: String, required: true },
    year: { type: Number, min: 1, max: 4, required: true },
    section: { type: String, required: true },
    guardianName: { type: String, required: true },
    guardianPhone: { ...phone, required: true },
    admissionDate: { type: Date, required: true },
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

studentSchema.index({ course: 1, year: 1, section: 1 });
studentSchema.index({ parent: 1 });

export default mongoose.model('Student', studentSchema);
