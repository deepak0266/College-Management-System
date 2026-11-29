import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Home, CalendarCheck, Award, Megaphone, UserRound, KeyRound, LogOut, ChevronDown } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Logo, PasswordBanner, initials, useLogout, useRoleTheme } from './shared';

const NAV = [
  { to: '/student', label: 'Home', icon: Home, end: true },
  { to: '/student/attendance', label: 'Attendance', icon: CalendarCheck },
  { to: '/student/results', label: 'Results', icon: Award },
  { to: '/student/notices', label: 'Notices', icon: Megaphone },
  { to: '/student/profile', label: 'Profile', icon: UserRound },
];

function AccountMenu() {
  const { user, profile } = useAuth();
  const logout = useLogout();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" className="flex items-center gap-2 rounded-full p-1 pr-2 hover:bg-slate-100">
        <span className="flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-fuchsia-500 text-sm font-semibold text-white">{initials(user.name)}</span>
        <span className="hidden text-left sm:block">
          <span className="block text-sm leading-tight font-medium text-slate-900">{user.name.split(' ')[0]}</span>
          <span className="block font-mono text-xs leading-tight text-slate-500">{profile?.rollNo}</span>
        </span>
        <ChevronDown className="size-4 text-slate-400" aria-hidden />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-52 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
          <NavLink role="menuitem" to="/student/profile" onClick={() => setOpen(false)} className="flex min-h-10 items-center gap-2 px-4 text-sm text-slate-700 hover:bg-slate-50"><UserRound className="size-4" aria-hidden /> My profile</NavLink>
          <NavLink role="menuitem" to="/student/account" onClick={() => setOpen(false)} className="flex min-h-10 items-center gap-2 px-4 text-sm text-slate-700 hover:bg-slate-50"><KeyRound className="size-4" aria-hidden /> Change password</NavLink>
          <button role="menuitem" onClick={logout} className="flex min-h-10 w-full items-center gap-2 px-4 text-sm text-red-600 hover:bg-red-50"><LogOut className="size-4" aria-hidden /> Log out</button>
        </div>
      )}
    </div>
  );
}

export default function StudentLayout() {
  useRoleTheme('student');

  return (
    <div className="min-h-screen bg-slate-50 pb-20 md:pb-0">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo subtitle="Student portal" />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Student">
            {NAV.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `rounded-full px-4 py-2 text-sm font-medium transition-colors duration-150 ${isActive ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 hover:bg-brand-50 hover:text-brand-700'}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <AccountMenu />
        </div>
      </header>
      <PasswordBanner />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white md:hidden" aria-label="Student mobile">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${isActive ? 'text-brand-600' : 'text-slate-500'}`}
          >
            <Icon className="size-5" aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
