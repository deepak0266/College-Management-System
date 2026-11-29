import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, Users, UserSquare2, School, Megaphone, BarChart3, KeyRound, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Logo, PasswordBanner, initials, useLogout, useRoleTheme } from './shared';

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/students', label: 'Students', icon: Users },
  { to: '/admin/teachers', label: 'Teachers', icon: UserSquare2 },
  { to: '/admin/classes', label: 'Classes & subjects', icon: School },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin/notices', label: 'Notices', icon: Megaphone },
];

export default function AdminLayout() {
  useRoleTheme('admin');
  const { user } = useAuth();
  const logout = useLogout();
  const [open, setOpen] = useState(false);

  const sidebar = (
    <div className="flex h-full flex-col border-r border-stone-200 bg-stone-50">
      <div className="flex h-16 items-center border-b border-stone-200 px-5">
        <Logo subtitle="Administration" />
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto p-3" aria-label="Admin">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex min-h-10 items-center gap-3 rounded-md px-3 text-sm transition-colors duration-150 ${
                isActive ? 'bg-white font-semibold text-brand-700 ring-1 ring-stone-200' : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
              }`
            }
          >
            <Icon className="size-[18px]" aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-stone-200 p-3">
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="flex size-8 items-center justify-center rounded-full bg-stone-200 text-xs font-semibold text-stone-700">{initials(user.name)}</div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-stone-900">{user.name}</p>
            <p className="truncate text-xs text-stone-500">{user.email}</p>
          </div>
        </div>
        <NavLink to="/admin/account" onClick={() => setOpen(false)} className="flex min-h-9 items-center gap-3 rounded-md px-3 text-sm text-stone-600 hover:bg-stone-100 hover:text-stone-900">
          <KeyRound className="size-4" aria-hidden /> Change password
        </NavLink>
        <button onClick={logout} className="flex min-h-9 w-full items-center gap-3 rounded-md px-3 text-sm text-stone-600 hover:bg-red-50 hover:text-red-700">
          <LogOut className="size-4" aria-hidden /> Log out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-white lg:pl-60">
      <aside className="fixed inset-y-0 left-0 hidden w-60 lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-stone-900/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64">{sidebar}</aside>
          <button onClick={() => setOpen(false)} aria-label="Close menu" className="absolute top-3 left-[17rem] rounded-md bg-white p-2"><X className="size-5" /></button>
        </div>
      )}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-stone-200 bg-white px-4 lg:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-md p-2 hover:bg-stone-100"><Menu className="size-5" /></button>
        <Logo subtitle="Administration" />
      </header>
      <PasswordBanner />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <Outlet />
      </main>
    </div>
  );
}
