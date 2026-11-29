import { Mail, Phone, MapPin, Cake, CalendarDays, UserRound, Award, ClipboardCheck, AlertTriangle, BookOpen } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { className, fmtDate, pctTone } from '../lib/format';
import { Badge, Card, EmptyState, StatCard, Th, Td } from './ui';
import { initials } from './layouts/shared';

const axis = { fontSize: 12, fill: '#64748b' };
const monthLabel = (m) => new Date(`${m}-01`).toLocaleDateString('en-IN', { month: 'short' });

export function gradeTone(g) {
  if (g === 'F') return 'red';
  if (g === 'O' || g.startsWith('A')) return 'green';
  return 'amber';
}

export function SemesterTable({ sem }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="bg-slate-50">
          <tr><Th>Code</Th><Th>Subject</Th><Th>Cr</Th><Th>Int</Th><Th>Mid</Th><Th>Final</Th><Th>Total</Th><Th>Grade</Th></tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {sem.marks.map((m) => (
            <tr key={m._id} className="hover:bg-slate-50">
              <Td className="font-mono text-slate-600">{m.subject.code}</Td>
              <Td className="font-medium text-slate-900">{m.subject.name}</Td>
              <Td className="font-mono">{m.subject.credits}</Td>
              <Td className="font-mono">{m.internal}</Td>
              <Td className="font-mono">{m.mid}</Td>
              <Td className="font-mono">{m.final}</Td>
              <Td className="font-mono font-semibold">{m.total}</Td>
              <Td><Badge tone={gradeTone(m.grade)}>{m.grade}</Badge></Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function StudentProfileView({ data }) {
  const { student, attendance, attendanceByMonth, semesters, cgpa } = data;
  const backlogs = semesters.reduce((s, x) => s + x.backlogs, 0);
  const info = [
    [Mail, student.email], [Phone, student.phone], [Cake, fmtDate(student.dob)],
    [MapPin, `${student.address}, ${student.city}, ${student.state}`],
    [UserRound, `${student.guardianName} · ${student.guardianPhone}`], [CalendarDays, `Admitted ${fmtDate(student.admissionDate)}`],
  ];

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="h-20 bg-gradient-to-r from-brand-600 via-brand-500 to-brand-400" />
        <div className="px-5 pb-5">
          <div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="flex size-20 items-center justify-center rounded-2xl border-4 border-white bg-brand-100 text-2xl font-bold text-brand-700 shadow">{initials(student.name)}</div>
            <div className="flex-1">
              <h2 className="text-xl font-bold text-slate-900">{student.name}</h2>
              <p className="text-sm text-slate-500"><span className="font-mono">{student.rollNo}</span> · {className(student.classRoom)} · Semester {student.classRoom.semester} · {student.gender}</p>
            </div>
          </div>
          <ul className="mt-5 grid gap-3 text-sm text-slate-600 sm:grid-cols-2 lg:grid-cols-3">
            {info.map(([Icon, text]) => (
              <li key={text} className="flex items-start gap-2"><Icon className="mt-0.5 size-4 shrink-0 text-brand-500" aria-hidden /> <span className="min-w-0 break-words">{text}</span></li>
            ))}
          </ul>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Award} label="CGPA" value={cgpa.toFixed(2)} sub={`${semesters.length} semester(s)`} />
        <StatCard icon={ClipboardCheck} label="Attendance (this sem)" value={`${attendance.overall}%`} tone={attendance.overall < 75 ? 'red' : 'emerald'} sub={`${attendance.present}/${attendance.total} lectures`} />
        <StatCard icon={BookOpen} label="Current subjects" value={attendance.subjects.length} tone="sky" />
        <StatCard icon={AlertTriangle} label="Backlogs" value={backlogs} tone={backlogs ? 'red' : 'emerald'} sub={backlogs ? 'Subjects with grade F' : 'No backlogs'} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="SGPA by semester">
          {semesters.length ? (
            <div className="h-56">
              <ResponsiveContainer>
                <LineChart data={semesters.map((s) => ({ name: `S${s.semester}`, sgpa: s.sgpa }))} margin={{ left: -20, right: 10, top: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={axis} />
                  <YAxis domain={[0, 10]} tick={axis} />
                  <Tooltip formatter={(v) => [v, 'SGPA']} />
                  <Line type="monotone" dataKey="sgpa" stroke="var(--brand-600)" strokeWidth={2.5} dot={{ r: 4, fill: 'var(--brand-600)' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState title="No results yet" />}
        </Card>
        <Card title="Attendance by month">
          {attendanceByMonth.length ? (
            <div className="h-56">
              <ResponsiveContainer>
                <LineChart data={attendanceByMonth} margin={{ left: -20, right: 10, top: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="month" tickFormatter={monthLabel} tick={axis} />
                  <YAxis domain={[40, 100]} unit="%" tick={axis} />
                  <Tooltip labelFormatter={monthLabel} formatter={(v) => [`${v}%`, 'Attendance']} />
                  <ReferenceLine y={75} stroke="#dc2626" strokeDasharray="4 4" />
                  <Line type="monotone" dataKey="percentage" stroke="#10b981" strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState title="No attendance yet" />}
        </Card>
        <Card title="Subject attendance">
          {attendance.subjects.length ? (
            <div className="h-56">
              <ResponsiveContainer>
                <BarChart data={attendance.subjects} margin={{ left: -20, right: 10, top: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="code" tick={{ ...axis, fontSize: 10 }} />
                  <YAxis domain={[0, 100]} tick={axis} />
                  <Tooltip formatter={(v) => [`${v}%`, 'Attendance']} labelFormatter={(c) => attendance.subjects.find((s) => s.code === c)?.subject} cursor={{ fill: '#f1f5f9' }} />
                  <Bar dataKey="percentage" radius={[6, 6, 0, 0]}>
                    {attendance.subjects.map((s) => <Cell key={s.code} fill={s.percentage < 75 ? '#dc2626' : 'var(--brand-500)'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState title="No subjects" />}
        </Card>
      </div>

      <Card title="Current semester attendance">
        <div className="-m-5 overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50"><tr><Th>Code</Th><Th>Subject</Th><Th>Attended</Th><Th>%</Th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {attendance.subjects.map((s) => (
                <tr key={s.code} className={s.percentage < 75 ? 'bg-red-50/50' : ''}>
                  <Td className="font-mono text-slate-600">{s.code}</Td>
                  <Td className="font-medium text-slate-900">{s.subject}</Td>
                  <Td className="font-mono">{s.present}/{s.total}</Td>
                  <Td className={`font-mono font-semibold ${pctTone(s.percentage)}`}>{s.percentage}%</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {[...semesters].reverse().map((sem) => (
        <Card key={sem.semester} title={`Semester ${sem.semester}`} action={<span className="text-sm text-slate-500">SGPA <b className="font-mono text-slate-900">{sem.sgpa}</b> · {sem.credits} credits</span>}>
          <div className="-m-5"><SemesterTable sem={sem} /></div>
        </Card>
      ))}
    </div>
  );
}
