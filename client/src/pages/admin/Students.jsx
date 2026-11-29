import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Pencil, Trash2, Users, Upload, KeyRound, Download, UserPlus, UserCheck } from 'lucide-react';
import { downloadCsv, parseCsv } from '../../lib/csv';
import api, { errorMessage } from '../../lib/api';
import useFetch from '../../lib/useFetch';
import { fmtDate, toInputDate } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import {
  Button, ConfirmDialog, EmptyState, ErrorBox, Field, IconButton, Modal, PageHeader, Pagination, Spinner, Th, Td, Badge,
} from '../../components/ui';

const EMPTY = {
  name: '', rollNo: '', email: '', phone: '', gender: '', dob: '', address: '', city: '', state: '',
  classRoom: '', guardianName: '', guardianPhone: '', admissionDate: '', password: '',
};
const PHONE_RX = /^[6-9]\d{9}$/;
const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(f, isNew) {
  const e = {};
  for (const k of Object.keys(EMPTY)) if (k !== 'password' && !String(f[k]).trim()) e[k] = 'Required';
  if (f.email && !EMAIL_RX.test(f.email)) e.email = 'Invalid email';
  if (f.phone && !PHONE_RX.test(f.phone)) e.phone = 'Enter a 10-digit mobile number';
  if (f.guardianPhone && !PHONE_RX.test(f.guardianPhone)) e.guardianPhone = 'Enter a 10-digit mobile number';
  if (f.dob && new Date(f.dob) >= new Date()) e.dob = 'Must be in the past';
  if (isNew && f.password && f.password.length < 6) e.password = 'At least 6 characters';
  return e;
}

function StudentForm({ initial, classes, onSaved, onClose }) {
  const toast = useToast();
  const isNew = !initial._id;
  const [form, setForm] = useState(() => ({
    ...EMPTY,
    ...initial,
    classRoom: initial.classRoom?._id || initial.classRoom || '',
    dob: toInputDate(initial.dob),
    admissionDate: toInputDate(initial.admissionDate),
    password: '',
  }));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const input = (k, label, props = {}) => (
    <Field label={label} error={errors[k]}>
      <input className="input" value={form[k]} onChange={set(k)} {...props} />
    </Field>
  );

  async function submit(e) {
    e.preventDefault();
    const errs = validate(form, isNew);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const body = { ...form };
      if (!body.password) delete body.password;
      if (isNew) await api.post('/students', body);
      else await api.put(`/students/${initial._id}`, body);
      toast.success(isNew ? 'Student added' : 'Student updated');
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
        {input('name', 'Full name')}
        {input('rollNo', 'Roll number', { placeholder: 'CSE2026001' })}
        {input('email', 'Email', { type: 'email' })}
        {input('phone', 'Phone', { inputMode: 'numeric', maxLength: 10 })}
        <Field label="Gender" error={errors.gender}>
          <select className="input" value={form.gender} onChange={set('gender')}>
            <option value="">Select</option>
            <option>Male</option><option>Female</option><option>Other</option>
          </select>
        </Field>
        {input('dob', 'Date of birth', { type: 'date' })}
        {input('address', 'Address', {})}
        {input('city', 'City')}
        {input('state', 'State')}
        <Field label="Class" error={errors.classRoom}>
          <select className="input" value={form.classRoom} onChange={set('classRoom')}>
            <option value="">Select class</option>
            {classes.map((c) => <option key={c._id} value={c._id}>{c.name} (Sem {c.semester})</option>)}
          </select>
        </Field>
        {input('guardianName', 'Guardian name')}
        {input('guardianPhone', 'Guardian phone', { inputMode: 'numeric', maxLength: 10 })}
        {input('admissionDate', 'Admission date', { type: 'date' })}
        {isNew && (
          <Field label="Password" error={errors.password} hint="Leave empty to use the default Password@123">
            <input className="input" type="password" value={form.password} onChange={set('password')} autoComplete="new-password" />
          </Field>
        )}
      </div>
      <div className="mt-6 flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" loading={saving}>{isNew ? 'Add student' : 'Save changes'}</Button>
      </div>
    </form>
  );
}

const BULK_HEADERS = ['name', 'rollNo', 'email', 'phone', 'gender', 'dob', 'address', 'city', 'state', 'course', 'year', 'section', 'guardianName', 'guardianPhone', 'admissionDate'];

function BulkImport({ onDone }) {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);

  function template() {
    downloadCsv('students_template.csv', BULK_HEADERS, [['Aarav Sharma', 'CSE2026901', 'aarav@example.com', '9876543210', 'Male', '2006-05-14', '12 MG Road', 'Pune', 'Maharashtra', 'CSE', '1', 'A', 'Rajesh Sharma', '9876500000', '2026-08-01']]);
  }
  async function readFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setResult(null);
    setRows(parseCsv(await file.text()));
  }
  async function upload() {
    setSaving(true);
    try {
      const { data } = await api.post('/students/bulk', { rows });
      setResult(data);
      if (data.created) { toast.success(`${data.created} students imported`); onDone(); }
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">Upload a CSV with one student per row. The class is matched by course, year and section. New students log in with Password@123 and must change it.</p>
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={template}><Download className="size-4" /> Download template</Button>
        <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-medium text-white hover:bg-brand-700">
          <Upload className="size-4" /> Choose CSV
          <input type="file" accept=".csv,text/csv" className="sr-only" onChange={readFile} />
        </label>
      </div>
      {rows.length > 0 && (
        <div className="max-h-56 overflow-auto rounded-xl border border-slate-200">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-slate-50"><tr><Th>#</Th><Th>Name</Th><Th>Roll No</Th><Th>Email</Th><Th>Class</Th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {rows.slice(0, 50).map((r, i) => <tr key={i}><Td>{i + 2}</Td><Td>{r.name}</Td><Td className="tabular-nums">{r.rollNo}</Td><Td>{r.email}</Td><Td>{r.course} Y{r.year}-{r.section}</Td></tr>)}
            </tbody>
          </table>
        </div>
      )}
      {result?.errors.length > 0 && (
        <div className="max-h-40 overflow-auto rounded-xl bg-red-50 p-3 text-sm text-red-700">
          <p className="font-medium">{result.errors.length} rows skipped</p>
          <ul className="mt-1 list-disc pl-5">{result.errors.map((e) => <li key={e.line}>Line {e.line}: {e.message}</li>)}</ul>
        </div>
      )}
      <div className="flex justify-end">
        <Button onClick={upload} loading={saving} disabled={!rows.length}>Import {rows.length || ''} rows</Button>
      </div>
    </div>
  );
}

export default function Students() {
  const toast = useToast();
  const classes = useFetch('/classes');
  const [filters, setFilters] = useState({ q: '', course: '', year: '', section: '', page: 1 });
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);
  const [resetting, setResetting] = useState(null);
  async function linkParent(s) {
    try {
      const { data } = await api.post(`/students/${s._id}/parent`);
      toast.success(data.message);
      list.reload();
    } catch (err) { toast.error(errorMessage(err)); }
  }
  const list = useFetch('/students', { ...filters, limit: 10 });

  useEffect(() => {
    const t = setTimeout(() => setFilters((f) => (f.q === q ? f : { ...f, q, page: 1 })), 350);
    return () => clearTimeout(t);
  }, [q]);

  const options = useMemo(() => {
    const cls = classes.data || [];
    return {
      courses: [...new Set(cls.map((c) => c.course))],
      sections: [...new Set(cls.map((c) => c.section))].sort(),
    };
  }, [classes.data]);

  const setFilter = (k) => (e) => setFilters({ ...filters, [k]: e.target.value, page: 1 });

  async function remove() {
    setBusy(true);
    try {
      await api.delete(`/students/${deleting._id}`);
      toast.success('Student deleted');
      setDeleting(null);
      list.reload();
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
        title="Students"
        subtitle={list.data ? `${list.data.total} students found` : 'Manage student records'}
        action={<div className="flex gap-2"><Button variant="secondary" onClick={() => setImporting(true)}><Upload className="size-4" /> Bulk import</Button><Button onClick={() => setEditing({})}><Plus className="size-4" /> Add student</Button></div>}
      />

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
            <input className="input pl-9" placeholder="Search name, roll no or email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search students" />
          </div>
          <select className="input" value={filters.course} onChange={setFilter('course')} aria-label="Filter by course">
            <option value="">All courses</option>
            {options.courses.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select className="input" value={filters.year} onChange={setFilter('year')} aria-label="Filter by year">
            <option value="">All years</option>
            {[1, 2, 3, 4].map((y) => <option key={y} value={y}>Year {y}</option>)}
          </select>
          <select className="input" value={filters.section} onChange={setFilter('section')} aria-label="Filter by section">
            <option value="">All sections</option>
            {options.sections.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>

        {list.loading ? (
          <Spinner />
        ) : list.error ? (
          <div className="p-4"><ErrorBox message={list.error} onRetry={list.reload} /></div>
        ) : !list.data.items.length ? (
          <EmptyState icon={Users} title="No students found" message="Try a different search or clear the filters." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <Th>Roll No</Th><Th>Name</Th><Th className="hidden md:table-cell">Contact</Th><Th>Class</Th>
                    <Th className="hidden lg:table-cell">Admitted</Th><Th className="text-right">Actions</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {list.data.items.map((s) => (
                    <tr key={s._id} className="hover:bg-slate-50">
                      <Td className="tabular-nums text-slate-600">{s.rollNo}</Td>
                      <Td>
                        <Link to={`/admin/students/${s._id}`} className="font-medium text-slate-900 hover:text-brand-600">{s.name}</Link>
                        <p className="text-xs text-slate-500">{s.gender} · {s.city}</p>
                      </Td>
                      <Td className="hidden md:table-cell">
                        <p className="text-slate-700">{s.email}</p>
                        <p className="text-xs text-slate-500">{s.phone}</p>
                      </Td>
                      <Td><Badge tone="brand">{s.course} Y{s.year}-{s.section}</Badge></Td>
                      <Td className="hidden text-slate-600 lg:table-cell">{fmtDate(s.admissionDate)}</Td>
                      <Td className="text-right whitespace-nowrap">
                        <IconButton label={`Edit ${s.name}`} onClick={() => setEditing(s)}><Pencil className="size-4" /></IconButton>
                        <IconButton label={s.parent ? `Parent login linked for ${s.name}` : `Create parent login for ${s.name}`} onClick={() => linkParent(s)} className={s.parent ? 'text-emerald-600' : ''}>{s.parent ? <UserCheck className="size-4" /> : <UserPlus className="size-4" />}</IconButton>
                        <IconButton label={`Reset password for ${s.name}`} onClick={() => setResetting(s)}><KeyRound className="size-4" /></IconButton>
                        <IconButton label={`Delete ${s.name}`} onClick={() => setDeleting(s)} className="hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></IconButton>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={list.data.page} pages={list.data.pages} total={list.data.total} onChange={(page) => setFilters({ ...filters, page })} />
          </>
        )}
      </div>

      <Modal open={Boolean(editing)} title={editing?._id ? 'Edit student' : 'Add student'} onClose={() => setEditing(null)} size="max-w-3xl">
        {editing && (
          <StudentForm
            initial={editing}
            classes={classes.data || []}
            onClose={() => setEditing(null)}
            onSaved={() => { setEditing(null); list.reload(); }}
          />
        )}
      </Modal>
      <Modal open={importing} title="Bulk import students" onClose={() => setImporting(false)} size="max-w-3xl">
        {importing && <BulkImport onDone={list.reload} />}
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
        title="Delete student?"
        message={`This permanently removes ${deleting?.name}, their login, marks and attendance records.`}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        loading={busy}
      />
    </>
  );
}
