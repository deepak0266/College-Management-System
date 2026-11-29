import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Student from '../models/Student.js';
import Teacher from '../models/Teacher.js';
import { protect, allow } from '../middleware/auth.js';
import { HttpError, requireFields } from '../utils/http.js';

const router = Router();

const DEFAULT_PASSWORD = 'Password@123';
export const STRONG_PASSWORD = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

// Simple in-memory limiter: 10 failed logins per IP+email in 15 minutes.
const WINDOW = 15 * 60 * 1000;
const failures = new Map();
function checkLimit(key) {
  const entry = failures.get(key);
  if (entry && entry.count >= 10 && Date.now() - entry.first < WINDOW) {
    throw new HttpError(429, 'Too many failed attempts. Try again in 15 minutes.');
  }
}
function recordFailure(key) {
  const entry = failures.get(key);
  if (!entry || Date.now() - entry.first > WINDOW) failures.set(key, { count: 1, first: Date.now() });
  else entry.count += 1;
}

async function profileFor(user) {
  if (user.role === 'student') return Student.findOne({ user: user._id }).populate('classRoom');
  if (user.role === 'teacher') return Teacher.findOne({ user: user._id });
  if (user.role === 'parent') return { children: await Student.find({ parent: user._id }).select('name rollNo course year section').sort({ name: 1 }) };
  return null;
}

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role, mustChangePassword: u.mustChangePassword });

router.post('/login', async (req, res) => {
  requireFields(req.body, ['email', 'password']);
  // Parents can log in with their 10-digit phone number instead of an email.
  const login = String(req.body.email).toLowerCase().trim();
  const key = `${req.ip}:${login}`;
  checkLimit(key);

  const query = /^\d{10}$/.test(login) ? { phone: login } : { email: login };
  const user = await User.findOne(query).select('+password');
  if (!user || !(await bcrypt.compare(String(req.body.password), user.password))) {
    recordFailure(key);
    throw new HttpError(401, 'Invalid login or password');
  }
  failures.delete(key);
  const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
  res.json({ token, user: publicUser(user), profile: await profileFor(user) });
});

router.get('/me', protect, async (req, res) => {
  res.json({ user: publicUser(req.user), profile: await profileFor(req.user) });
});

router.put('/password', protect, async (req, res) => {
  requireFields(req.body, ['currentPassword', 'newPassword']);
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!(await bcrypt.compare(String(currentPassword), user.password))) throw new HttpError(400, 'Current password is wrong');
  if (!STRONG_PASSWORD.test(newPassword)) throw new HttpError(400, 'New password needs at least 8 characters with letters and numbers');
  if (newPassword === currentPassword) throw new HttpError(400, 'New password must be different from the current one');

  user.password = await bcrypt.hash(newPassword, 10);
  user.mustChangePassword = false;
  await user.save();
  res.json({ message: 'Password changed successfully' });
});

router.post('/reset-password/:userId', protect, allow('admin'), async (req, res) => {
  const user = await User.findById(req.params.userId);
  if (!user) throw new HttpError(404, 'User not found');
  if (user.role === 'admin') throw new HttpError(400, 'Admin password cannot be reset here');
  const password = req.body.password || DEFAULT_PASSWORD;
  if (req.body.password && !STRONG_PASSWORD.test(password)) {
    throw new HttpError(400, 'Password needs at least 8 characters with letters and numbers');
  }
  user.password = await bcrypt.hash(password, 10);
  user.mustChangePassword = true;
  await user.save();
  res.json({ message: `Password reset for ${user.name}. They must change it at next login.` });
});

export default router;
