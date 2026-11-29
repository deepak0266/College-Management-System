import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ClipboardCheck, CheckCheck, XCircle } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import useFetch from '../../lib/useFetch';
import { todayInput } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import SubjectPicker from '../../components/SubjectPicker';
import { Badge, Button, EmptyState, ErrorBox, Field, PageHeader, Spinner } from '../../components/ui';

export default function MarkAttendance() {
  const toast = useToast();
  const [params] = useSearchParams();
  const mine = useFetch('/subjects/mine');
  const [pick, setPick] = useState({ classId: '', subjectId: '' });
  const [date, setDate] = useState(todayInput());
  const [period, setPeriod] = useState('1');
  const [sheet, setSheet] = useState({ loading: false, error: '', students: [], saved: false, periodsTaken: [] });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const id = params.get('subject');
    const s = mine.data?.find((x) => x._id === id);
    if (s) setPick({ classId: s.classRoom._id, subjectId: s._id });
  }, [mine.data, params]);

  useEffect(() => {
    if (!pick.subjectId || !date) return;
    setSheet((s) => ({ ...s, loading: true, error: '' }));
    api
      .get('/attendance/sheet', { params: { subject: pick.subjectId, date, period } })
      .then(({ data }) => setSheet({ loading: false, error: '', students: data.students, saved: data.saved, periodsTaken: data.periodsTaken }))
      .catch((err) => setSheet({ loading: false, error: errorMessage(err), students: [], saved: false, periodsTaken: [] }));
  }, [pick.subjectId, date, period]);

  const toggle = (id) =>
    setSheet((s) => ({
      ...s,
      students: s.students.map((st) => (st._id === id ? { ...st, status: st.status === 'present' ? 'absent' : 'present' } : st)),
    }));
  const setAll = (status) => setSheet((s) => ({ ...s, students: s.students.map((st) => ({ ...st, status })) }));

  async function save() {
    setSaving(true);
    try {
      const { data } = await api.post('/attendance', {
        subject: pick.subjectId,
        date,
        period,
        records: sheet.students.map((s) => ({ student: s._id, status: s.status })),
      });
      toast.success(data.message);
      setSheet((s) => ({ ...s, saved: true, periodsTaken: [...new Set([...s.periodsTaken, Number(period)])].sort() }));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const present = sheet.students.filter((s) => s.status === 'present').length;
  const isSunday = new Date(date).getUTCDay() === 0;

  return (
    <>
      <PageHeader title="Mark Attendance" subtitle="Everyone is marked present by default. Tap a student to mark them absent." />
      {mine.loading ? <Spinner /> : mine.error ? <ErrorBox message={mine.error} onRetry={mine.reload} /> : !mine.data.length ? (
        <EmptyState icon={ClipboardCheck} title="No subjects assigned" message="Ask the admin to assign subjects to you." />
      ) : (
        <>
          <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
            <SubjectPicker subjects={mine.data} {...pick} onChange={setPick} />
            <Field label="Date" hint={isSunday ? 'This date is a Sunday' : undefined}>
              <input className="input" type="date" value={date} max={todayInput()} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field label="Lecture" hint={sheet.periodsTaken.length ? `Already saved: ${sheet.periodsTaken.map((p) => `L${p}`).join(', ')}` : 'First lecture of the day is L1'}>
              <select className="input" value={period} onChange={(e) => setPeriod(e.target.value)}>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((p) => <option key={p} value={p}>Lecture {p}</option>)}
              </select>
            </Field>
          </div>

          {!pick.subjectId ? (
            <EmptyState icon={ClipboardCheck} title="Pick a class and subject" message="The student list will load here." />
          ) : sheet.loading ? <Spinner /> : sheet.error ? <div className="mt-4"><ErrorBox message={sheet.error} /></div> : !sheet.students.length ? (
            <EmptyState title="No students in this class" />
          ) : (
            <div className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <Badge tone="green">{present} present</Badge>
                  <Badge tone="red">{sheet.students.length - present} absent</Badge>
                  {sheet.saved && <Badge tone="brand">Already saved, editing</Badge>}
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => setAll('present')}><CheckCheck className="size-4" /> All present</Button>
                  <Button variant="secondary" onClick={() => setAll('absent')}><XCircle className="size-4" /> All absent</Button>
                </div>
              </div>
              <ul className="grid gap-2 p-4 sm:grid-cols-2 xl:grid-cols-3">
                {sheet.students.map((s) => {
                  const isPresent = s.status === 'present';
                  return (
                    <li key={s._id}>
                      <button
                        onClick={() => toggle(s._id)}
                        aria-pressed={isPresent}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors duration-150 ${
                          isPresent ? 'border-emerald-200 bg-emerald-50/60 hover:bg-emerald-50' : 'border-red-200 bg-red-50 hover:bg-red-100/70'
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-slate-900">{s.name}</span>
                          <span className="font-mono text-xs text-slate-500">{s.rollNo}</span>
                        </span>
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${isPresent ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'}`}>
                          {isPresent ? 'P' : 'A'}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="sticky bottom-0 flex justify-end border-t border-slate-100 bg-white/95 p-4 backdrop-blur">
                <Button onClick={save} loading={saving}>Save attendance</Button>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
