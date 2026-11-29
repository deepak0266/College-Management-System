import { useEffect, useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import api, { errorMessage } from '../../lib/api';
import useFetch from '../../lib/useFetch';
import { useToast } from '../../context/ToastContext';
import SubjectPicker from '../../components/SubjectPicker';
import { Badge, Button, EmptyState, ErrorBox, PageHeader, Spinner, Th, Td } from '../../components/ui';

const MAX = { internal: 20, mid: 30, final: 50 };

function grade(p) {
  if (p >= 90) return 'O';
  if (p >= 80) return 'A+';
  if (p >= 70) return 'A';
  if (p >= 60) return 'B+';
  if (p >= 50) return 'B';
  if (p >= 40) return 'C';
  return 'F';
}

export default function EnterMarks() {
  const toast = useToast();
  const mine = useFetch('/subjects/mine');
  const [pick, setPick] = useState({ classId: '', subjectId: '' });
  const [state, setState] = useState({ loading: false, error: '', rows: [] });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!pick.subjectId) return;
    setState({ loading: true, error: '', rows: [] });
    api
      .get(`/marks/subject/${pick.subjectId}`)
      .then(({ data }) =>
        setState({
          loading: false,
          error: '',
          rows: data.rows.map((r) => ({
            student: r.student,
            internal: r.mark?.internal ?? '',
            mid: r.mark?.mid ?? '',
            final: r.mark?.final ?? '',
          })),
        })
      )
      .catch((err) => setState({ loading: false, error: errorMessage(err), rows: [] }));
  }, [pick.subjectId]);

  const update = (i, key, value) =>
    setState((s) => ({ ...s, rows: s.rows.map((r, idx) => (idx === i ? { ...r, [key]: value } : r)) }));

  const invalid = (key, v) => v !== '' && (Number(v) < 0 || Number(v) > MAX[key] || Number.isNaN(Number(v)));
  const complete = (r) => ['internal', 'mid', 'final'].every((k) => r[k] !== '' && !invalid(k, r[k]));

  async function save() {
    if (state.rows.some((r) => ['internal', 'mid', 'final'].some((k) => invalid(k, r[k])))) {
      return toast.error('Fix the highlighted marks before saving');
    }
    const marks = state.rows.filter(complete).map((r) => ({ student: r.student._id, internal: r.internal, mid: r.mid, final: r.final }));
    if (!marks.length) return toast.error('Enter marks for at least one student');
    setSaving(true);
    try {
      const { data } = await api.put(`/marks/subject/${pick.subjectId}`, { marks });
      toast.success(data.message);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader title="Enter Marks" subtitle={`Internal (${MAX.internal}) + Mid (${MAX.mid}) + Final (${MAX.final}) = 100. Total and grade are calculated automatically.`} />
      {mine.loading ? <Spinner /> : mine.error ? <ErrorBox message={mine.error} onRetry={mine.reload} /> : !mine.data.length ? (
        <EmptyState icon={FileSpreadsheet} title="No subjects assigned" />
      ) : (
        <>
          <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2">
            <SubjectPicker subjects={mine.data} {...pick} onChange={setPick} />
          </div>
          {!pick.subjectId ? (
            <EmptyState icon={FileSpreadsheet} title="Pick a class and subject" />
          ) : state.loading ? <Spinner /> : state.error ? <div className="mt-4"><ErrorBox message={state.error} /></div> : !state.rows.length ? (
            <EmptyState title="No students in this class" />
          ) : (
            <div className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50">
                    <tr>
                      <Th>Student</Th>
                      {Object.entries(MAX).map(([k, m]) => <Th key={k} className="capitalize">{k} /{m}</Th>)}
                      <Th>Total</Th><Th>Grade</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {state.rows.map((r, i) => {
                      const total = complete(r) ? Number(r.internal) + Number(r.mid) + Number(r.final) : null;
                      const g = total === null ? null : grade(total);
                      return (
                        <tr key={r.student._id} className="hover:bg-slate-50">
                          <Td>
                            <p className="font-medium text-slate-900">{r.student.name}</p>
                            <p className="font-mono text-xs text-slate-500">{r.student.rollNo}</p>
                          </Td>
                          {Object.keys(MAX).map((k) => (
                            <Td key={k}>
                              <input
                                type="number"
                                min={0}
                                max={MAX[k]}
                                inputMode="numeric"
                                aria-label={`${k} marks for ${r.student.name}`}
                                className={`input w-20 font-mono ${invalid(k, r[k]) ? 'border-red-400 bg-red-50' : ''}`}
                                value={r[k]}
                                onChange={(e) => update(i, k, e.target.value)}
                              />
                            </Td>
                          ))}
                          <Td className="font-mono font-semibold">{total ?? '-'}</Td>
                          <Td>{g ? <Badge tone={g === 'F' ? 'red' : g.startsWith('A') || g === 'O' ? 'green' : 'amber'}>{g}</Badge> : '-'}</Td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="sticky bottom-0 flex justify-end border-t border-slate-100 bg-white/95 p-4 backdrop-blur">
                <Button onClick={save} loading={saving}>Save marks</Button>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
