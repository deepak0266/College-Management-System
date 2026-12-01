import { Link } from 'react-router-dom';
import { TrendingUp, Download, Trophy, AlertTriangle, CalendarX2, FileText } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import useFetch from '../../lib/useFetch';
import { downloadCsv } from '../../lib/csv';
import { GRADE_COLORS, className } from '../../lib/format';
import SubjectPicker, { usePickedSubject } from '../../components/SubjectPicker';
import { Badge, Button, Card, EmptyState, ErrorBox, PageHeader, Spinner } from '../../components/ui';
import { gradeTone } from '../../components/StudentProfileView';

const axis = { fontSize: 11, fill: '#64748b' };

function Stat({ label, value, sub }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-2xl font-semibold text-slate-900 tabular-nums">{value}</p>
      {sub && <p className="text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

function StudentRow({ s, right }) {
  return (
    <li>
      <Link to={`/teacher/students/${s._id}`} className="flex items-center justify-between gap-3 py-2 hover:bg-slate-50">
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium text-slate-900">{s.name}</span>
          <span className="font-mono text-xs text-slate-500">{s.rollNo}</span>
        </span>
        {right}
      </Link>
    </li>
  );
}

async function exportPdf(d) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF();
  doc.setFontSize(14);
  doc.text(`${d.subject.code} - ${d.subject.name}`, 14, 16);
  doc.setFontSize(10);
  doc.text(`${className(d.subject.classRoom)} | Average ${d.stats.average} | Pass rate ${d.stats.passRate}% | Highest ${d.stats.highest}`, 14, 23);
  autoTable(doc, {
    startY: 30,
    head: [['Rank', 'Roll No', 'Name', 'Internal', 'Mid', 'Final', 'Total', 'Grade']],
    body: d.rows.map((r, i) => [i + 1, r.rollNo, r.name, r.internal, r.mid, r.final, r.total, r.grade]),
    headStyles: { fillColor: [13, 148, 136] },
    styles: { fontSize: 8 },
  });
  doc.save(`Result_${d.subject.code}.pdf`);
}

export default function ClassPerformance() {
  const mine = useFetch('/subjects/mine');
  const [pick, setPick] = usePickedSubject(mine.data);
  const rep = useFetch(pick.subjectId ? `/reports/subject/${pick.subjectId}` : null);
  const d = rep.data;

  function exportCsv() {
    const att = Object.fromEntries(d.attendance.map((a) => [a._id, a.percentage]));
    downloadCsv(
      `Result_${d.subject.code}.csv`,
      ['Rank', 'Roll No', 'Name', 'Internal', 'Mid', 'Final', 'Total', 'Grade', 'Attendance %'],
      d.rows.map((r, i) => [i + 1, r.rollNo, r.name, r.internal, r.mid, r.final, r.total, r.grade, att[r._id] ?? ''])
    );
  }

  return (
    <>
      <PageHeader
        title="Class Performance"
        subtitle="Marks analysis, toppers, failures and attendance for one subject."
        action={d?.rows.length > 0 && (
          <div className="flex gap-2">
            <Button variant="secondary" onClick={exportCsv}><Download className="size-4" /> Excel</Button>
            <Button variant="secondary" onClick={() => exportPdf(d)}><FileText className="size-4" /> PDF</Button>
          </div>
        )}
      />
      {mine.loading ? <Spinner /> : mine.error ? <ErrorBox message={mine.error} onRetry={mine.reload} /> : (
        <div className="space-y-6">
          <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2">
            <SubjectPicker subjects={mine.data} {...pick} onChange={setPick} />
          </div>

          {!pick.subjectId ? (
            <EmptyState icon={TrendingUp} title="Pick a class and subject" message="You will see averages, grade spread, toppers and students who need help." />
          ) : rep.loading ? <Spinner /> : rep.error ? <ErrorBox message={rep.error} /> : (
            <>
              <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                <Stat label="Class average" value={d.stats.average} sub={`${d.entered}/${d.students} graded`} />
                <Stat label="Highest" value={d.stats.highest} />
                <Stat label="Lowest" value={d.stats.lowest} />
                <Stat label="Median" value={d.stats.median} />
                <Stat label="Pass rate" value={`${d.stats.passRate}%`} />
                <Stat label="Avg attendance" value={`${d.stats.avgAttendance}%`} />
              </div>

              <div className="grid gap-6 lg:grid-cols-3">
                <Card title="Score distribution" className="lg:col-span-2">
                  <div className="h-64">
                    <ResponsiveContainer>
                      <BarChart data={d.histogram} margin={{ left: -20, right: 8 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="range" tick={axis} />
                        <YAxis allowDecimals={false} tick={axis} />
                        <Tooltip formatter={(v) => [v, 'Students']} cursor={{ fill: '#f1f5f9' }} />
                        <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                          {d.histogram.map((b, i) => <Cell key={b.range} fill={i < 4 ? '#f87171' : 'var(--brand-500)'} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
                <Card title="Grade spread">
                  <div className="h-64">
                    <ResponsiveContainer>
                      <BarChart data={d.gradeDistribution} layout="vertical" margin={{ left: -10, right: 16 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                        <XAxis type="number" allowDecimals={false} tick={axis} />
                        <YAxis type="category" dataKey="grade" width={36} tick={axis} />
                        <Tooltip formatter={(v) => [v, 'Students']} cursor={{ fill: '#f1f5f9' }} />
                        <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                          {d.gradeDistribution.map((g) => <Cell key={g.grade} fill={GRADE_COLORS[g.grade]} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              </div>

              <Card title="Average by component">
                <div className="grid gap-4 sm:grid-cols-3">
                  {[['Internal', d.components.internal, 20], ['Mid-sem', d.components.mid, 30], ['Final', d.components.final, 50]].map(([label, v, max]) => (
                    <div key={label}>
                      <div className="flex justify-between text-sm"><span className="text-slate-600">{label}</span><span className="font-mono font-medium">{v}/{max}</span></div>
                      <div className="mt-1.5 h-2 rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-500" style={{ width: `${(v / max) * 100}%` }} /></div>
                    </div>
                  ))}
                </div>
              </Card>

              <div className="grid gap-6 lg:grid-cols-3">
                <Card title={<span className="flex items-center gap-2"><Trophy className="size-4 text-amber-500" aria-hidden /> Top 5</span>}>
                  {d.toppers.length ? (
                    <ol className="divide-y divide-slate-100">
                      {d.toppers.map((s, i) => (
                        <StudentRow key={s._id} s={s} right={<span className="flex items-center gap-2"><span className="font-mono text-xs text-slate-400">#{i + 1}</span><span className="font-mono font-semibold">{s.total}</span><Badge tone={gradeTone(s.grade)}>{s.grade}</Badge></span>} />
                      ))}
                    </ol>
                  ) : <EmptyState title="No marks yet" />}
                </Card>
                <Card title={<span className="flex items-center gap-2"><AlertTriangle className="size-4 text-red-500" aria-hidden /> Failed ({d.failures.length})</span>}>
                  {d.failures.length ? (
                    <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                      {d.failures.map((s) => <StudentRow key={s._id} s={s} right={<span className="font-mono font-semibold text-red-600">{s.total}</span>} />)}
                    </ul>
                  ) : <EmptyState title="Nobody failed" />}
                </Card>
                <Card title={<span className="flex items-center gap-2"><CalendarX2 className="size-4 text-amber-500" aria-hidden /> Below 75% ({d.lowAttendance.length})</span>}>
                  {d.lowAttendance.length ? (
                    <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                      {d.lowAttendance.map((s) => <StudentRow key={s._id} s={s} right={<span className="font-mono font-semibold text-red-600">{s.percentage}%</span>} />)}
                    </ul>
                  ) : <EmptyState title="Everyone above 75%" />}
                </Card>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
