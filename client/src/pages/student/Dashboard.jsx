import { Link } from 'react-router-dom';
import { AlertTriangle, CalendarX2, ArrowRight, Sparkles } from 'lucide-react';
import {
  Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis, Legend,
} from 'recharts';
import useFetch from '../../lib/useFetch';
import { className, fmtDate } from '../../lib/format';
import { Badge, Card, EmptyState, ErrorBox, Spinner } from '../../components/ui';
import { gradeTone } from '../../components/StudentProfileView';
import { NoticeList } from '../Notices';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export default function StudentDashboard() {
  const { data, loading, error, reload } = useFetch('/dashboard/student');
  if (loading) return <Spinner label="Loading your dashboard..." />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const { student, attendance, cgpa, sgpaTrend, currentMarks, subjectSnapshot, recentAbsences, notices } = data;
  const low = attendance.overall < 75;
  const ring = [{ value: attendance.overall }, { value: 100 - attendance.overall }];
  // Lectures needed in a row to get back to 75%: (present + x) / (total + x) >= 0.75
  const needed = low ? Math.ceil((0.75 * attendance.total - attendance.present) / 0.25) : 0;

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand-600 to-fuchsia-600 p-6 text-white shadow-lg sm:p-8">
        <div className="absolute -top-16 -right-16 size-64 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="flex items-center gap-1.5 text-sm text-brand-100"><Sparkles className="size-4" aria-hidden /> {greeting()}</p>
            <h1 className="mt-1 text-3xl font-bold">{student.name}</h1>
            <p className="mt-1 text-brand-100"><span className="font-mono">{student.rollNo}</span> · {className(student.classRoom)} · Semester {student.classRoom.semester}</p>
          </div>
          <div className="flex gap-4">
            <div className="rounded-2xl bg-white/15 px-5 py-4 text-center backdrop-blur">
              <p className="text-xs text-brand-100 uppercase">CGPA</p>
              <p className="font-mono text-3xl font-semibold">{cgpa.toFixed(2)}</p>
            </div>
            <div className="relative size-24 rounded-2xl bg-white/15 backdrop-blur">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={ring} dataKey="value" innerRadius="70%" outerRadius="88%" startAngle={90} endAngle={-270} stroke="none">
                    <Cell fill={low ? '#fca5a5' : '#ffffff'} />
                    <Cell fill="rgba(255,255,255,0.2)" />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-lg font-semibold">{Math.round(attendance.overall)}%</span>
                <span className="text-[10px] text-brand-100">attendance</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {low && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
          <p>Your attendance is below 75%. Attend the next <b>{needed}</b> lectures without a break to get back to 75%.</p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <Card title="Marks vs attendance by subject" className="lg:col-span-3">
          {subjectSnapshot.length ? (
            <div className="h-72">
              <ResponsiveContainer>
                <RadarChart data={subjectSnapshot} outerRadius="72%">
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis dataKey="code" tick={{ fontSize: 11, fill: '#475569' }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar name="Marks" dataKey="marks" stroke="var(--brand-600)" fill="var(--brand-500)" fillOpacity={0.35} />
                  <Radar name="Attendance %" dataKey="attendance" stroke="#10b981" fill="#10b981" fillOpacity={0.15} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState title="No subjects yet" />}
        </Card>
        <Card title="SGPA journey" className="lg:col-span-2">
          {sgpaTrend.length ? (
            <div className="h-72">
              <ResponsiveContainer>
                <AreaChart data={sgpaTrend} margin={{ left: -20, right: 10, top: 10 }}>
                  <defs>
                    <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--brand-500)" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="var(--brand-500)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="semester" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis domain={[0, 10]} tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip formatter={(v) => [v, 'SGPA']} />
                  <Area type="monotone" dataKey="sgpa" stroke="var(--brand-600)" strokeWidth={2.5} fill="url(#sg)" dot={{ r: 4, fill: 'var(--brand-600)' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState title="No results yet" />}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="This semester's marks" action={<Link to="/student/results" className="text-sm font-medium text-brand-600">All results</Link>}>
          {currentMarks.length ? (
            <ul className="space-y-3">
              {currentMarks.map((m) => (
                <li key={m._id}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                    <span className="truncate text-slate-700">{m.subject.name}</span>
                    <span className="flex items-center gap-2"><span className="font-mono text-slate-500">{m.total}</span><Badge tone={gradeTone(m.grade)}>{m.grade}</Badge></span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-500" style={{ width: `${m.total}%` }} /></div>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="Marks not published yet" />}
        </Card>
        <Card title="Recent absences" action={<Link to="/student/attendance" className="text-sm font-medium text-brand-600">Calendar</Link>}>
          {recentAbsences.length ? (
            <ol className="relative space-y-4 border-l border-slate-200 pl-5">
              {recentAbsences.map((a) => (
                <li key={a._id} className="relative">
                  <span className="absolute top-1 -left-[1.6rem] flex size-3 rounded-full bg-red-400 ring-4 ring-white" />
                  <p className="text-sm font-medium text-slate-900">{a.subject}</p>
                  <p className="text-xs text-slate-500">{fmtDate(a.date)} · Lecture {a.period}</p>
                </li>
              ))}
            </ol>
          ) : <EmptyState icon={CalendarX2} title="No absences" message="Perfect record so far." />}
        </Card>
        <Card title="For you" action={<Link to="/student/notices" className="flex items-center gap-1 text-sm font-medium text-brand-600">All <ArrowRight className="size-3.5" aria-hidden /></Link>}>
          <NoticeList notices={notices} compact />
        </Card>
      </div>
    </div>
  );
}
