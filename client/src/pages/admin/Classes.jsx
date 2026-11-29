import { useEffect, useState } from 'react';
import { Plus, Trash2, School, ArrowUpCircle } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import useFetch from '../../lib/useFetch';
import { useToast } from '../../context/ToastContext';
import { Button, Card, ConfirmDialog, EmptyState, ErrorBox, Field, IconButton, Modal, PageHeader, Spinner, Th, Td } from '../../components/ui';

function ClassForm({ onSaved, onClose }) {
  const toast = useToast();
  const [form, setForm] = useState({ course: '', semester: '1', section: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!/^[A-Za-z]{2,10}$/.test(form.course)) errs.course = 'Letters only, e.g. CSE';
    if (!/^[A-Za-z]$/.test(form.section)) errs.section = 'One letter, e.g. A';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await api.post('/classes', form);
      toast.success('Class created');
      onSaved();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-3">
      <Field label="Course" error={errors.course}><input className="input uppercase" value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })} placeholder="CSE" /></Field>
      <Field label="Semester">
        <select className="input" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((y) => <option key={y} value={y}>Sem {y} (Year {Math.ceil(y / 2)})</option>)}
        </select>
      </Field>
      <Field label="Section" error={errors.section}><input className="input uppercase" maxLength={1} value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} placeholder="A" /></Field>
      <div className="flex justify-end gap-3 sm:col-span-3">
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" loading={saving}>Create class</Button>
      </div>
    </form>
  );
}

function Subjects({ cls, teachers, onChange }) {
  const toast = useToast();
  const { data: all, loading, error, reload } = useFetch('/subjects', { classRoom: cls._id });
  const [sem, setSem] = useState(cls.semester);
  const data = all?.filter((s) => s.semester === sem);
  const sems = [...new Set([cls.semester, ...(all || []).map((s) => s.semester)])].sort((a, b) => b - a);
  const blank = { name: '', code: '', teacher: '', credits: '4' };
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  async function add(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.code.trim()) return toast.error('Subject name and code are required');
    setSaving(true);
    try {
      await api.post('/subjects', { ...form, semester: sem, classRoom: cls._id });
      toast.success('Subject added');
      setForm(blank);
      reload();
      onChange();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function assign(subject, teacher) {
    try {
      await api.put(`/subjects/${subject._id}`, { teacher });
      toast.success(teacher ? 'Teacher assigned' : 'Teacher removed');
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function remove() {
    try {
      await api.delete(`/subjects/${deleting._id}`);
      toast.success('Subject deleted');
      setDeleting(null);
      reload();
      onChange();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <Card title={`Subjects · ${cls.name}`} action={
      <select className="input w-auto" value={sem} onChange={(e) => setSem(Number(e.target.value))} aria-label="Semester">
        {sems.map((n) => <option key={n} value={n}>Sem {n}{n === cls.semester ? ' (current)' : ''}</option>)}
      </select>
    }>
      <form onSubmit={add} className="mb-5 grid gap-3 sm:grid-cols-[1fr_7rem_5rem_1fr_auto]">
        <input className="input" placeholder="Subject name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-label="Subject name" />
        <input className="input uppercase" placeholder="Code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} aria-label="Subject code" />
        <select className="input" value={form.credits} onChange={(e) => setForm({ ...form, credits: e.target.value })} aria-label="Credits">
          {[1, 2, 3, 4, 5].map((c) => <option key={c} value={c}>{c} cr</option>)}
        </select>
        <select className="input" value={form.teacher} onChange={(e) => setForm({ ...form, teacher: e.target.value })} aria-label="Teacher">
          <option value="">Assign teacher (optional)</option>
          {teachers.map((t) => <option key={t._id} value={t._id}>{t.name} · {t.department}</option>)}
        </select>
        <Button type="submit" loading={saving}><Plus className="size-4" /> Add</Button>
      </form>

      {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : !data.length ? (
        <EmptyState icon={BookOpen} title="No subjects yet" message={`No subjects in semester ${sem}. Add one above.`} />
      ) : (
        <div className="-mx-5 -mb-5 overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50"><tr><Th>Code</Th><Th>Subject</Th><Th>Credits</Th><Th>Teacher</Th><Th className="text-right"><span className="sr-only">Actions</span></Th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((s) => (
                <tr key={s._id}>
                  <Td className="tabular-nums text-slate-600">{s.code}</Td>
                  <Td className="font-medium text-slate-900">{s.name}</Td>
                  <Td className="tabular-nums">{s.credits}</Td>
                  <Td>
                    <select className="input min-w-48" value={s.teacher?._id || ''} onChange={(e) => assign(s, e.target.value)} aria-label={`Teacher for ${s.name}`}>
                      <option value="">Unassigned</option>
                      {teachers.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                    </select>
                  </Td>
                  <Td className="text-right">
                    <IconButton label={`Delete ${s.name}`} onClick={() => setDeleting(s)} className="hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></IconButton>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete subject?"
        message={`Deleting ${deleting?.name} also removes its attendance and marks.`}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
      />
    </Card>
  );
}

export default function Classes() {
  const toast = useToast();
  const classes = useFetch('/classes');
  const teachers = useFetch('/teachers');
  const [selected, setSelected] = useState(null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [promoting, setPromoting] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (classes.data?.length && !classes.data.some((c) => c._id === selected?._id)) setSelected(classes.data[0]);
  }, [classes.data, selected]);

  async function removeClass() {
    try {
      await api.delete(`/classes/${deleting._id}`);
      toast.success('Class deleted');
      setDeleting(null);
      classes.reload();
    } catch (err) {
      toast.error(errorMessage(err));
      setDeleting(null);
    }
  }

  async function promote() {
    setBusy(true);
    try {
      await api.post(`/classes/${promoting._id}/promote`);
      toast.success(`${promoting.name} moved to semester ${promoting.semester + 1}`);
      setPromoting(null);
      setSelected(null);
      classes.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Classes & Subjects"
        subtitle="Create classes, add subjects and assign teachers."
        action={<Button onClick={() => setAdding(true)}><Plus className="size-4" /> New class</Button>}
      />
      {classes.loading ? <Spinner /> : classes.error ? <ErrorBox message={classes.error} onRetry={classes.reload} /> : !classes.data.length ? (
        <EmptyState icon={School} title="No classes yet" action={<Button onClick={() => setAdding(true)}>Create first class</Button>} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
          <ul className="space-y-2">
            {classes.data.map((c) => (
              <li key={c._id}>
                <div
                  className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
                    selected?._id === c._id ? 'border-brand-300 bg-brand-50' : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <button onClick={() => setSelected(c)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    <span className="min-w-0">
                      <span className="block font-medium text-slate-900">{c.course} Year {c.year} · {c.section}</span>
                      <span className="block text-xs text-slate-500">Sem {c.semester} · {c.studentCount} students · {c.subjectCount} subjects</span>
                    </span>
                  </button>
                  <IconButton label={`Promote ${c.name}`} disabled={c.semester >= 8} onClick={() => setPromoting(c)} className="hover:bg-emerald-50 hover:text-emerald-600"><ArrowUpCircle className="size-4" /></IconButton>
                  <IconButton label={`Delete ${c.name}`} onClick={() => setDeleting(c)} className="hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></IconButton>
                </div>
              </li>
            ))}
          </ul>
          {selected && <Subjects key={selected._id} cls={selected} teachers={teachers.data || []} onChange={classes.reload} />}
        </div>
      )}
      <Modal open={adding} title="New class" onClose={() => setAdding(false)}>
        <ClassForm onClose={() => setAdding(false)} onSaved={() => { setAdding(false); classes.reload(); }} />
      </Modal>
      <ConfirmDialog
        open={Boolean(promoting)}
        title="Promote class?"
        message={`${promoting?.name} moves from semester ${promoting?.semester} to ${promoting?.semester + 1}. Old marks stay in each student's results; add the new semester's subjects next.`}
        onClose={() => setPromoting(null)}
        onConfirm={promote}
        loading={busy}
        confirmLabel="Promote"
        variant="primary"
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete class?"
        message={`${deleting?.name} and its subjects will be deleted. Classes with students cannot be deleted.`}
        onClose={() => setDeleting(null)}
        onConfirm={removeClass}
      />
    </>
  );
}
