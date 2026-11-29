import useFetch from '../../lib/useFetch';
import { ErrorBox, PageHeader, Spinner } from '../../components/ui';
import StudentProfileView from '../../components/StudentProfileView';

export default function MyProfile() {
  const { data, loading, error, reload } = useFetch('/profile/me');
  return (
    <>
      <PageHeader title="My Profile" subtitle="Your details as recorded by the college. Contact the admin office to correct anything." />
      {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : <StudentProfileView data={data} />}
    </>
  );
}
