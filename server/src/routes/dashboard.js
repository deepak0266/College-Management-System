import { Router } from 'express';
import Student from '../models/Student.js';
import Teacher from '../models/Teacher.js';
import ClassRoom from '../models/ClassRoom.js';
import Subject from '../models/Subject.js';
import Attendance from '../models/Attendance.js';
import Mark from '../models/Mark.js';
import Notice from '../models/Notice.js';
import { protect, allow } from '../middleware/auth.js';
import { HttpError, startOfDay } from '../utils/http.js';
import {
  attendanceByStudent, attendanceTrend, currentSubjects, noticeFilter, pct, studentAttendance, studentResults,
} from '../utils/academic.js';
import { teacherSubjects } from './subjects.js';

const router = Router();
router.use(protect);

const GRADES = ['O', 'A+', 'A', 'B+', 'B', 'C', 'F'];
const round = (n) => Math.round(n * 10) / 10;

async function gradeDistribution(subjectIds) {
  const rows = await Mark.aggregate([{ $match: { subject: { $in: subjectIds } } }, { $group: { _id: '$grade', count: { $sum: 1 } } }]);
  const byGrade = Object.fromEntries(rows.map((g) => [g._id, g.count]));
  return GRADES.map((g) => ({ grade: g, count: byGrade[g] || 0 }));
}

router.get('/admin', allow('admin'), async (req, res) => {
  const classes = await ClassRoom.find().sort({ course: 1, year: 1, section: 1 });
  const current = await Subject.find({ $or: classes.map((c) => ({ classRoom: c._id, semester: c.semester })) }).select('_id').lean();
  const ids = current.map((s) => s._id);

  const [students, teachers, trend, grades, perStudent, courses, genders, notices] = await Promise.all([
    Student.find().select('name rollNo course year section classRoom').lean(),
    Teacher.countDocuments(),
    attendanceTrend({ subject: { $in: ids } }, 30),
    gradeDistribution(ids),
    attendanceByStudent(ids),
    Student.aggregate([{ $group: { _id: '$course', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    Student.aggregate([{ $group: { _id: '$gender', count: { $sum: 1 } } }]),
    Notice.find(noticeFilter(req.user)).sort({ createdAt: -1 }).limit(4).lean(),
  ]);

  const byId = Object.fromEntries(students.map((s) => [String(s._id), s]));
  const known = perStudent.filter((s) => byId[String(s._id)]);
  const low = known.filter((s) => s.percentage < 75).sort((a, b) => a.percentage - b.percentage);
  const avg = known.length ? known.reduce((s, r) => s + r.percentage, 0) / known.length : 0;

  const classAttendance = classes.map((c) => {
    const list = known.filter((s) => String(byId[String(s._id)].classRoom) === c.id);
    return { name: `${c.course} Y${c.year}-${c.section}`, percentage: list.length ? round(list.reduce((a, s) => a + s.percentage, 0) / list.length) : 0 };
  });

  res.json({
    totals: { students: students.length, teachers, classes: classes.length, subjects: ids.length, avgAttendance: round(avg) },
    attendanceTrend: trend,
    gradeDistribution: grades,
    classAttendance,
    courseDistribution: courses.map((c) => ({ course: c._id, count: c.count })),
    genderSplit: genders.map((g) => ({ gender: g._id, count: g.count })),
    lowAttendanceCount: low.length,
    lowAttendance: low.slice(0, 8).map((s) => ({ ...byId[String(s._id)], percentage: s.percentage })),
    notices,
  });
});

router.get('/teacher', allow('teacher'), async (req, res) => {
  const teacher = await Teacher.findOne({ user: req.user._id });
  if (!teacher) throw new HttpError(404, 'Teacher profile not found');
  const subjects = await teacherSubjects(req.user._id);
  const ids = subjects.map((s) => s._id);
  const classIds = [...new Set(subjects.map((s) => String(s.classRoom._id)))];
  const today = startOfDay(new Date());

  const [students, doneToday, perSubjectAtt, perSubjectMarks, trend, grades, perStudentAtt, perStudentMarks, notices] = await Promise.all([
    Student.find({ classRoom: { $in: classIds } }).select('name rollNo classRoom course year section').lean(),
    Attendance.find({ subject: { $in: ids }, date: today }).select('subject').lean(),
    Attendance.aggregate([
      { $match: { subject: { $in: ids } } },
      { $unwind: '$records' },
      { $group: { _id: '$subject', present: { $sum: { $cond: [{ $eq: ['$records.status', 'present'] }, 1, 0] } }, total: { $sum: 1 } } },
    ]),
    Mark.aggregate([
      { $match: { subject: { $in: ids } } },
      { $group: { _id: '$subject', avg: { $avg: '$total' }, n: { $sum: 1 }, pass: { $sum: { $cond: [{ $ne: ['$grade', 'F'] }, 1, 0] } } } },
    ]),
    attendanceTrend({ subject: { $in: ids } }, 14),
    gradeDistribution(ids),
    attendanceByStudent(ids),
    Mark.aggregate([{ $match: { subject: { $in: ids } } }, { $group: { _id: '$student', avg: { $avg: '$total' }, fails: { $sum: { $cond: [{ $eq: ['$grade', 'F'] }, 1, 0] } } } }]),
    Notice.find(noticeFilter(req.user)).sort({ createdAt: -1 }).limit(4).lean(),
  ]);

  const countByClass = {};
  students.forEach((s) => (countByClass[String(s.classRoom)] = (countByClass[String(s.classRoom)] || 0) + 1));
  const done = new Set(doneToday.map((a) => String(a.subject)));
  const att = Object.fromEntries(perSubjectAtt.map((p) => [String(p._id), pct(p.present, p.total)]));
  const mk = Object.fromEntries(perSubjectMarks.map((m) => [String(m._id), m]));
  const isSunday = today.getUTCDay() === 0;

  const list = subjects.map((s) => {
    const m = mk[String(s._id)];
    return {
      _id: s._id,
      name: s.name,
      code: s.code,
      semester: s.semester,
      className: `${s.classRoom.course} Year ${s.classRoom.year} - ${s.classRoom.section}`,
      students: countByClass[String(s.classRoom._id)] || 0,
      avgAttendance: att[String(s._id)] ?? null,
      avgMarks: m ? round(m.avg) : null,
      passRate: m ? round((m.pass / m.n) * 100) : null,
      markedToday: done.has(String(s._id)),
    };
  });

  const byId = Object.fromEntries(students.map((s) => [String(s._id), s]));
  const marksById = Object.fromEntries(perStudentMarks.map((m) => [String(m._id), m]));
  const atRisk = perStudentAtt
    .filter((a) => byId[String(a._id)] && (a.percentage < 75 || marksById[String(a._id)]?.fails))
    .map((a) => ({
      ...byId[String(a._id)],
      attendance: a.percentage,
      avgMarks: marksById[String(a._id)] ? round(marksById[String(a._id)].avg) : null,
      fails: marksById[String(a._id)]?.fails || 0,
    }))
    .sort((a, b) => a.attendance - b.attendance);

  res.json({
    teacher,
    subjects: list,
    pendingToday: isSunday ? [] : list.filter((s) => !s.markedToday),
    isSunday,
    totalStudents: students.length,
    attendanceTrend: trend,
    gradeDistribution: grades,
    atRiskCount: atRisk.length,
    atRisk: atRisk.slice(0, 8),
    notices,
  });
});

router.get('/student', allow('student'), async (req, res) => {
  const student = await Student.findOne({ user: req.user._id }).populate('classRoom');
  if (!student) throw new HttpError(404, 'Student profile not found');
  const subjects = await currentSubjects(student.classRoom);
  const [attendance, results, currentMarks, absences, notices] = await Promise.all([
    studentAttendance(student._id, subjects),
    studentResults(student._id),
    Mark.find({ student: student._id, subject: { $in: subjects.map((s) => s._id) } }).populate('subject', 'name code credits').lean(),
    Attendance.aggregate([
      { $match: { subject: { $in: subjects.map((s) => s._id) }, records: { $elemMatch: { student: student._id, status: 'absent' } } } },
      { $sort: { date: -1, period: -1 } },
      { $limit: 5 },
      { $lookup: { from: 'subjects', localField: 'subject', foreignField: '_id', as: 'subject' } },
      { $project: { date: 1, period: 1, subject: { $arrayElemAt: ['$subject.name', 0] } } },
    ]),
    Notice.find(noticeFilter(req.user, [student.classRoom._id || student.classRoom])).sort({ createdAt: -1 }).limit(4).lean(),
  ]);

  const attBy = Object.fromEntries(attendance.subjects.map((s) => [s.code, s.percentage]));
  res.json({
    student,
    attendance,
    cgpa: results.cgpa,
    sgpaTrend: results.semesters.map((s) => ({ semester: `Sem ${s.semester}`, sgpa: s.sgpa })),
    currentMarks: currentMarks.sort((a, b) => a.subject.code.localeCompare(b.subject.code)),
    subjectSnapshot: subjects.map((s) => ({
      code: s.code,
      name: s.name,
      marks: currentMarks.find((m) => String(m.subject._id) === String(s._id))?.total ?? 0,
      attendance: attBy[s.code] ?? 0,
    })),
    recentAbsences: absences,
    notices,
  });
});

export default router;
