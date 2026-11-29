import { Router } from 'express';
import Notice from '../models/Notice.js';
import Student from '../models/Student.js';
import ClassRoom from '../models/ClassRoom.js';
import { protect, allow } from '../middleware/auth.js';
import { HttpError, requireFields, pick } from '../utils/http.js';
import { noticeFilter } from '../utils/academic.js';

const router = Router();
router.use(protect);

async function cleanNotice(body) {
  const data = pick(body, ['title', 'content', 'audience', 'classRoom']);
  if (data.audience === 'class') {
    if (!data.classRoom || !(await ClassRoom.exists({ _id: data.classRoom }))) throw new HttpError(400, 'Pick a class for this notice');
  } else {
    data.classRoom = undefined;
  }
  return data;
}

router.get('/', async (req, res) => {
  const limit = Math.min(100, Number(req.query.limit) || 50);
  const owner = req.user.role === 'student' ? { user: req.user._id } : req.user.role === 'parent' ? { parent: req.user._id } : null;
  const classRooms = owner ? await Student.distinct('classRoom', owner) : [];
  res.json(
    await Notice.find(noticeFilter(req.user, classRooms)).sort({ createdAt: -1 }).limit(limit).populate('classRoom', 'course year section semester')
  );
});

router.post('/', allow('admin'), async (req, res) => {
  requireFields(req.body, ['title', 'content']);
  res.status(201).json(await Notice.create({ ...(await cleanNotice(req.body)), createdBy: req.user._id }));
});

router.put('/:id', allow('admin'), async (req, res) => {
  const notice = await Notice.findById(req.params.id);
  if (!notice) throw new HttpError(404, 'Notice not found');
  Object.assign(notice, await cleanNotice({ ...notice.toObject(), ...req.body }));
  await notice.save();
  res.json(notice);
});

router.delete('/:id', allow('admin'), async (req, res) => {
  await Notice.deleteOne({ _id: req.params.id });
  res.json({ message: 'Notice deleted' });
});

export default router;
