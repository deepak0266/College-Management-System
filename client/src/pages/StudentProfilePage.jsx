import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import useFetch from '../lib/useFetch';
import { useAuth } from '../context/AuthContext';
import { ErrorBox, PageHeader, Spinner } from '../components/ui';
import StudentProfileView from '../components/StudentProfileView';

export default function StudentProfilePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(`/profile/student/${id}`);

  return (
    <>
      <Link to={`/${user.role}/students`} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-brand-700">
        <ArrowLeft className="size-4" aria-hidden /> Back to students
      </Link>
      <PageHeader title="Student profile" subtitle="Attendance, results and contact details." />
      {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : <StudentProfileView data={data} />}
    </>
  );
}
