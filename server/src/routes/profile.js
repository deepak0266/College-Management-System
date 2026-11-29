import { Router } from 'express';
import Student from '../models/Student.js';
import Attendance from '../models/Attendance.js';
import { protect, allow } from '../middleware/auth.js';
import { HttpError } from '../utils/http.js';
import { currentSubjects, pct, studentAttendance, studentResults } from '../utils/academic.js';
import { teacherSubjects } from './subjects.js';

const router = Router();
router.use(protect);

export async function buildProfile(student) {
  const subjects = await currentSubjects(student.classRoom);
  const [attendance, results, monthly] = await Promise.all([
    studentAttendance(student._id, subjects),
    studentResults(student._id),
    Attendance.aggregate([
      { $match: { subject: { $in: subjects.map((s) => s._id) }, 'records.student': student._id } },
      { $unwind: '$records' },
      { $match: { 'records.student': student._id } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
          present: { $sum: { $cond: [{ $eq: ['$records.status', 'present'] }, 1, 0] } },
          total: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);
  return {
    student,
    attendance,
    attendanceByMonth: monthly.map((m) => ({ month: m._id, percentage: pct(m.present, m.total) })),
    ...results,
  };
}

router.get('/me', allow('student'), async (req, res) => {
  const student = await Student.findOne({ user: req.user._id }).populate('classRoom');
  if (!student) throw new HttpError(404, 'Student profile not found');
  res.json(await buildProfile(student));
});

router.get('/student/:id', allow('admin', 'teacher'), async (req, res) => {
  const student = await Student.findById(req.params.id).populate('classRoom');
  if (!student) throw new HttpError(404, 'Student not found');
  if (req.user.role === 'teacher') {
    const mine = await teacherSubjects(req.user._id, { all: true });
    if (!mine.some((s) => String(s.classRoom?._id) === String(student.classRoom._id))) {
      throw new HttpError(403, 'You do not teach this student');
    }
  }
  res.json(await buildProfile(student));
});

export default router;
