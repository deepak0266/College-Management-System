import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, ShieldCheck, Check, X } from 'lucide-react';
import api, { errorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, Card, Field, PageHeader } from '../components/ui';

const RULES = [
  ['At least 8 characters', (p) => p.length >= 8],
  ['Contains a letter', (p) => /[A-Za-z]/.test(p)],
  ['Contains a number', (p) => /\d/.test(p)],
];

export default function Account() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.currentPassword) errs.currentPassword = 'Enter your current password';
    if (!RULES.every(([, test]) => test(form.newPassword))) errs.newPassword = 'Password does not meet the rules below';
    if (form.newPassword !== form.confirm) errs.confirm = 'Passwords do not match';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const { data } = await api.put('/auth/password', { currentPassword: form.currentPassword, newPassword: form.newPassword });
      toast.success(data.message);
      const forced = user.mustChangePassword;
      updateUser({ mustChangePassword: false });
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
      if (forced) navigate(`/${user.role}`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader title="Account & Security" subtitle={user.email} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Change password" className="lg:col-span-2">
          <form onSubmit={submit} noValidate className="max-w-md space-y-4">
            <Field label="Current password" error={errors.currentPassword}>
              <input type="password" className="input" autoComplete="current-password" value={form.currentPassword} onChange={set('currentPassword')} />
            </Field>
            <Field label="New password" error={errors.newPassword}>
              <input type="password" className="input" autoComplete="new-password" value={form.newPassword} onChange={set('newPassword')} />
            </Field>
            <ul className="space-y-1 text-sm">
              {RULES.map(([label, test]) => {
                const ok = test(form.newPassword);
                return (
                  <li key={label} className={`flex items-center gap-2 ${ok ? 'text-emerald-600' : 'text-slate-500'}`}>
                    {ok ? <Check className="size-4" aria-hidden /> : <X className="size-4" aria-hidden />} {label}
                  </li>
                );
              })}
            </ul>
            <Field label="Confirm new password" error={errors.confirm}>
              <input type="password" className="input" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} />
            </Field>
            <Button type="submit" loading={saving}><KeyRound className="size-4" /> Update password</Button>
          </form>
        </Card>
        <Card title="Tips">
          <div className="flex gap-3 text-sm text-slate-600">
            <ShieldCheck className="size-5 shrink-0 text-brand-600" aria-hidden />
            <p>Do not reuse the default password or share it with anyone. If you forget your password, ask the admin office to reset it.</p>
          </div>
        </Card>
      </div>
    </>
  );
}
