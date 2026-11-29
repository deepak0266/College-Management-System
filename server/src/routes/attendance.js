import { Router } from 'express';
import Attendance from '../models/Attendance.js';
import Student from '../models/Student.js';
import Subject from '../models/Subject.js';
import Teacher from '../models/Teacher.js';
import { protect, allow } from '../middleware/auth.js';
import { HttpError, requireFields, startOfDay } from '../utils/http.js';
import { currentSubjects, pct, studentAttendance } from '../utils/academic.js';

const router = Router();
router.use(protect);

// Admin can open any subject; a teacher only their own. `current` also requires the class's current semester.
export async function accessSubject(req, subjectId, { current = false } = {}) {
  const subject = await Subject.findById(subjectId).populate('classRoom');
  if (!subject) throw new HttpError(404, 'Subject not found');
  if (req.user.role !== 'admin') {
    const teacher = await Teacher.findOne({ user: req.user._id });
    if (!teacher || String(subject.teacher) !== String(teacher._id)) {
      throw new HttpError(403, 'This subject is not assigned to you');
    }
  }
  if (current && subject.semester !== subject.classRoom.semester) {
    throw new HttpError(400, 'This subject is not in the current semester of the class');
  }
  return subject;
}

function parseDate(value) {
  const date = startOfDay(value);
  if (Number.isNaN(date.getTime())) throw new HttpError(400, 'Invalid date');
  if (date > startOfDay(new Date())) throw new HttpError(400, 'Attendance cannot be marked for a future date');
  return date;
}

function parsePeriod(value) {
  const period = Number(value) || 1;
  if (period < 1 || period > 8) throw new HttpError(400, 'Lecture number must be between 1 and 8');
  return period;
}

function monthRange(month) {
  if (!/^\d{4}-\d{2}$/.test(month || '')) throw new HttpError(400, 'Month must be YYYY-MM');
  const [y, m] = month.split('-').map(Number);
  return { $gte: new Date(Date.UTC(y, m - 1, 1)), $lt: new Date(Date.UTC(y, m, 1)) };
}

router.get('/sheet', allow('teacher'), async (req, res) => {
  requireFields(req.query, ['subject', 'date']);
  const subject = await accessSubject(req, req.query.subject, { current: true });
  const date = parseDate(req.query.date);
  const period = parsePeriod(req.query.period);

  const [students, existing, periodsTaken] = await Promise.all([
    Student.find({ classRoom: subject.classRoom._id }).select('name rollNo').sort({ rollNo: 1 }).lean(),
    Attendance.findOne({ subject: subject._id, date, period }).lean(),
    Attendance.distinct('period', { subject: subject._id, date }),
  ]);
  const status = Object.fromEntries((existing?.records || []).map((r) => [String(r.student), r.status]));

  res.json({
    subject,
    saved: Boolean(existing),
    periodsTaken: periodsTaken.sort(),
    students: students.map((s) => ({ ...s, status: status[String(s._id)] || 'present' })),
  });
});

router.post('/', allow('teacher'), async (req, res) => {
  requireFields(req.body, ['subject', 'date']);
  const subject = await accessSubject(req, req.body.subject, { current: true });
  const date = parseDate(req.body.date);
  const period = parsePeriod(req.body.period);
  const records = Array.isArray(req.body.records) ? req.body.records : [];
  if (!records.length) throw new HttpError(400, 'No students to mark');

  const valid = new Set((await Student.find({ classRoom: subject.classRoom._id }).select('_id')).map((s) => String(s._id)));
  const clean = records
    .filter((r) => valid.has(String(r.student)))
    .map((r) => ({ student: r.student, status: r.status === 'absent' ? 'absent' : 'present' }));

  await Attendance.findOneAndUpdate(
    { subject: subject._id, date, period },
    { classRoom: subject.classRoom._id, records: clean },
    { upsert: true, runValidators: true }
  );
  const absent = clean.filter((r) => r.status === 'absent').length;
  res.json({ message: `Lecture ${period} saved: ${clean.length - absent} present, ${absent} absent` });
});

// Monthly register: every lecture of the month as a column, every student as a row.
router.get('/register', allow('teacher', 'admin'), async (req, res) => {
  requireFields(req.query, ['subject', 'month']);
  const subject = await accessSubject(req, req.query.subject);
  const [students, sheets] = await Promise.all([
    Student.find({ classRoom: subject.classRoom._id }).select('name rollNo').sort({ rollNo: 1 }).lean(),
    Attendance.find({ subject: subject._id, date: monthRange(req.query.month) }).sort({ date: 1, period: 1 }).lean(),
  ]);

  const lectures = sheets.map((s) => ({ key: `${s.date.toISOString().slice(0, 10)}#${s.period}`, date: s.date, period: s.period }));
  const rows = students.map((st) => {
    const statuses = {};
    let present = 0;
    let total = 0;
    sheets.forEach((sheet, i) => {
      const rec = sheet.records.find((r) => String(r.student) === String(st._id));
      if (!rec) return;
      statuses[lectures[i].key] = rec.status;
      total += 1;
      if (rec.status === 'present') present += 1;
    });
    return { ...st, statuses, present, total, percentage: pct(present, total) };
  });
  res.json({ subject, lectures, rows });
});

async function meStudent(req) {
  const student = await Student.findOne({ user: req.user._id }).populate('classRoom');
  if (!student) throw new HttpError(404, 'Student profile not found');
  return student;
}

router.get('/me', allow('student'), async (req, res) => {
  const student = await meStudent(req);
  res.json(await studentAttendance(student._id, await currentSubjects(student.classRoom)));
});

// Day-wise log for one month: which lecture, present or absent.
router.get('/me/log', allow('student'), async (req, res) => {
  res.json(await attendanceLog(await meStudent(req), req.query.month));
});

// Date-wise attendance of one student for a month (current-semester subjects).
export async function attendanceLog(student, month) {
  const subjects = await currentSubjects(student.classRoom);
  const byId = Object.fromEntries(subjects.map((s) => [String(s._id), s]));
  const rows = await Attendance.aggregate([
    { $match: { subject: { $in: subjects.map((s) => s._id) }, date: monthRange(month), 'records.student': student._id } },
    { $unwind: '$records' },
    { $match: { 'records.student': student._id } },
    { $project: { date: 1, period: 1, subject: 1, status: '$records.status' } },
    { $sort: { date: 1, period: 1 } },
  ]);
  return rows.map((r) => ({ date: r.date, period: r.period, status: r.status, code: byId[String(r.subject)]?.code, subject: byId[String(r.subject)]?.name }));
}

export default router;
