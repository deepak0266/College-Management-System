import { useMemo, useState } from 'react';
import { ClipboardCheck, ChevronLeft, ChevronRight } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import useFetch from '../../lib/useFetch';
import { pctTone } from '../../lib/format';
import { Badge, Card, EmptyState, ErrorBox, IconButton, PageHeader, ProgressBar, Spinner, Th, Td } from '../../components/ui';

const thisMonth = () => new Date().toISOString().slice(0, 7);
function shiftMonth(month, by) {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return d.toISOString().slice(0, 7);
}

export function MonthCalendar({ url = '/attendance/me/log' }) {
  const [month, setMonth] = useState(thisMonth());
  const [picked, setPicked] = useState(null);
  const { data, loading, error } = useFetch(url, { month });

  const byDay = useMemo(() => {
    const map = {};
    (data || []).forEach((r) => (map[r.date.slice(0, 10)] ||= []).push(r));
    return map;
  }, [data]);

  const [y, m] = month.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const offset = (first.getUTCDay() + 6) % 7;
  const cells = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)];
  const label = first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });

  return (
    <Card
      title="Day-wise attendance"
      action={
        <div className="flex items-center gap-1">
          <IconButton label="Previous month" onClick={() => { setMonth(shiftMonth(month, -1)); setPicked(null); }}><ChevronLeft className="size-4" /></IconButton>
          <span className="w-36 text-center text-sm font-medium text-slate-700">{label}</span>
          <IconButton label="Next month" disabled={month >= thisMonth()} onClick={() => { setMonth(shiftMonth(month, 1)); setPicked(null); }}><ChevronRight className="size-4" /></IconButton>
        </div>
      }
    >
      {loading ? <Spinner /> : error ? <ErrorBox message={error} /> : (
        <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
          <div>
            <div className="mb-2 grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-slate-400">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d}>{d}</span>)}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {cells.map((day, i) => {
                if (!day) return <span key={`e${i}`} />;
                const recs = byDay[day] || [];
                const absent = recs.filter((r) => r.status === 'absent').length;
                const tone = !recs.length ? 'bg-slate-50 text-slate-400' : absent === recs.length ? 'bg-red-500 text-white' : absent ? 'bg-amber-400 text-white' : 'bg-emerald-500 text-white';
                return (
                  <button
                    key={day}
                    disabled={!recs.length}
                    onClick={() => setPicked(day)}
                    aria-label={`${day}: ${recs.length ? `${recs.length - absent} present, ${absent} absent` : 'no classes'}`}
                    className={`flex aspect-square items-center justify-center rounded-lg text-sm font-medium transition-transform enabled:hover:scale-105 ${tone} ${picked === day ? 'ring-2 ring-brand-500 ring-offset-2' : ''}`}
                  >
                    {Number(day.slice(8))}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-600">
              <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-emerald-500" /> All present</span>
              <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-amber-400" /> Partly absent</span>
              <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-red-500" /> Absent</span>
              <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-slate-100" /> No class</span>
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            {picked ? (
              <>
                <p className="mb-3 font-medium text-slate-900">{new Date(picked).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' })}</p>
                <ul className="space-y-2">
                  {byDay[picked].map((r) => (
                    <li key={`${r.code}-${r.period}`} className="flex items-center justify-between gap-2 rounded-lg bg-white p-2.5 text-sm">
                      <span className="min-w-0"><span className="block truncate text-slate-800">{r.subject}</span><span className="text-xs text-slate-500">Lecture {r.period}</span></span>
                      <Badge tone={r.status === 'present' ? 'green' : 'red'}>{r.status === 'present' ? 'Present' : 'Absent'}</Badge>
                    </li>
                  ))}
                </ul>
              </>
            ) : <p className="text-sm text-slate-500">Tap a day to see each lecture.</p>}
          </div>
        </div>
      )}
    </Card>
  );
}

export default function MyAttendance() {
  const { data, loading, error, reload } = useFetch('/attendance/me');
  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data.subjects.length) return <EmptyState icon={ClipboardCheck} title="No attendance recorded yet" />;

  return (
    <div className="space-y-6">
      <PageHeader title="My Attendance" subtitle="Current semester. Minimum 75% is required in every subject." />
      <div className="grid gap-6 lg:grid-cols-5">
        <Card title="Overall" className="lg:col-span-2">
          <p className={`text-4xl font-semibold tabular-nums ${pctTone(data.overall)}`}>{data.overall}%</p>
          <p className="mt-1 text-sm text-slate-500">{data.present} of {data.total} lectures attended</p>
          <div className="mt-4"><ProgressBar value={data.overall} /></div>
          <p className="mt-4 text-sm text-slate-600">
            {data.overall < 75 ? <span className="font-medium text-red-600">Below 75%. Attend all upcoming lectures to recover.</span> : 'You are meeting the attendance requirement.'}
          </p>
        </Card>
        <Card title="Subject-wise" className="lg:col-span-3">
          <div className="h-60">
            <ResponsiveContainer>
              <BarChart data={data.subjects} margin={{ left: -16, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="code" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip formatter={(v) => [`${v}%`, 'Attendance']} labelFormatter={(c) => data.subjects.find((s) => s.code === c)?.subject} cursor={{ fill: '#f1f5f9' }} />
                <ReferenceLine y={75} stroke="#dc2626" strokeDasharray="4 4" />
                <Bar dataKey="percentage" radius={[6, 6, 0, 0]}>
                  {data.subjects.map((s) => <Cell key={s.code} fill={s.percentage < 75 ? '#dc2626' : 'var(--brand-500)'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <MonthCalendar />

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full">
          <thead className="bg-slate-50"><tr><Th>Code</Th><Th>Subject</Th><Th>Attended</Th><Th>Percentage</Th><Th>Status</Th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {data.subjects.map((s) => (
              <tr key={s.code} className={s.percentage < 75 ? 'bg-red-50/50' : ''}>
                <Td className="font-mono text-slate-600">{s.code}</Td>
                <Td className="font-medium text-slate-900">{s.subject}</Td>
                <Td className="font-mono">{s.present}/{s.total}</Td>
                <Td className={`font-mono font-semibold ${pctTone(s.percentage)}`}>{s.percentage}%</Td>
                <Td><Badge tone={s.percentage < 75 ? 'red' : 'green'}>{s.percentage < 75 ? 'Shortage' : 'OK'}</Badge></Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
