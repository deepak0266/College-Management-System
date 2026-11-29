import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Home, ClipboardCheck, CalendarDays, FileSpreadsheet, TrendingUp, Users, Megaphone, KeyRound, LogOut, Menu, X, Plus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Logo, PasswordBanner, initials, useLogout, useRoleTheme } from './shared';

const NAV = [
  { to: '/teacher', label: 'Home', icon: Home, end: true },
  { to: '/teacher/attendance', label: 'Mark Attendance', icon: ClipboardCheck },
  { to: '/teacher/register', label: 'Attendance Register', icon: CalendarDays },
  { to: '/teacher/marks', label: 'Enter Marks', icon: FileSpreadsheet },
  { to: '/teacher/performance', label: 'Class Performance', icon: TrendingUp },
  { to: '/teacher/students', label: 'My Students', icon: Users },
  { to: '/teacher/notices', label: 'Notices', icon: Megaphone },
];

const today = () => new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

export default function TeacherLayout() {
  useRoleTheme('teacher');
  const { user, profile } = useAuth();
  const logout = useLogout();
  const [open, setOpen] = useState(false);

  const sidebar = (
    <div className="flex h-full flex-col border-r border-slate-200 bg-white">
      <div className="px-5 py-5">
        <Logo subtitle="Faculty workspace" />
      </div>
      <div className="mx-4 mb-4 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-700 p-4 text-white">
        <p className="text-xs text-brand-100">{today()}</p>
        <p className="mt-1 font-semibold">{profile?.department || 'Faculty'}</p>
        <Link to="/teacher/attendance" onClick={() => setOpen(false)} className="mt-3 flex min-h-9 items-center justify-center gap-1.5 rounded-lg bg-white/15 text-sm font-medium hover:bg-white/25">
          <Plus className="size-4" aria-hidden /> Take attendance
        </Link>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label="Teacher">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `relative flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors duration-150 ${
                isActive ? 'bg-brand-50 text-brand-700 before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-r before:bg-brand-600' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`
            }
          >
            <Icon className="size-5" aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-slate-100 p-3">
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="flex size-9 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">{initials(user.name)}</div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-900">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
        </div>
        <div className="flex gap-1">
          <NavLink to="/teacher/account" onClick={() => setOpen(false)} className="flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100">
            <KeyRound className="size-4" aria-hidden /> Password
          </NavLink>
          <button onClick={logout} className="flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-red-50 hover:text-red-600">
            <LogOut className="size-4" aria-hidden /> Log out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-brand-50/60 to-slate-50 lg:pl-72">
      <aside className="fixed inset-y-0 left-0 hidden w-72 lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72">{sidebar}</aside>
          <button onClick={() => setOpen(false)} aria-label="Close menu" className="absolute top-4 left-[19rem] rounded-lg bg-white p-2"><X className="size-5" /></button>
        </div>
      )}
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-lg p-2 hover:bg-slate-100"><Menu className="size-5" /></button>
        <span className="font-semibold text-slate-900">Faculty</span>
      </header>
      <PasswordBanner />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <Outlet />
      </main>
    </div>
  );
}
