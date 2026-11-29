import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function useRoleTheme(role) {
  useEffect(() => {
    document.documentElement.dataset.theme = role;
    return () => delete document.documentElement.dataset.theme;
  }, [role]);
}

export function useLogout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  return () => {
    logout();
    navigate('/login');
  };
}

export const initials = (name = '') =>
  name
    .replace(/^(Dr\.|Prof\.)\s*/, '')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

export function Logo({ dark, subtitle }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex size-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
        <GraduationCap className="size-6" aria-hidden />
      </div>
      <div>
        <p className={`font-semibold ${dark ? 'text-white' : 'text-slate-900'}`}>EduManage</p>
        {subtitle && <p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{subtitle}</p>}
      </div>
    </div>
  );
}

export function PasswordBanner() {
  const { user } = useAuth();
  if (!user?.mustChangePassword) return null;
  return (
    <div className="bg-amber-500 px-4 py-2 text-center text-sm font-medium text-white" role="alert">
      Your password was set by the admin. Please choose a new password to continue.
    </div>
  );
}
