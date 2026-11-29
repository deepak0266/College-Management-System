import { useState } from 'react';
import { CalendarDays, Download } from 'lucide-react';
import useFetch from '../../lib/useFetch';
import { downloadCsv } from '../../lib/csv';
import { pctTone } from '../../lib/format';
import SubjectPicker, { usePickedSubject } from '../../components/SubjectPicker';
import { Button, EmptyState, ErrorBox, Field, PageHeader, Spinner } from '../../components/ui';

const thisMonth = () => new Date().toISOString().slice(0, 7);
const colLabel = (l) => `${new Date(l.date).getUTCDate()}${l.period > 1 ? `/L${l.period}` : ''}`;

export default function AttendanceRegister() {
  const mine = useFetch('/subjects/mine');
  const [pick, setPick] = usePickedSubject(mine.data);
  const [month, setMonth] = useState(thisMonth());
  const reg = useFetch(pick.subjectId ? '/attendance/register' : null, { subject: pick.subjectId, month });

  function exportCsv() {
    const { lectures, rows, subject } = reg.data;
    downloadCsv(
      `Attendance_${subject.code}_${month}.csv`,
      ['Roll No', 'Name', ...lectures.map((l) => `${l.key.slice(0, 10)} L${l.period}`), 'Present', 'Total', '%'],
      rows.map((r) => [r.rollNo, r.name, ...lectures.map((l) => (r.statuses[l.key] === 'present' ? 'P' : r.statuses[l.key] ? 'A' : '')), r.present, r.total, r.percentage])
    );
  }

  return (
    <>
      <PageHeader
        title="Attendance Register"
        subtitle="Monthly register for a subject. P = present, A = absent."
        action={reg.data?.lectures.length > 0 && <Button variant="secondary" onClick={exportCsv}><Download className="size-4" /> Export to Excel</Button>}
      />
      {mine.loading ? <Spinner /> : mine.error ? <ErrorBox message={mine.error} onRetry={mine.reload} /> : (
        <>
          <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
            <SubjectPicker subjects={mine.data} {...pick} onChange={setPick} />
            <Field label="Month">
              <input type="month" className="input" value={month} max={thisMonth()} onChange={(e) => e.target.value && setMonth(e.target.value)} />
            </Field>
          </div>

          {!pick.subjectId ? (
            <EmptyState icon={CalendarDays} title="Pick a class and subject" />
          ) : reg.loading ? <Spinner /> : reg.error ? <div className="mt-4"><ErrorBox message={reg.error} /></div> : !reg.data.lectures.length ? (
            <EmptyState icon={CalendarDays} title="No lectures this month" message="Choose another month or mark attendance first." />
          ) : (
            <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="max-h-[70vh] overflow-auto">
                <table className="w-full border-separate border-spacing-0 text-sm">
                  <thead>
                    <tr>
                      <th className="sticky top-0 left-0 z-20 min-w-48 border-b border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-semibold text-slate-500 uppercase">Student</th>
                      {reg.data.lectures.map((l) => (
                        <th key={l.key} className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 px-1.5 py-2 text-center font-mono text-xs font-medium text-slate-500" title={`${l.key.slice(0, 10)} lecture ${l.period}`}>
                          {colLabel(l)}
                        </th>
                      ))}
                      <th className="sticky top-0 right-0 z-20 border-b border-slate-200 bg-slate-50 px-3 py-2 text-right text-xs font-semibold text-slate-500 uppercase">%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reg.data.rows.map((r) => (
                      <tr key={r._id} className="hover:bg-slate-50">
                        <td className="sticky left-0 z-10 border-b border-slate-100 bg-white px-3 py-1.5">
                          <p className="truncate font-medium text-slate-900">{r.name}</p>
                          <p className="font-mono text-xs text-slate-500">{r.rollNo}</p>
                        </td>
                        {reg.data.lectures.map((l) => {
                          const st = r.statuses[l.key];
                          return (
                            <td key={l.key} className="border-b border-slate-100 px-1 py-1.5 text-center">
                              <span className={`inline-flex size-6 items-center justify-center rounded text-xs font-semibold ${st === 'present' ? 'bg-emerald-50 text-emerald-700' : st ? 'bg-red-100 text-red-700' : 'text-slate-300'}`}>
                                {st === 'present' ? 'P' : st ? 'A' : '-'}
                              </span>
                            </td>
                          );
                        })}
                        <td className={`sticky right-0 border-b border-slate-100 bg-white px-3 py-1.5 text-right font-mono font-semibold ${pctTone(r.percentage)}`}>{r.percentage}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="border-t border-slate-100 px-4 py-2 text-xs text-slate-500">{reg.data.lectures.length} lectures · {reg.data.rows.length} students</p>
            </div>
          )}
        </>
      )}
    </>
  );
}
