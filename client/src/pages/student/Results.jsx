import { useState } from 'react';
import { Award, Download, TrendingUp, BookCheck, AlertTriangle } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import useFetch from '../../lib/useFetch';
import { downloadReportCard } from '../../lib/reportCard';
import { useToast } from '../../context/ToastContext';
import { Button, Card, EmptyState, ErrorBox, PageHeader, Spinner, StatCard } from '../../components/ui';
import { SemesterTable } from '../../components/StudentProfileView';

export default function Results() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/profile/me');
  const [active, setActive] = useState(null);
  const [busy, setBusy] = useState(false);

  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const { semesters, cgpa, student } = data;
  if (!semesters.length) return <EmptyState icon={Award} title="No results published yet" />;

  const sem = semesters.find((s) => s.semester === active) || semesters.at(-1);
  const credits = semesters.reduce((s, x) => s + x.credits, 0);
  const backlogs = semesters.reduce((s, x) => s + x.backlogs, 0);

  async function download() {
    setBusy(true);
    try {
      await downloadReportCard(student, sem, cgpa);
    } catch {
      toast.error('Could not create the PDF. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Results" subtitle="Semester-wise marks, SGPA and CGPA." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Award} label="CGPA" value={cgpa.toFixed(2)} />
        <StatCard icon={TrendingUp} label={`SGPA (Sem ${sem.semester})`} value={sem.sgpa.toFixed(2)} tone="sky" />
        <StatCard icon={BookCheck} label="Credits earned" value={credits} tone="emerald" />
        <StatCard icon={AlertTriangle} label="Backlogs" value={backlogs} tone={backlogs ? 'red' : 'emerald'} />
      </div>

      {semesters.length > 1 && (
        <Card title="SGPA per semester">
          <div className="h-52">
            <ResponsiveContainer>
              <BarChart data={semesters.map((s) => ({ name: `Sem ${s.semester}`, sgpa: s.sgpa, semester: s.semester }))} margin={{ left: -20, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis domain={[0, 10]} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip formatter={(v) => [v, 'SGPA']} cursor={{ fill: '#f1f5f9' }} />
                <Bar dataKey="sgpa" fill="var(--brand-500)" radius={[6, 6, 0, 0]} onClick={(d) => setActive(d.semester)} className="cursor-pointer" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Semesters">
            {semesters.map((s) => (
              <button
                key={s.semester}
                role="tab"
                aria-selected={s.semester === sem.semester}
                onClick={() => setActive(s.semester)}
                className={`min-h-9 rounded-full px-4 text-sm font-medium transition-colors ${s.semester === sem.semester ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-brand-50 hover:text-brand-700'}`}
              >
                Sem {s.semester}
              </button>
            ))}
          </div>
          <Button onClick={download} loading={busy}><Download className="size-4" /> Report card (Sem {sem.semester})</Button>
        </div>
        <SemesterTable sem={sem} />
        <div className="flex flex-wrap gap-x-6 gap-y-1 border-t border-slate-100 px-4 py-3 text-sm text-slate-600">
          <span>Total <b className="font-mono text-slate-900">{sem.total}/{sem.outOf}</b></span>
          <span>Average <b className="font-mono text-slate-900">{sem.percentage}%</b></span>
          <span>SGPA <b className="font-mono text-slate-900">{sem.sgpa}</b></span>
          <span className={sem.backlogs ? 'font-medium text-red-600' : 'text-emerald-600'}>{sem.backlogs ? `${sem.backlogs} backlog(s)` : 'All cleared'}</span>
        </div>
      </section>
    </div>
  );
}
