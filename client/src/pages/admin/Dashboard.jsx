import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, ArrowUpRight } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import useFetch from '../../lib/useFetch';
import { fmtDate } from '../../lib/format';
import { Card, EmptyState, ErrorBox, Spinner, Th, Td } from '../../components/ui';

const shortDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
const axis = { fontSize: 11, fill: '#64748b' };
const COURSE_COLORS = ['#2f5583', '#5f88b6', '#8eaed0', '#b9cde3', '#64748b', '#cbd5e1'];

function Stat({ label, value, sub, warn }) {
  return (
    <div className="px-5 py-4">
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums ${warn ? 'text-red-700' : 'text-slate-900'}`}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

export default function AdminDashboard() {
  const { data, loading, error, reload } = useFetch('/dashboard/admin');
  if (loading) return <Spinner label="Loading dashboard..." />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const { totals, attendanceTrend, gradeDistribution, classAttendance, courseDistribution, genderSplit, lowAttendance, lowAttendanceCount, notices } = data;
  const totalGenders = genderSplit.reduce((s, g) => s + g.count, 0) || 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
        <Link to="/admin/reports" className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700">Detailed reports <ArrowUpRight className="size-4" aria-hidden /></Link>
      </div>

      <div className="grid grid-cols-2 divide-slate-200 rounded-xl border border-slate-200 sm:grid-cols-3 sm:divide-x xl:grid-cols-5">
        <Stat label="Students" value={totals.students} />
        <Stat label="Teachers" value={totals.teachers} />
        <Stat label="Classes" value={totals.classes} sub={`${totals.subjects} subjects running`} />
        <Stat label="Avg attendance" value={`${totals.avgAttendance}%`} sub="Current semester" />
        <Stat label="Below 75%" value={lowAttendanceCount} sub={`${((lowAttendanceCount / (totals.students || 1)) * 100).toFixed(1)}% of students`} warn={lowAttendanceCount > 0} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Daily attendance (last 30 working days)" className="lg:col-span-2">
          {attendanceTrend.length ? (
            <div className="h-72">
              <ResponsiveContainer>
                <AreaChart data={attendanceTrend} margin={{ left: -16, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={shortDate} tick={axis} minTickGap={20} />
                  <YAxis domain={[60, 100]} unit="%" tick={axis} />
                  <Tooltip labelFormatter={shortDate} formatter={(v) => [`${v}%`, 'Attendance']} />
                  <ReferenceLine y={75} stroke="#dc2626" strokeDasharray="4 4" />
                  <Area type="monotone" dataKey="percentage" stroke="var(--brand-600)" strokeWidth={2} fill="var(--brand-50)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState title="No attendance yet" />}
        </Card>

        <Card title="Students by course">
          <div className="h-48">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={courseDistribution} dataKey="count" nameKey="course" innerRadius="55%" outerRadius="90%" paddingAngle={2} stroke="none">
                  {courseDistribution.map((c, i) => <Cell key={c.course} fill={COURSE_COLORS[i % COURSE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v, n) => [v, n]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
            {courseDistribution.map((c, i) => (
              <li key={c.course} className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: COURSE_COLORS[i % COURSE_COLORS.length] }} />{c.course} <span className="ml-auto text-slate-500 tabular-nums">{c.count}</span></li>
            ))}
          </ul>
          <div className="mt-4 border-t border-slate-100 pt-4">
            <p className="mb-2 text-xs font-medium text-slate-500">Gender ratio</p>
            <div className="flex h-2.5 overflow-hidden rounded-full">
              {genderSplit.map((g) => <div key={g.gender} className={g.gender === 'Male' ? 'bg-brand-600' : g.gender === 'Female' ? 'bg-brand-300' : 'bg-slate-300'} style={{ width: `${(g.count / totalGenders) * 100}%` }} title={`${g.gender}: ${g.count}`} />)}
            </div>
            <div className="mt-1.5 flex justify-between text-xs text-slate-500">
              {genderSplit.map((g) => <span key={g.gender}>{g.gender} {Math.round((g.count / totalGenders) * 100)}%</span>)}
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Average attendance by class">
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={classAttendance} layout="vertical" margin={{ left: 10, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} unit="%" tick={axis} />
                <YAxis type="category" dataKey="name" width={86} tick={axis} />
                <Tooltip formatter={(v) => [`${v}%`, 'Attendance']} cursor={{ fill: '#f1f5f9' }} />
                <ReferenceLine x={75} stroke="#dc2626" strokeDasharray="4 4" />
                <Bar dataKey="percentage" radius={[0, 3, 3, 0]}>
                  {classAttendance.map((c) => <Cell key={c.name} fill={c.percentage < 75 ? '#b91c1c' : c.percentage < 80 ? '#d97706' : 'var(--brand-500)'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card title="Grade distribution (current semester)">
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={gradeDistribution} margin={{ left: -16, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="grade" tick={axis} />
                <YAxis tick={axis} allowDecimals={false} />
                <Tooltip formatter={(v) => [v, 'Results']} cursor={{ fill: '#f1f5f9' }} />
                <Bar dataKey="count" radius={[3, 3, 0, 0]}>
                  {gradeDistribution.map((g) => <Cell key={g.grade} fill={g.grade === 'F' ? '#b91c1c' : 'var(--brand-500)'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title={`Lowest attendance (${lowAttendanceCount} below 75%)`} className="lg:col-span-2" action={<Link to="/admin/reports" className="text-sm font-medium text-brand-600">Full report</Link>}>
          {lowAttendance.length ? (
            <div className="-m-5 overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50"><tr><Th>Roll No</Th><Th>Name</Th><Th>Class</Th><Th className="text-right">Attendance</Th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {lowAttendance.map((s) => (
                    <tr key={s._id} className="hover:bg-slate-50">
                      <Td className="text-slate-600 tabular-nums">{s.rollNo}</Td>
                      <Td><Link to={`/admin/students/${s._id}`} className="font-medium text-slate-900 hover:text-brand-600">{s.name}</Link></Td>
                      <Td className="text-slate-600">{s.course} Y{s.year}-{s.section}</Td>
                      <Td className="text-right font-semibold text-red-700 tabular-nums">{s.percentage}%</Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <EmptyState icon={CheckCircle2} title="Everyone is above 75%" />}
        </Card>
        <Card title="Recent notices" action={<Link to="/admin/notices" className="text-sm font-medium text-brand-600">Manage</Link>}>
          {notices.length ? (
            <ul className="space-y-3">
              {notices.map((n) => (
                <li key={n._id} className="border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                  <p className="line-clamp-1 text-sm font-medium text-slate-900">{n.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{fmtDate(n.createdAt)} · {{ all: 'Everyone', teachers: 'Teachers', students: 'Students', class: 'One class' }[n.audience] || n.audience}</p>
                </li>
              ))}
            </ul>
          ) : <EmptyState icon={BookOpen} title="No notices" />}
        </Card>
      </div>
    </div>
  );
}
