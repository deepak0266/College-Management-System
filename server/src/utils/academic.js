import Attendance from '../models/Attendance.js';
import Subject from '../models/Subject.js';
import Mark, { GRADE_POINTS } from '../models/Mark.js';

export const pct = (p, t) => (t ? Math.round((p / t) * 1000) / 10 : 0);

export function currentSubjects(classRoom) {
  return Subject.find({ classRoom: classRoom._id, semester: classRoom.semester }).sort({ code: 1 }).lean();
}

const presentSum = { $sum: { $cond: [{ $eq: ['$records.status', 'present'] }, 1, 0] } };

// Subject-wise and overall attendance of one student in the given subjects.
export async function studentAttendance(studentId, subjects) {
  const rows = await Attendance.aggregate([
    { $match: { subject: { $in: subjects.map((s) => s._id) }, 'records.student': studentId } },
    { $unwind: '$records' },
    { $match: { 'records.student': studentId } },
    { $group: { _id: '$subject', present: presentSum, total: { $sum: 1 } } },
  ]);
  const byId = Object.fromEntries(rows.map((r) => [String(r._id), r]));
  const list = subjects.map((s) => {
    const r = byId[String(s._id)] || { present: 0, total: 0 };
    return { subjectId: s._id, subject: s.name, code: s.code, present: r.present, total: r.total, percentage: pct(r.present, r.total) };
  });
  const present = list.reduce((a, r) => a + r.present, 0);
  const total = list.reduce((a, r) => a + r.total, 0);
  return { overall: pct(present, total), present, total, subjects: list };
}

// Per-student attendance in a set of subjects: [{ _id: studentId, present, total, percentage }]
export function attendanceByStudent(subjectIds) {
  return Attendance.aggregate([
    { $match: subjectIds ? { subject: { $in: subjectIds } } : {} },
    { $unwind: '$records' },
    { $group: { _id: '$records.student', present: presentSum, total: { $sum: 1 } } },
    { $addFields: { percentage: { $round: [{ $multiply: [{ $divide: ['$present', '$total'] }, 100] }, 1] } } },
  ]);
}

// Daily attendance % for the given subjects, newest `limit` dates, oldest first.
export async function attendanceTrend(match, limit = 14) {
  const rows = await Attendance.aggregate([
    { $match: match },
    { $unwind: '$records' },
    { $group: { _id: '$date', present: presentSum, total: { $sum: 1 } } },
    { $sort: { _id: -1 } },
    { $limit: limit },
  ]);
  return rows.reverse().map((d) => ({ date: d._id, percentage: pct(d.present, d.total) }));
}

// Semester-wise results with SGPA, plus CGPA, for one student.
export async function studentResults(studentId) {
  const marks = await Mark.find({ student: studentId }).populate('subject', 'name code semester credits').lean();
  const bySem = {};
  for (const m of marks) {
    if (!m.subject) continue;
    (bySem[m.subject.semester] ||= []).push(m);
  }
  let totalPoints = 0;
  let totalCredits = 0;
  const semesters = Object.keys(bySem)
    .map(Number)
    .sort((a, b) => a - b)
    .map((semester) => {
      const list = bySem[semester].sort((a, b) => a.subject.code.localeCompare(b.subject.code));
      const credits = list.reduce((s, m) => s + m.subject.credits, 0);
      const points = list.reduce((s, m) => s + m.subject.credits * GRADE_POINTS[m.grade], 0);
      totalPoints += points;
      totalCredits += credits;
      const total = list.reduce((s, m) => s + m.total, 0);
      return {
        semester,
        marks: list,
        credits,
        sgpa: credits ? Math.round((points / credits) * 100) / 100 : 0,
        total,
        outOf: list.length * 100,
        percentage: list.length ? Math.round((total / list.length) * 100) / 100 : 0,
        backlogs: list.filter((m) => m.grade === 'F').length,
      };
    });
  return { semesters, cgpa: totalCredits ? Math.round((totalPoints / totalCredits) * 100) / 100 : 0 };
}

// Which notices a user may see.
// classRooms: the student's class, or every class a parent's children are in.
export function noticeFilter(user, classRooms = []) {
  if (user.role === 'admin') return {};
  if (user.role === 'teacher') return { audience: { $in: ['all', 'teachers'] } };
  return { $or: [{ audience: { $in: ['all', 'students'] } }, { audience: 'class', classRoom: { $in: classRooms } }] };
}
