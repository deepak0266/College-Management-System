import mongoose from 'mongoose';

// A class is one batch + section of a course. It moves through semesters 1-8; year is derived from semester.
const classSchema = new mongoose.Schema(
  {
    course: { type: String, required: true, uppercase: true, trim: true },
    section: { type: String, required: true, uppercase: true, trim: true },
    batch: { type: Number, required: true, min: 2000, max: 2100 },
    semester: { type: Number, required: true, min: 1, max: 8 },
    year: { type: Number, min: 1, max: 4 },
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

classSchema.pre('validate', function () {
  this.year = Math.ceil(this.semester / 2);
});

classSchema.index({ course: 1, batch: 1, section: 1 }, { unique: true });
classSchema.virtual('name').get(function () {
  return `${this.course} Year ${this.year} - ${this.section}`;
});

export default mongoose.model('ClassRoom', classSchema);
