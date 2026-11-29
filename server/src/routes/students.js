import { Router } from 'express';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import Student from '../models/Student.js';
import User from '../models/User.js';
import ClassRoom from '../models/ClassRoom.js';
import Mark from '../models/Mark.js';
import Attendance from '../models/Attendance.js';
import { protect, allow } from '../middleware/auth.js';
import { HttpError, requireFields, pick, escapeRegex } from '../utils/http.js';

const router = Router();
router.use(protect, allow('admin'));

const FIELDS = ['name', 'rollNo', 'email', 'phone', 'gender', 'dob', 'address', 'city', 'state',
  'classRoom', 'guardianName', 'guardianPhone', 'admissionDate'];
const PHONE_RX = /^[6-9]\d{9}$/;
const DEFAULT_PASSWORD = 'Password@123';
const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function withClass(data) {
  const cls = await ClassRoom.findById(data.classRoom);
  if (!cls) throw new HttpError(400, 'Selected class does not exist');
  return { ...data, course: cls.course, year: cls.year, section: cls.section };
}

router.get('/', async (req, res) => {
  const { q, course, year, section } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

  const filter = {};
  if (course) filter.course = course;
  if (year) filter.year = Number(year);
  if (section) filter.section = section;
  if (q) {
    const rx = new RegExp(escapeRegex(q.trim()), 'i');
    filter.$or = [{ name: rx }, { rollNo: rx }, { email: rx }];
  }

  const [items, total] = await Promise.all([
    Student.find(filter).sort({ rollNo: 1 }).skip((page - 1) * limit).limit(limit),
    Student.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) || 1 });
});

router.post('/', async (req, res) => {
  requireFields(req.body, FIELDS);
  const data = await withClass(pick(req.body, FIELDS));
  if (await User.exists({ email: data.email.toLowerCase() })) throw new HttpError(409, 'Email already in use');

  const password = await bcrypt.hash(req.body.password || 'Password@123', 10);
  const user = await User.create({ name: data.name, email: data.email, password, role: 'student', mustChangePassword: true });
  try {
    res.status(201).json(await Student.create({ ...data, user: user._id }));
  } catch (err) {
    await user.deleteOne();
    throw err;
  }
});

// Bulk import from CSV rows. Class is given as course + year + section. Valid rows are created, others reported.
router.post('/bulk', async (req, res) => {
  const rows = Array.isArray(req.body.rows) ? req.body.rows : [];
  if (!rows.length) throw new HttpError(400, 'No rows to import');
  if (rows.length > 1000) throw new HttpError(400, 'Import at most 1000 rows at a time');

  const classes = await ClassRoom.find().lean();
  const classKey = (c, y, s) => `${String(c).toUpperCase().trim()}-${Number(y)}-${String(s).toUpperCase().trim()}`;
  const classMap = Object.fromEntries(classes.map((c) => [classKey(c.course, c.year, c.section), c]));
  const [existingEmails, existingRolls] = await Promise.all([
    User.distinct('email'),
    Student.distinct('rollNo'),
  ]);
  const emails = new Set(existingEmails);
  const rolls = new Set(existingRolls);
  const required = FIELDS.filter((f) => f !== 'classRoom').concat(['course', 'year', 'section']);

  const errors = [];
  const valid = [];
  rows.forEach((raw, i) => {
    const r = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));
    const line = i + 2;
    const missing = required.filter((f) => !r[f]);
    if (missing.length) return errors.push({ line, message: `Missing ${missing.join(', ')}` });
    const cls = classMap[classKey(r.course, r.year, r.section)];
    if (!cls) return errors.push({ line, message: `Class ${r.course} Year ${r.year} - ${r.section} does not exist` });
    const email = r.email.toLowerCase();
    const rollNo = r.rollNo.toUpperCase();
    if (!EMAIL_RX.test(email)) return errors.push({ line, message: 'Invalid email' });
    if (emails.has(email)) return errors.push({ line, message: `Email ${email} already exists` });
    if (rolls.has(rollNo)) return errors.push({ line, message: `Roll no ${rollNo} already exists` });
    if (!PHONE_RX.test(r.phone) || !PHONE_RX.test(r.guardianPhone)) return errors.push({ line, message: 'Phone numbers must be 10 digits' });
    if (!['Male', 'Female', 'Other'].includes(r.gender)) return errors.push({ line, message: 'Gender must be Male, Female or Other' });
    if (Number.isNaN(Date.parse(r.dob)) || Number.isNaN(Date.parse(r.admissionDate))) {
      return errors.push({ line, message: 'Dates must be YYYY-MM-DD' });
    }
    emails.add(email);
    rolls.add(rollNo);
    valid.push({ ...pick(r, FIELDS), email, rollNo, classRoom: cls._id, course: cls.course, year: cls.year, section: cls.section });
  });

  if (valid.length) {
    const password = await bcrypt.hash('Password@123', 10);
    const users = valid.map((v) => ({
      _id: new mongoose.Types.ObjectId(), name: v.name, email: v.email, password, role: 'student', mustChangePassword: true,
    }));
    await User.insertMany(users);
    await Student.insertMany(valid.map((v, i) => ({ ...v, user: users[i]._id })));
  }
  res.status(valid.length ? 201 : 400).json({ created: valid.length, errors });
});

router.put('/:id', async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw new HttpError(404, 'Student not found');
  let data = pick(req.body, FIELDS);
  if (data.classRoom) data = await withClass(data);

  Object.assign(student, data);
  await student.save();
  await User.updateOne({ _id: student.user }, { name: student.name, email: student.email });
  res.json(student);
});

// Creates a parent login for the student's guardian, or links an existing one with the same phone.
router.post('/:id/parent', async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw new HttpError(404, 'Student not found');
  let parent = await User.findOne({ phone: student.guardianPhone });
  if (parent && parent.role !== 'parent') throw new HttpError(409, 'This phone number belongs to another account');
  const created = !parent;
  if (!parent) {
    parent = await User.create({
      name: student.guardianName,
      phone: student.guardianPhone,
      email: req.body.email || undefined,
      password: await bcrypt.hash(DEFAULT_PASSWORD, 10),
      role: 'parent',
      mustChangePassword: true,
    });
  }
  student.parent = parent._id;
  await student.save();
  res.status(created ? 201 : 200).json({
    created,
    login: parent.phone,
    message: created
      ? `Parent login created. ${parent.name} can log in with ${parent.phone} / ${DEFAULT_PASSWORD}.`
      : `${student.name} linked to the existing parent login ${parent.phone}.`,
  });
});

router.delete('/:id', async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw new HttpError(404, 'Student not found');
  await Promise.all([
    User.deleteOne({ _id: student.user }),
    Mark.deleteMany({ student: student._id }),
    Attendance.updateMany({ 'records.student': student._id }, { $pull: { records: { student: student._id } } }),
    student.deleteOne(),
  ]);
  if (student.parent && !(await Student.exists({ parent: student.parent }))) await User.deleteOne({ _id: student.parent, role: 'parent' });
  res.json({ message: 'Student deleted' });
});

export default router;
