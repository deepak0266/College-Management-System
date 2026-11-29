import { Megaphone } from 'lucide-react';
import useFetch from '../lib/useFetch';
import { fmtDate } from '../lib/format';
import { EmptyState, ErrorBox, PageHeader, Spinner } from '../components/ui';

export function NoticeList({ notices, compact, actions }) {
  if (!notices.length) return <EmptyState icon={Megaphone} title="No notices yet" message="New announcements from the college will appear here." />;
  return (
    <ul className="divide-y divide-slate-100">
      {notices.map((n, i) => (
        <li key={n._id} className="flex gap-4 py-4 first:pt-0 last:pb-0">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Megaphone className="size-5" aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-medium text-slate-900">{n.title}</h3>
              {n.audience && n.audience !== 'all' && (
                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
                  {n.audience === 'class' && n.classRoom ? `${n.classRoom.course} Y${n.classRoom.year}-${n.classRoom.section}` : n.audience === 'teachers' ? 'Teachers' : 'Students'}
                </span>
              )}
              {i === 0 && !compact && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">Latest</span>}
            </div>
            <p className={`mt-1 text-sm text-slate-600 ${compact ? 'line-clamp-2' : ''}`}>{n.content}</p>
            <p className="mt-1.5 text-xs text-slate-400">{fmtDate(n.createdAt)}</p>
          </div>
          {actions?.(n)}
        </li>
      ))}
    </ul>
  );
}

export default function Notices() {
  const { data, loading, error, reload } = useFetch('/notices');
  return (
    <>
      <PageHeader title="Notices" subtitle="Announcements from the college, newest first." />
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : <NoticeList notices={data} />}
      </div>
    </>
  );
}
