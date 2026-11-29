import { Router } from 'express';
import Mark, { MAX, computeMark } from '../models/Mark.js';
import Student from '../models/Student.js';
import { protect, allow } from '../middleware/auth.js';
import { HttpError } from '../utils/http.js';
import { accessSubject } from './attendance.js';

const router = Router();
router.use(protect);

router.get('/subject/:id', allow('teacher'), async (req, res) => {
  const subject = await accessSubject(req, req.params.id);
  const [students, marks] = await Promise.all([
    Student.find({ classRoom: subject.classRoom._id }).select('name rollNo').sort({ rollNo: 1 }).lean(),
    Mark.find({ subject: subject._id }).lean(),
  ]);
  const byStudent = Object.fromEntries(marks.map((m) => [String(m.student), m]));
  res.json({
    subject,
    max: MAX,
    rows: students.map((s) => ({ student: s, mark: byStudent[String(s._id)] || null })),
  });
});

router.put('/subject/:id', allow('teacher'), async (req, res) => {
  const subject = await accessSubject(req, req.params.id, { current: true });
  const entries = Array.isArray(req.body.marks) ? req.body.marks : [];
  if (!entries.length) throw new HttpError(400, 'No marks to save');

  const valid = new Set((await Student.find({ classRoom: subject.classRoom._id }).select('_id')).map((s) => String(s._id)));
  const ops = [];
  for (const e of entries) {
    if (!valid.has(String(e.student))) continue;
    const m = { internal: Number(e.internal), mid: Number(e.mid), final: Number(e.final) };
    for (const [key, max] of Object.entries(MAX)) {
      if (!Number.isFinite(m[key]) || m[key] < 0 || m[key] > max) {
        throw new HttpError(400, `${key} marks must be between 0 and ${max}`);
      }
    }
    ops.push({
      updateOne: {
        filter: { student: e.student, subject: subject._id },
        update: { $set: computeMark(m) },
        upsert: true,
      },
    });
  }
  if (ops.length) await Mark.bulkWrite(ops);
  res.json({ message: `Saved marks for ${ops.length} students` });
});

export default router;
