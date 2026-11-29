import { useState } from 'react';
import { Plus, Pencil, Trash2, Search, UserSquare2, KeyRound } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import useFetch from '../../lib/useFetch';
import { fmtDate, toInputDate } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { Badge, Button, ConfirmDialog, EmptyState, ErrorBox, Field, IconButton, Modal, PageHeader, Spinner, Th, Td } from '../../components/ui';

const EMPTY = { name: '', email: '', phone: '', department: '', qualification: '', joiningDate: '', password: '' };
const DEPARTMENTS = ['Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Mathematics', 'Physics', 'Humanities'];

function TeacherForm({ initial, onSaved, onClose }) {
  const toast = useToast();
  const isNew = !initial._id;
  const [form, setForm] = useState({ ...EMPTY, ...initial, joiningDate: toInputDate(initial.joiningDate), password: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    for (const k of ['name', 'email', 'phone', 'department', 'qualification', 'joiningDate']) if (!String(form[k]).trim()) errs[k] = 'Required';
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Invalid email';
    if (form.phone && !/^[6-9]\d{9}$/.test(form.phone)) errs.phone = 'Enter a 10-digit mobile number';
    if (isNew && form.password && form.password.length < 6) errs.password = 'At least 6 characters';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const body = { ...form };
      if (!body.password) delete body.password;
      if (isNew) await api.post('/teachers', body);
      else await api.put(`/teachers/${initial._id}`, body);
      toast.success(isNew ? 'Teacher added' : 'Teacher updated');
      onSaved();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" error={errors.name}><input className="input" value={form.name} onChange={set('name')} placeholder="Dr. Anita Rao" /></Field>
        <Field label="Email" error={errors.email}><input className="input" type="email" value={form.email} onChange={set('email')} /></Field>
        <Field label="Phone" error={errors.phone}><input className="input" inputMode="numeric" maxLength={10} value={form.phone} onChange={set('phone')} /></Field>
        <Field label="Department" error={errors.department}>
          <select className="input" value={form.department} onChange={set('department')}>
            <option value="">Select</option>
            {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </Field>
        <Field label="Qualification" error={errors.qualification}><input className="input" value={form.qualification} onChange={set('qualification')} placeholder="M.Tech, Ph.D" /></Field>
        <Field label="Joining date" error={errors.joiningDate}><input className="input" type="date" value={form.joiningDate} onChange={set('joiningDate')} /></Field>
        {isNew && (
          <Field label="Password" error={errors.password} hint="Leave empty to use the default Password@123" className="sm:col-span-2">
            <input className="input" type="password" value={form.password} onChange={set('password')} autoComplete="new-password" />
          </Field>
        )}
      </div>
      <div className="mt-6 flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" loading={saving}>{isNew ? 'Add teacher' : 'Save changes'}</Button>
      </div>
    </form>
  );
}

export default function Teachers() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/teachers');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [resetting, setResetting] = useState(null);

  const shown = (data || []).filter((t) => `${t.name} ${t.email} ${t.department}`.toLowerCase().includes(q.toLowerCase()));

  async function remove() {
    setBusy(true);
    try {
      await api.delete(`/teachers/${deleting._id}`);
      toast.success('Teacher deleted');
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    setBusy(true);
    try {
      await api.post(`/auth/reset-password/${resetting.user}`);
      toast.success(`Password reset to Password@123 for ${resetting.name}`);
      setResetting(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Teachers"
        subtitle={data ? `${data.length} faculty members` : 'Manage faculty'}
        action={<Button onClick={() => setEditing({})}><Plus className="size-4" /> Add teacher</Button>}
      />
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 p-4">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
            <input className="input pl-9" placeholder="Search name, email or department" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search teachers" />
          </div>
        </div>
        {loading ? <Spinner /> : error ? <div className="p-4"><ErrorBox message={error} onRetry={reload} /></div> : !shown.length ? (
          <EmptyState icon={UserSquare2} title="No teachers found" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr><Th>Name</Th><Th>Department</Th><Th className="hidden md:table-cell">Contact</Th><Th className="hidden lg:table-cell">Joined</Th><Th>Subjects</Th><Th className="text-right">Actions</Th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shown.map((t) => (
                  <tr key={t._id} className="hover:bg-slate-50">
                    <Td>
                      <p className="font-medium text-slate-900">{t.name}</p>
                      <p className="text-xs text-slate-500">{t.qualification}</p>
                    </Td>
                    <Td className="text-slate-700">{t.department}</Td>
                    <Td className="hidden md:table-cell"><p>{t.email}</p><p className="text-xs text-slate-500">{t.phone}</p></Td>
                    <Td className="hidden text-slate-600 lg:table-cell">{fmtDate(t.joiningDate)}</Td>
                    <Td><Badge tone={t.subjectCount ? 'brand' : 'slate'}>{t.subjectCount}</Badge></Td>
                    <Td className="text-right whitespace-nowrap">
                      <IconButton label={`Edit ${t.name}`} onClick={() => setEditing(t)}><Pencil className="size-4" /></IconButton>
                      <IconButton label={`Reset password for ${t.name}`} onClick={() => setResetting(t)}><KeyRound className="size-4" /></IconButton>
                      <IconButton label={`Delete ${t.name}`} onClick={() => setDeleting(t)} className="hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></IconButton>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Modal open={Boolean(editing)} title={editing?._id ? 'Edit teacher' : 'Add teacher'} onClose={() => setEditing(null)} size="max-w-2xl">
        {editing && <TeacherForm initial={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      </Modal>
      <ConfirmDialog
        open={Boolean(resetting)}
        title="Reset password?"
        message={`${resetting?.name}'s password will become Password@123 and they must change it at next login.`}
        onClose={() => setResetting(null)}
        onConfirm={resetPassword}
        loading={busy}
        confirmLabel="Reset password"
        variant="primary"
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete teacher?"
        message={`${deleting?.name} will lose their login and be unassigned from their subjects.`}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        loading={busy}
      />
    </>
  );
}
