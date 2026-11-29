import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import AdminLayout from './components/layouts/AdminLayout';
import TeacherLayout from './components/layouts/TeacherLayout';
import StudentLayout from './components/layouts/StudentLayout';
import ParentLayout from './components/layouts/ParentLayout';
import ParentOverview from './pages/parent/Overview';
import ParentAttendance from './pages/parent/Attendance';
import { Spinner } from './components/ui';
import Login from './pages/Login';
import Notices from './pages/Notices';
import Account from './pages/Account';
import StudentProfilePage from './pages/StudentProfilePage';
import AdminDashboard from './pages/admin/Dashboard';
import Students from './pages/admin/Students';
import Teachers from './pages/admin/Teachers';
import Classes from './pages/admin/Classes';
import Reports from './pages/admin/Reports';
import ManageNotices from './pages/admin/ManageNotices';
import TeacherDashboard from './pages/teacher/Dashboard';
import MarkAttendance from './pages/teacher/MarkAttendance';
import AttendanceRegister from './pages/teacher/AttendanceRegister';
import EnterMarks from './pages/teacher/EnterMarks';
import ClassPerformance from './pages/teacher/ClassPerformance';
import MyStudents from './pages/teacher/MyStudents';
import StudentDashboard from './pages/student/Dashboard';
import MyAttendance from './pages/student/MyAttendance';
import Results from './pages/student/Results';
import MyProfile from './pages/student/MyProfile';

const LAYOUTS = { admin: AdminLayout, teacher: TeacherLayout, student: StudentLayout, parent: ParentLayout };

function Protected({ role }) {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={`/${user.role}`} replace />;
  if (user.mustChangePassword && pathname !== `/${role}/account`) return <Navigate to={`/${role}/account`} replace />;
  const Layout = LAYOUTS[role];
  return <Layout />;
}

function Home() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  return <Navigate to={user ? `/${user.role}` : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/admin" element={<Protected role="admin" />}>
        <Route index element={<AdminDashboard />} />
        <Route path="students" element={<Students />} />
        <Route path="students/:id" element={<StudentProfilePage />} />
        <Route path="teachers" element={<Teachers />} />
        <Route path="classes" element={<Classes />} />
        <Route path="reports" element={<Reports />} />
        <Route path="notices" element={<ManageNotices />} />
        <Route path="account" element={<Account />} />
      </Route>
      <Route path="/teacher" element={<Protected role="teacher" />}>
        <Route index element={<TeacherDashboard />} />
        <Route path="attendance" element={<MarkAttendance />} />
        <Route path="register" element={<AttendanceRegister />} />
        <Route path="marks" element={<EnterMarks />} />
        <Route path="performance" element={<ClassPerformance />} />
        <Route path="students" element={<MyStudents />} />
        <Route path="students/:id" element={<StudentProfilePage />} />
        <Route path="notices" element={<Notices />} />
        <Route path="account" element={<Account />} />
      </Route>
      <Route path="/student" element={<Protected role="student" />}>
        <Route index element={<StudentDashboard />} />
        <Route path="attendance" element={<MyAttendance />} />
        <Route path="results" element={<Results />} />
        <Route path="profile" element={<MyProfile />} />
        <Route path="notices" element={<Notices />} />
        <Route path="account" element={<Account />} />
      </Route>
      <Route path="/parent" element={<Protected role="parent" />}>
        <Route index element={<ParentOverview />} />
        <Route path="attendance" element={<ParentAttendance />} />
        <Route path="notices" element={<Notices />} />
        <Route path="account" element={<Account />} />
      </Route>
      <Route path="*" element={<Home />} />
    </Routes>
  );
}
