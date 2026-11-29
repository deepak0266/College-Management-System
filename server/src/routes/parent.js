import { Router } from 'express';
import Student from '../models/Student.js';
import Attendance from '../models/Attendance.js';
import { protect, allow } from '../middleware/auth.js';
import { HttpError } from '../utils/http.js';
import { buildProfile } from './profile.js';
import { attendanceLog } from './attendance.js';

// Read-only views for a parent. Every route checks the child belongs to this parent.
const router = Router();
router.use(protect, allow('parent'));

async function myChild(req) {
  const student = await Student.findOne({ _id: req.params.id, parent: req.user._id }).populate('classRoom');
  if (!student) throw new HttpError(404, 'Child not found');
  return student;
}

router.get('/children', async (req, res) => {
  res.json(await Student.find({ parent: req.user._id }).populate('classRoom').sort({ name: 1 }));
});

router.get('/children/:id', async (req, res) => {
  res.json(await buildProfile(await myChild(req)));
});

router.get('/children/:id/attendance-log', async (req, res) => {
  res.json(await attendanceLog(await myChild(req), req.query.month));
});

router.get('/children/:id/absences', async (req, res) => {
  const student = await myChild(req);
  const rows = await Attendance.aggregate([
    { $match: { records: { $elemMatch: { student: student._id, status: 'absent' } } } },
    { $sort: { date: -1, period: -1 } },
    { $limit: 8 },
    { $lookup: { from: 'subjects', localField: 'subject', foreignField: '_id', as: 'subject' } },
    { $project: { date: 1, period: 1, subject: { $arrayElemAt: ['$subject.name', 0] } } },
  ]);
  res.json(rows);
});

export default router;
