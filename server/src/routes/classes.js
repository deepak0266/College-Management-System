import { Router } from 'express';
import ClassRoom from '../models/ClassRoom.js';
import Student from '../models/Student.js';
import Subject from '../models/Subject.js';
import { protect, allow } from '../middleware/auth.js';
import { HttpError, requireFields, pick } from '../utils/http.js';

const router = Router();
router.use(protect);

const count = (arr) => Object.fromEntries(arr.map((c) => [String(c._id), c.n]));

// The academic year starts in July; batch = year of admission.
export function batchFor(semester, now = new Date()) {
  const start = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  return start - (Math.ceil(semester / 2) - 1);
}

router.get('/', allow('admin', 'teacher'), async (_req, res) => {
  const [classes, students, subjects] = await Promise.all([
    ClassRoom.find().sort({ course: 1, year: 1, section: 1 }),
    Student.aggregate([{ $group: { _id: '$classRoom', n: { $sum: 1 } } }]),
    Subject.aggregate([{ $group: { _id: { c: '$classRoom', s: '$semester' }, n: { $sum: 1 } } }]),
  ]);
  const s = count(students);
  const sub = Object.fromEntries(subjects.map((x) => [`${x._id.c}-${x._id.s}`, x.n]));
  res.json(classes.map((c) => ({ ...c.toJSON(), studentCount: s[c.id] || 0, subjectCount: sub[`${c.id}-${c.semester}`] || 0 })));
});

router.post('/', allow('admin'), async (req, res) => {
  requireFields(req.body, ['course', 'section', 'semester']);
  const data = pick(req.body, ['course', 'section', 'semester', 'batch']);
  data.semester = Number(data.semester);
  data.batch = Number(data.batch) || batchFor(data.semester);
  res.status(201).json(await ClassRoom.create(data));
});

router.put('/:id', allow('admin'), async (req, res) => {
  const cls = await ClassRoom.findById(req.params.id);
  if (!cls) throw new HttpError(404, 'Class not found');
  Object.assign(cls, pick(req.body, ['course', 'section', 'semester', 'batch']));
  await cls.save();
  await Student.updateMany({ classRoom: cls._id }, { course: cls.course, year: cls.year, section: cls.section });
  res.json(cls);
});

// Move a class to the next semester. Old subjects, marks and attendance stay as history.
router.post('/:id/promote', allow('admin'), async (req, res) => {
  const cls = await ClassRoom.findById(req.params.id);
  if (!cls) throw new HttpError(404, 'Class not found');
  if (cls.semester >= 8) throw new HttpError(400, 'This class is already in the final semester');
  cls.semester += 1;
  await cls.save();
  await Student.updateMany({ classRoom: cls._id }, { year: cls.year });
  res.json({ message: `${cls.name} moved to semester ${cls.semester}. Add subjects for the new semester.`, classRoom: cls });
});

router.delete('/:id', allow('admin'), async (req, res) => {
  if (await Student.exists({ classRoom: req.params.id })) {
    throw new HttpError(400, 'Move or delete the students in this class first');
  }
  await Subject.deleteMany({ classRoom: req.params.id });
  await ClassRoom.deleteOne({ _id: req.params.id });
  res.json({ message: 'Class deleted' });
});

export default router;
