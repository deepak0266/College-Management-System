import { Link } from 'react-router-dom';
import { BookOpen, Users, ClipboardCheck, AlertTriangle, CheckCircle2, ChevronRight, TrendingUp } from 'lucide-react';
import { CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import useFetch from '../../lib/useFetch';
import { GRADE_COLORS, pctTone } from '../../lib/format';
import { Card, EmptyState, ErrorBox, Spinner } from '../../components/ui';
import { NoticeList } from '../Notices';

const shortDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });

function Kpi({ icon: Icon, label, value, tone = 'text-brand-600 bg-brand-50' }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
      <span className={`flex size-11 items-center justify-center rounded-full ${tone}`}><Icon className="size-5" aria-hidden /></span>
      <div>
        <p className="text-2xl font-semibold text-slate-900 tabular-nums">{value}</p>
        <p className="text-xs text-slate-500">{label}</p>
      </div>
    </div>
  );
}

function Meter({ label, value, warn }) {
  return (
    <div>
      <div className="flex justify-between text-xs text-slate-500"><span>{label}</span><span className="font-mono font-medium text-slate-700">{value ?? '-'}{value !== null && '%'}</span></div>
      <div className="mt-1 h-1.5 rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${warn ? 'bg-red-500' : 'bg-brand-500'}`} style={{ width: `${value || 0}%` }} />
      </div>
    </div>
  );
}

export default function TeacherDashboard() {
  const { data, loading, error, reload } = useFetch('/dashboard/teacher');
  if (loading) return <Spinner label="Loading your workspace..." />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const { teacher, subjects, pendingToday, isSunday, totalStudents, attendanceTrend, gradeDistribution, atRisk, atRiskCount, notices } = data;
  const graded = gradeDistribution.filter((g) => g.count);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-brand-700">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Welcome, {teacher.name}</h1>
        <p className="text-sm text-slate-500">{teacher.department} · {teacher.qualification}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={BookOpen} label="Subjects this semester" value={subjects.length} />
        <Kpi icon={Users} label="Students taught" value={totalStudents} tone="text-sky-600 bg-sky-50" />
        <Kpi icon={ClipboardCheck} label={isSunday ? 'Sunday, no classes' : 'Attendance pending today'} value={isSunday ? '-' : pendingToday.length} tone={pendingToday.length ? 'text-amber-600 bg-amber-50' : 'text-emerald-600 bg-emerald-50'} />
        <Kpi icon={AlertTriangle} label="Students at risk" value={atRiskCount} tone="text-red-600 bg-red-50" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Today's to-do" className="lg:col-span-1">
          {pendingToday.length ? (
            <ul className="space-y-2">
              {pendingToday.map((s) => (
                <li key={s._id}>
                  <Link to={`/teacher/attendance?subject=${s._id}`} className="group flex items-center gap-3 rounded-xl border border-dashed border-amber-300 bg-amber-50/50 p-3 hover:border-amber-400 hover:bg-amber-50">
                    <span className="flex size-9 items-center justify-center rounded-lg bg-white font-mono text-xs font-semibold text-amber-700 ring-1 ring-amber-200">{s.code.slice(-3)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-900">{s.name}</span>
                      <span className="text-xs text-slate-500">{s.className} · {s.students} students</span>
                    </span>
                    <ChevronRight className="size-4 text-amber-600 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={CheckCircle2} title={isSunday ? 'No classes today' : 'All caught up'} message="Attendance for every subject is marked." />
          )}
        </Card>

        <Card title="Attendance in my classes (last 14 days)" className="lg:col-span-2">
          {attendanceTrend.length ? (
            <div className="h-64">
              <ResponsiveContainer>
                <LineChart data={attendanceTrend} margin={{ left: -16, right: 8, top: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis domain={[50, 100]} unit="%" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip labelFormatter={shortDate} formatter={(v) => [`${v}%`, 'Attendance']} />
                  <ReferenceLine y={75} stroke="#dc2626" strokeDasharray="4 4" />
                  <Line type="monotone" dataKey="percentage" stroke="var(--brand-600)" strokeWidth={2.5} dot={{ r: 3, fill: 'var(--brand-600)' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState title="No attendance yet" />}
        </Card>
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">My subjects</h2>
          <Link to="/teacher/performance" className="flex items-center gap-1 text-sm font-medium text-brand-700"><TrendingUp className="size-4" aria-hidden /> Class performance</Link>
        </div>
        {subjects.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {subjects.map((s) => (
              <Link key={s._id} to={`/teacher/performance?subject=${s._id}`} className="group rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70 transition-shadow hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-brand-700">{s.code} · Sem {s.semester}</p>
                    <p className="mt-0.5 truncate font-semibold text-slate-900">{s.name}</p>
                    <p className="text-xs text-slate-500">{s.className} · {s.students} students</p>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${s.markedToday ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{s.markedToday ? 'Marked' : 'Pending'}</span>
                </div>
                <div className="mt-4 space-y-2.5">
                  <Meter label="Avg attendance" value={s.avgAttendance} warn={s.avgAttendance !== null && s.avgAttendance < 75} />
                  <Meter label="Avg marks" value={s.avgMarks} />
                  <Meter label="Pass rate" value={s.passRate} warn={s.passRate !== null && s.passRate < 60} />
                </div>
              </Link>
            ))}
          </div>
        ) : <Card><EmptyState icon={BookOpen} title="No subjects assigned" message="Ask the admin to assign subjects to you." /></Card>}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Grades across my subjects">
          {graded.length ? (
            <>
              <div className="h-48">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={graded} dataKey="count" nameKey="grade" innerRadius="55%" outerRadius="90%" paddingAngle={2} stroke="none">
                      {graded.map((g) => <Cell key={g.grade} fill={GRADE_COLORS[g.grade]} />)}
                    </Pie>
                    <Tooltip formatter={(v, n) => [v, `Grade ${n}`]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs text-slate-600">
                {graded.map((g) => <li key={g.grade} className="flex items-center gap-1"><span className="size-2.5 rounded-full" style={{ background: GRADE_COLORS[g.grade] }} />{g.grade} ({g.count})</li>)}
              </ul>
            </>
          ) : <EmptyState title="No marks yet" />}
        </Card>

        <Card title={`Students who need attention (${atRiskCount})`} className="lg:col-span-2" action={<Link to="/teacher/students" className="text-sm font-medium text-brand-700">All students</Link>}>
          {atRisk.length ? (
            <ul className="divide-y divide-slate-100">
              {atRisk.map((s) => (
                <li key={s._id}>
                  <Link to={`/teacher/students/${s._id}`} className="flex items-center gap-3 py-2.5 hover:bg-slate-50">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-900">{s.name}</span>
                      <span className="font-mono text-xs text-slate-500">{s.rollNo} · {s.course} Y{s.year}-{s.section}</span>
                    </span>
                    <span className={`font-mono text-sm font-semibold ${pctTone(s.attendance)}`}>{s.attendance}%</span>
                    {s.fails > 0 && <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">{s.fails} F</span>}
                    <ChevronRight className="size-4 text-slate-400" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          ) : <EmptyState icon={CheckCircle2} title="No students at risk" />}
        </Card>
      </div>

      <Card title="Notices for faculty" action={<Link to="/teacher/notices" className="text-sm font-medium text-brand-700">View all</Link>}>
        <NoticeList notices={notices} compact />
      </Card>
    </div>
  );
}
