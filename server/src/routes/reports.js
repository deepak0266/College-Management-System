import { Router } from 'express';
import Student from '../models/Student.js';
import ClassRoom from '../models/ClassRoom.js';
import Subject from '../models/Subject.js';
import Mark from '../models/Mark.js';
import { protect, allow } from '../middleware/auth.js';
import { accessSubject } from './attendance.js';
import { teacherSubjects } from './subjects.js';
import { attendanceByStudent } from '../utils/academic.js';

const router = Router();
router.use(protect);

const GRADES = ['O', 'A+', 'A', 'B+', 'B', 'C', 'F'];
const round = (n) => Math.round(n * 10) / 10;
const avg = (arr) => (arr.length ? round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0);

// Performance of one subject: stats, grade spread, toppers, failures and low attendance.
router.get('/subject/:id', allow('teacher', 'admin'), async (req, res) => {
  const subject = await accessSubject(req, req.params.id);
  const [students, marks, attendance] = await Promise.all([
    Student.find({ classRoom: subject.classRoom._id }).select('name rollNo').lean(),
    Mark.find({ subject: subject._id }).lean(),
    attendanceByStudent([subject._id]),
  ]);
  const byId = Object.fromEntries(students.map((s) => [String(s._id), s]));
  const rows = marks
    .filter((m) => byId[String(m.student)])
    .map((m) => ({ ...byId[String(m.student)], internal: m.internal, mid: m.mid, final: m.final, total: m.total, grade: m.grade }))
    .sort((a, b) => b.total - a.total);
  const totals = rows.map((r) => r.total);
  const gradeCount = Object.fromEntries(GRADES.map((g) => [g, 0]));
  rows.forEach((r) => (gradeCount[r.grade] += 1));
  const buckets = Array.from({ length: 10 }, (_, i) => ({ range: `${i * 10}-${i * 10 + 9}`, count: 0 }));
  totals.forEach((t) => (buckets[Math.min(9, Math.floor(t / 10))].count += 1));
  buckets[9].range = '90-100';
  const sorted = [...totals].sort((a, b) => a - b);

  const attendanceRows = attendance
    .filter((a) => byId[String(a._id)])
    .map((a) => ({ ...byId[String(a._id)], present: a.present, total: a.total, percentage: a.percentage }));

  res.json({
    subject,
    students: students.length,
    entered: rows.length,
    stats: {
      average: avg(totals),
      highest: sorted.at(-1) ?? 0,
      lowest: sorted[0] ?? 0,
      median: sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0,
      passRate: rows.length ? round((rows.filter((r) => r.grade !== 'F').length / rows.length) * 100) : 0,
      avgAttendance: avg(attendanceRows.map((a) => a.percentage)),
    },
    components: { internal: avg(rows.map((r) => r.internal)), mid: avg(rows.map((r) => r.mid)), final: avg(rows.map((r) => r.final)) },
    gradeDistribution: GRADES.map((g) => ({ grade: g, count: gradeCount[g] })),
    histogram: buckets,
    toppers: rows.slice(0, 5),
    failures: rows.filter((r) => r.grade === 'F').reverse(),
    lowAttendance: attendanceRows.filter((a) => a.percentage < 75).sort((a, b) => a.percentage - b.percentage),
    rows,
    attendance: attendanceRows,
  });
});

// All students a teacher currently teaches, with attendance and average marks in that teacher's subjects.
router.get('/my-students', allow('teacher'), async (req, res) => {
  const subjects = await teacherSubjects(req.user._id);
  const ids = subjects.map((s) => s._id);
  const classIds = [...new Set(subjects.map((s) => String(s.classRoom._id)))];
  const [students, attendance, marks] = await Promise.all([
    Student.find({ classRoom: { $in: classIds } }).select('name rollNo email phone classRoom course year section').sort({ rollNo: 1 }).lean(),
    attendanceByStudent(ids),
    Mark.aggregate([{ $match: { subject: { $in: ids } } }, { $group: { _id: '$student', avg: { $avg: '$total' }, fails: { $sum: { $cond: [{ $eq: ['$grade', 'F'] }, 1, 0] } } } }]),
  ]);
  const att = Object.fromEntries(attendance.map((a) => [String(a._id), a.percentage]));
  const mk = Object.fromEntries(marks.map((m) => [String(m._id), m]));
  const classes = subjects.reduce((acc, s) => ({ ...acc, [String(s.classRoom._id)]: s.classRoom }), {});
  res.json({
    classes: Object.values(classes),
    students: students.map((s) => ({
      ...s,
      attendance: att[String(s._id)] ?? null,
      avgMarks: mk[String(s._id)] ? round(mk[String(s._id)].avg) : null,
      fails: mk[String(s._id)]?.fails || 0,
    })),
  });
});

// Admin comparison: class-wise, course-wise and toppers for the current semester.
router.get('/overview', allow('admin'), async (_req, res) => {
  const classes = await ClassRoom.find().sort({ course: 1, year: 1, section: 1 });
  const subjects = await Subject.find({ $or: classes.map((c) => ({ classRoom: c._id, semester: c.semester })) }).select('_id').lean();
  const ids = subjects.map((s) => s._id);
  const [students, attendance, marks] = await Promise.all([
    Student.find().select('name rollNo classRoom course year section').lean(),
    attendanceByStudent(ids),
    Mark.aggregate([
      { $match: { subject: { $in: ids } } },
      { $group: { _id: '$student', avg: { $avg: '$total' }, fails: { $sum: { $cond: [{ $eq: ['$grade', 'F'] }, 1, 0] } } } },
    ]),
  ]);
  const att = Object.fromEntries(attendance.map((a) => [String(a._id), a.percentage]));
  const mk = Object.fromEntries(marks.map((m) => [String(m._id), m]));
  const enriched = students.map((s) => ({
    ...s,
    attendance: att[String(s._id)] ?? 0,
    avgMarks: mk[String(s._id)] ? round(mk[String(s._id)].avg) : 0,
    passed: mk[String(s._id)] ? mk[String(s._id)].fails === 0 : false,
  }));

  const summarise = (list) => ({
    students: list.length,
    avgAttendance: avg(list.map((s) => s.attendance)),
    avgMarks: avg(list.map((s) => s.avgMarks)),
    passRate: list.length ? round((list.filter((s) => s.passed).length / list.length) * 100) : 0,
    below75: list.filter((s) => s.attendance < 75).length,
  });

  const classComparison = classes.map((c) => {
    const list = enriched.filter((s) => String(s.classRoom) === c.id);
    return {
      _id: c._id, name: `${c.course} Y${c.year}-${c.section}`, semester: c.semester, ...summarise(list),
      toppers: [...list].sort((a, b) => b.avgMarks - a.avgMarks).slice(0, 3),
    };
  });
  const courses = [...new Set(classes.map((c) => c.course))];
  const courseComparison = courses.map((course) => ({ course, ...summarise(enriched.filter((s) => s.course === course)) }));

  res.json({
    classComparison,
    courseComparison,
    toppers: [...enriched].sort((a, b) => b.avgMarks - a.avgMarks).slice(0, 10),
  });
});

export default router;
