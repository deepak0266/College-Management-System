import { Link } from 'react-router-dom';
import { Download, Trophy } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import useFetch from '../../lib/useFetch';
import { downloadCsv } from '../../lib/csv';
import { pctTone } from '../../lib/format';
import { Button, Card, ErrorBox, PageHeader, Spinner, Th, Td } from '../../components/ui';

const axis = { fontSize: 11, fill: '#64748b' };

export default function Reports() {
  const { data, loading, error, reload } = useFetch('/reports/overview');
  if (loading) return <Spinner label="Building reports..." />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const { classComparison, courseComparison, toppers } = data;

  function exportCsv() {
    downloadCsv('Class_Comparison.csv', ['Class', 'Semester', 'Students', 'Avg attendance %', 'Avg marks', 'Pass rate %', 'Below 75%'],
      classComparison.map((c) => [c.name, c.semester, c.students, c.avgAttendance, c.avgMarks, c.passRate, c.below75]));
  }

  return (
    <>
      <PageHeader title="Reports" subtitle="Class and department comparison for the current semester." action={<Button variant="secondary" onClick={exportCsv}><Download className="size-4" /> Export</Button>} />
      <div className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Class comparison">
            <div className="h-80">
              <ResponsiveContainer>
                <BarChart data={classComparison} margin={{ left: -16, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={axis} interval={0} angle={-30} textAnchor="end" height={60} />
                  <YAxis domain={[0, 100]} tick={axis} />
                  <Tooltip cursor={{ fill: '#f1f5f9' }} />
                  <Legend />
                  <Bar dataKey="avgAttendance" name="Attendance %" fill="var(--brand-500)" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="avgMarks" name="Avg marks" fill="var(--brand-300)" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card title="Department comparison">
            <div className="h-80">
              <ResponsiveContainer>
                <BarChart data={courseComparison} margin={{ left: -16, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="course" tick={axis} />
                  <YAxis domain={[0, 100]} tick={axis} />
                  <Tooltip cursor={{ fill: '#f1f5f9' }} />
                  <Legend />
                  <Bar dataKey="avgAttendance" name="Attendance %" fill="var(--brand-500)" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="avgMarks" name="Avg marks" fill="var(--brand-300)" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="passRate" name="Pass rate %" fill="#94a3b8" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        <Card title="All classes">
          <div className="-m-5 overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50"><tr><Th>Class</Th><Th>Students</Th><Th>Attendance</Th><Th>Avg marks</Th><Th>Pass rate</Th><Th>Below 75%</Th><Th>Topper</Th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {classComparison.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50">
                    <Td className="font-medium text-slate-900">{c.name} <span className="text-xs text-slate-500">Sem {c.semester}</span></Td>
                    <Td className="tabular-nums">{c.students}</Td>
                    <Td className={`tabular-nums font-semibold ${pctTone(c.avgAttendance)}`}>{c.avgAttendance}%</Td>
                    <Td className="tabular-nums">{c.avgMarks}</Td>
                    <Td className="tabular-nums">{c.passRate}%</Td>
                    <Td className="tabular-nums text-red-600">{c.below75}</Td>
                    <Td>{c.toppers?.[0] ? <Link to={`/admin/students/${c.toppers[0]._id}`} className="text-brand-600 hover:underline">{c.toppers[0].name}</Link> : '-'}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title={<span className="flex items-center gap-2"><Trophy className="size-4 text-amber-500" aria-hidden /> College toppers (current semester avg)</span>}>
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {toppers.map((s, i) => (
              <li key={s._id}>
                <Link to={`/admin/students/${s._id}`} className="block rounded-xl bg-slate-50 p-3 hover:bg-brand-50">
                  <p className="tabular-nums text-xs text-slate-400">#{i + 1}</p>
                  <p className="truncate font-medium text-slate-900">{s.name}</p>
                  <p className="text-xs text-slate-500">{s.course} Y{s.year}-{s.section} · {s.rollNo}</p>
                  <p className="mt-1 tabular-nums text-lg font-semibold text-brand-700">{s.avgMarks}</p>
                </Link>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </>
  );
}
