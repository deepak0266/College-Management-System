import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import useFetch from '../../lib/useFetch';
import { useToast } from '../../context/ToastContext';
import { Button, ConfirmDialog, ErrorBox, Field, IconButton, Modal, PageHeader, Spinner } from '../../components/ui';
import { NoticeList } from '../Notices';

function NoticeForm({ initial, classes, onSaved, onClose }) {
  const toast = useToast();
  const [form, setForm] = useState({ title: initial.title || '', content: initial.content || '', audience: initial.audience || 'all', classRoom: initial.classRoom?._id || initial.classRoom || '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    if (form.title.trim().length < 3) errs.title = 'Title must be at least 3 characters';
    if (form.content.trim().length < 10) errs.content = 'Content must be at least 10 characters';
    if (form.audience === 'class' && !form.classRoom) errs.classRoom = 'Pick a class';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const body = { ...form, classRoom: form.audience === 'class' ? form.classRoom : null };
      if (initial._id) await api.put(`/notices/${initial._id}`, body);
      else await api.post('/notices', body);
      toast.success(initial._id ? 'Notice updated' : 'Notice published');
      onSaved();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Title" error={errors.title}><input className="input" maxLength={150} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Audience">
          <select className="input" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>
            <option value="all">Everyone</option>
            <option value="teachers">Teachers only</option>
            <option value="students">All students</option>
            <option value="class">One class</option>
          </select>
        </Field>
        {form.audience === 'class' && (
          <Field label="Class" error={errors.classRoom}>
            <select className="input" value={form.classRoom} onChange={(e) => setForm({ ...form, classRoom: e.target.value })}>
              <option value="">Select class</option>
              {classes.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </Field>
        )}
      </div>
      <Field label="Content" error={errors.content} hint={`${form.content.length}/3000`}>
        <textarea className="input min-h-36" maxLength={3000} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
      </Field>
      <div className="flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" loading={saving}>{initial._id ? 'Save changes' : 'Publish'}</Button>
      </div>
    </form>
  );
}

export default function ManageNotices() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/notices');
  const classes = useFetch('/classes');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  async function remove() {
    try {
      await api.delete(`/notices/${deleting._id}`);
      toast.success('Notice deleted');
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <>
      <PageHeader title="Notices" subtitle="Publish announcements to everyone, only teachers, only students or one class." action={<Button onClick={() => setEditing({})}><Plus className="size-4" /> New notice</Button>} />
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : (
          <NoticeList
            notices={data}
            actions={(n) => (
              <div className="flex shrink-0 items-start">
                <IconButton label="Edit notice" onClick={() => setEditing(n)}><Pencil className="size-4" /></IconButton>
                <IconButton label="Delete notice" onClick={() => setDeleting(n)} className="hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></IconButton>
              </div>
            )}
          />
        )}
      </div>
      <Modal open={Boolean(editing)} title={editing?._id ? 'Edit notice' : 'New notice'} onClose={() => setEditing(null)}>
        {editing && <NoticeForm initial={editing} classes={classes.data || []} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      </Modal>
      <ConfirmDialog open={Boolean(deleting)} title="Delete notice?" message={`"${deleting?.title}" will be removed for everyone.`} onClose={() => setDeleting(null)} onConfirm={remove} />
    </>
  );
}
