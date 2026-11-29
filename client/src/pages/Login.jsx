import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { GraduationCap, Mail, Lock, Eye, EyeOff, ShieldCheck, BookOpen, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../lib/api';
import { Button, Field } from '../components/ui';

const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RX = /^\d{10}$/;

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const [show, setShow] = useState(false);

  if (user) return <Navigate to={`/${user.role}`} replace />;

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!EMAIL_RX.test(form.email.trim()) && !PHONE_RX.test(form.email.trim())) errs.email = 'Enter your email, or a 10-digit phone number for parents';
    if (!form.password) errs.password = 'Password is required';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    setServerError('');
    try {
      const u = await login(form.email.trim(), form.password);
      navigate(`/${u.role}`);
    } catch (err) {
      setServerError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-slate-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -top-24 -right-24 size-96 rounded-full bg-brand-600/30 blur-3xl" />
        <div className="absolute -bottom-32 -left-16 size-96 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-brand-500">
            <GraduationCap className="size-6" aria-hidden />
          </div>
          <span className="text-lg font-semibold">EduManage</span>
        </div>
        <div className="relative max-w-md">
          <h1 className="text-4xl leading-tight font-bold">Student records, attendance and results in one place.</h1>
          <p className="mt-4 text-slate-300">A simple portal for admins, teachers, students and parents of IIMT Greater Noida.</p>
          <ul className="mt-10 space-y-4 text-sm text-slate-200">
            {[
              [ShieldCheck, 'Role-based access for admin, teacher, student and parent'],
              [BookOpen, 'Subject-wise attendance with 75% shortage alerts'],
              [Users, 'Marks, grades and downloadable report cards'],
            ].map(([Icon, text]) => (
              <li key={text} className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-lg bg-white/10">
                  <Icon className="size-5" aria-hidden />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-slate-500">IIMT Greater Noida · Student Management System</p>
      </div>

      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} noValidate className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex size-10 items-center justify-center rounded-xl bg-brand-600 text-white">
              <GraduationCap className="size-6" aria-hidden />
            </div>
            <span className="text-lg font-semibold">EduManage</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Welcome back</h2>
          <p className="mt-1 mb-8 text-sm text-slate-500">Sign in with the account given by your college admin.</p>

          {serverError && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700" role="alert">
              {serverError}
            </div>
          )}

          <Field label="Email or phone" error={errors.email} className="mb-4">
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
              <input
                type="text"
                autoComplete="username"
                className="input pl-9"
                placeholder="you@college.edu"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
          </Field>
          <Field label="Password" error={errors.password} className="mb-6">
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
              <input
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                className="input pr-10 pl-9"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                aria-label={show ? 'Hide password' : 'Show password'}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
              >
                {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </Field>
          <Button type="submit" loading={loading} className="w-full">
            Sign in
          </Button>
          <p className="mt-6 text-center text-xs text-slate-500">No public sign up. Contact the admin office for an account.</p>
        </form>
      </div>
    </div>
  );
}
