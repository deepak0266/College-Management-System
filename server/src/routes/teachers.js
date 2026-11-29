import { Router } from 'express';
import bcrypt from 'bcryptjs';
import Teacher from '../models/Teacher.js';
import User from '../models/User.js';
import Subject from '../models/Subject.js';
import { protect, allow } from '../middleware/auth.js';
import { HttpError, requireFields, pick, escapeRegex } from '../utils/http.js';

const router = Router();
router.use(protect, allow('admin'));

const FIELDS = ['name', 'email', 'phone', 'department', 'qualification', 'joiningDate'];

router.get('/', async (req, res) => {
  const filter = {};
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q.trim()), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { department: rx }];
  }
  const teachers = await Teacher.find(filter).sort({ name: 1 }).lean();
  const counts = await Subject.aggregate([{ $group: { _id: '$teacher', n: { $sum: 1 } } }]);
  const byId = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  res.json(teachers.map((t) => ({ ...t, subjectCount: byId[String(t._id)] || 0 })));
});

router.post('/', async (req, res) => {
  requireFields(req.body, FIELDS);
  const data = pick(req.body, FIELDS);
  if (await User.exists({ email: data.email.toLowerCase() })) throw new HttpError(409, 'Email already in use');

  const password = await bcrypt.hash(req.body.password || 'Password@123', 10);
  const user = await User.create({ name: data.name, email: data.email, password, role: 'teacher', mustChangePassword: true });
  try {
    res.status(201).json(await Teacher.create({ ...data, user: user._id }));
  } catch (err) {
    await user.deleteOne();
    throw err;
  }
});

router.put('/:id', async (req, res) => {
  const teacher = await Teacher.findById(req.params.id);
  if (!teacher) throw new HttpError(404, 'Teacher not found');
  Object.assign(teacher, pick(req.body, FIELDS));
  await teacher.save();
  await User.updateOne({ _id: teacher.user }, { name: teacher.name, email: teacher.email });
  res.json(teacher);
});

router.delete('/:id', async (req, res) => {
  const teacher = await Teacher.findById(req.params.id);
  if (!teacher) throw new HttpError(404, 'Teacher not found');
  await Promise.all([
    User.deleteOne({ _id: teacher.user }),
    Subject.updateMany({ teacher: teacher._id }, { $unset: { teacher: 1 } }),
    teacher.deleteOne(),
  ]);
  res.json({ message: 'Teacher deleted' });
});

export default router;
