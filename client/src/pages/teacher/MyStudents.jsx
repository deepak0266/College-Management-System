import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Users, Download, ChevronRight } from 'lucide-react';
import useFetch from '../../lib/useFetch';
import { downloadCsv } from '../../lib/csv';
import { className, pctTone } from '../../lib/format';
import { Badge, Button, EmptyState, ErrorBox, PageHeader, Spinner, Th, Td } from '../../components/ui';

const SORTS = {
  roll: (a, b) => a.rollNo.localeCompare(b.rollNo),
  attendance: (a, b) => (a.attendance ?? 101) - (b.attendance ?? 101),
  marks: (a, b) => (b.avgMarks ?? -1) - (a.avgMarks ?? -1),
};

export default function MyStudents() {
  const { data, loading, error, reload } = useFetch('/reports/my-students');
  const [q, setQ] = useState('');
  const [cls, setCls] = useState('');
  const [sort, setSort] = useState('roll');
  const [onlyRisk, setOnlyRisk] = useState(false);

  const shown = useMemo(() => {
    if (!data) return [];
    const needle = q.toLowerCase();
    return data.students
      .filter((s) => !cls || String(s.classRoom) === cls)
      .filter((s) => !onlyRisk || (s.attendance !== null && s.attendance < 75) || s.fails > 0)
      .filter((s) => `${s.name} ${s.rollNo}`.toLowerCase().includes(needle))
      .sort(SORTS[sort]);
  }, [data, q, cls, sort, onlyRisk]);

  function exportCsv() {
    downloadCsv('My_Students.csv', ['Roll No', 'Name', 'Class', 'Email', 'Phone', 'Attendance %', 'Avg marks', 'Failed subjects'],
      shown.map((s) => [s.rollNo, s.name, `${s.course} Y${s.year}-${s.section}`, s.email, s.phone, s.attendance ?? '', s.avgMarks ?? '', s.fails]));
  }

  return (
    <>
      <PageHeader
        title="My Students"
        subtitle={data ? `${data.students.length} students across ${data.classes.length} classes. Figures are for your subjects only.` : 'Students in your classes'}
        action={shown.length > 0 && <Button variant="secondary" onClick={exportCsv}><Download className="size-4" /> Export</Button>}
      />
      {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
              <input className="input pl-9" placeholder="Search name or roll no" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search students" />
            </div>
            <select className="input" value={cls} onChange={(e) => setCls(e.target.value)} aria-label="Filter by class">
              <option value="">All my classes</option>
              {data.classes.map((c) => <option key={c._id} value={c._id}>{className(c)}</option>)}
            </select>
            <select className="input" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort by">
              <option value="roll">Sort: Roll number</option>
              <option value="attendance">Sort: Lowest attendance</option>
              <option value="marks">Sort: Highest marks</option>
            </select>
            <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" className="size-4 accent-brand-600" checked={onlyRisk} onChange={(e) => setOnlyRisk(e.target.checked)} />
              Only students at risk
            </label>
          </div>
          {!shown.length ? <EmptyState icon={Users} title="No students match" /> : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr><Th>Roll No</Th><Th>Name</Th><Th>Class</Th><Th>Attendance</Th><Th>Avg marks</Th><Th><span className="sr-only">Open</span></Th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {shown.map((s) => (
                    <tr key={s._id} className="hover:bg-slate-50">
                      <Td className="font-mono text-slate-600">{s.rollNo}</Td>
                      <Td><Link to={`/teacher/students/${s._id}`} className="font-medium text-slate-900 hover:text-brand-700">{s.name}</Link></Td>
                      <Td><Badge tone="brand">{s.course} Y{s.year}-{s.section}</Badge></Td>
                      <Td className={`font-mono font-semibold ${s.attendance === null ? 'text-slate-400' : pctTone(s.attendance)}`}>{s.attendance ?? '-'}{s.attendance !== null && '%'}</Td>
                      <Td className="font-mono">{s.avgMarks ?? '-'}{s.fails > 0 && <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">{s.fails} F</span>}</Td>
                      <Td className="text-right"><Link to={`/teacher/students/${s._id}`} aria-label={`Open ${s.name}`} className="inline-flex rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><ChevronRight className="size-4" /></Link></Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </>
  );
}
