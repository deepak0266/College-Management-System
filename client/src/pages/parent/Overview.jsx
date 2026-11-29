import { useOutletContext } from 'react-router-dom';
import { Users } from 'lucide-react';
import useFetch from '../../lib/useFetch';
import { EmptyState, ErrorBox, PageHeader, Spinner } from '../../components/ui';
import StudentProfileView from '../../components/StudentProfileView';

export function NoChild() {
  return <EmptyState icon={Users} title="No student linked" message="Ask the college office to link your child to this account." />;
}

function ChildProfile({ id }) {
  const { data, loading, error, reload } = useFetch(`/parent/children/${id}`);
  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  return <StudentProfileView data={data} />;
}

export default function Overview() {
  const { child } = useOutletContext();
  return (
    <>
      <PageHeader title={child ? child.name : 'Overview'} subtitle="Attendance, results and details as recorded by the college. Read-only." />
      {child ? <ChildProfile key={child._id} id={child._id} /> : <NoChild />}
    </>
  );
}
