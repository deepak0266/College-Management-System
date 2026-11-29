import { useOutletContext } from 'react-router-dom';
import useFetch from '../../lib/useFetch';
import { fmtDate } from '../../lib/format';
import { Card, PageHeader, Spinner } from '../../components/ui';
import { MonthCalendar } from '../student/MyAttendance';
import { NoChild } from './Overview';

function RecentAbsences({ id }) {
  const { data, loading } = useFetch(`/parent/children/${id}/absences`);
  return (
    <Card title="Recent absences">
      {loading ? <Spinner /> : !data?.length ? <p className="text-sm text-slate-500">No absences recorded.</p> : (
        <ul className="divide-y divide-slate-100">
          {data.map((a) => (
            <li key={a._id} className="flex items-center justify-between py-2.5 text-sm">
              <span className="font-medium text-slate-800">{a.subject}</span>
              <span className="font-mono text-slate-500">{fmtDate(a.date)} · P{a.period}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function Attendance() {
  const { child } = useOutletContext();
  if (!child) return <NoChild />;
  return (
    <div className="space-y-6" key={child._id}>
      <PageHeader title={`${child.name.split(' ')[0]}'s attendance`} subtitle="Day-by-day record. Minimum 75% is required in every subject." />
      <MonthCalendar url={`/parent/children/${child._id}/attendance-log`} />
      <RecentAbsences id={child._id} />
    </div>
  );
}
