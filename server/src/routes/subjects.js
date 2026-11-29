import { Router } from 'express';
import Subject from '../models/Subject.js';
import Teacher from '../models/Teacher.js';
import ClassRoom from '../models/ClassRoom.js';
import Mark from '../models/Mark.js';
import Attendance from '../models/Attendance.js';
import { protect, allow } from '../middleware/auth.js';
import { HttpError, requireFields, pick } from '../utils/http.js';

const router = Router();
router.use(protect);

const FIELDS = ['name', 'code', 'classRoom', 'teacher', 'semester', 'credits'];

// Current-semester subjects of the logged-in teacher.
export async function teacherSubjects(userId, { all = false } = {}) {
  const teacher = await Teacher.findOne({ user: userId });
  if (!teacher) return [];
  const subjects = await Subject.find({ teacher: teacher._id }).populate('classRoom').sort({ code: 1 }).lean();
  return all ? subjects : subjects.filter((s) => s.classRoom && s.semester === s.classRoom.semester);
}

router.get('/mine', allow('teacher'), async (req, res) => {
  res.json(await teacherSubjects(req.user._id));
});

router.get('/', allow('admin'), async (req, res) => {
  const filter = {};
  if (req.query.classRoom) filter.classRoom = req.query.classRoom;
  if (req.query.semester) filter.semester = Number(req.query.semester);
  res.json(await Subject.find(filter).populate('classRoom').populate('teacher', 'name department').sort({ semester: -1, code: 1 }));
});

router.post('/', allow('admin'), async (req, res) => {
  requireFields(req.body, ['name', 'code', 'classRoom']);
  const data = pick(req.body, FIELDS);
  if (!data.teacher) delete data.teacher;
  if (!data.semester) {
    const cls = await ClassRoom.findById(data.classRoom);
    if (!cls) throw new HttpError(400, 'Class not found');
    data.semester = cls.semester;
  }
  res.status(201).json(await Subject.create(data));
});

router.put('/:id', allow('admin'), async (req, res) => {
  const subject = await Subject.findById(req.params.id);
  if (!subject) throw new HttpError(404, 'Subject not found');
  const data = pick(req.body, FIELDS);
  if (data.teacher === '') data.teacher = undefined;
  Object.assign(subject, data);
  await subject.save();
  res.json(subject);
});

router.delete('/:id', allow('admin'), async (req, res) => {
  await Promise.all([
    Mark.deleteMany({ subject: req.params.id }),
    Attendance.deleteMany({ subject: req.params.id }),
    Subject.deleteOne({ _id: req.params.id }),
  ]);
  res.json({ message: 'Subject deleted' });
});

export default router;
