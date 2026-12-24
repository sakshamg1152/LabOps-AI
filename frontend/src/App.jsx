import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import { getDashboardPathByRole } from './utils/rolePaths';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Register from './pages/Register';
import CheckEmail from './pages/CheckEmail';
import VerifyEmail from './pages/VerifyEmail';
import EquipmentScan from './pages/EquipmentScan';
import AdminDashboard from './pages/AdminDashboard';
import StudentDashboard from './pages/StudentDashboard';
import FacultyDashboard from './pages/FacultyDashboard';
import LabAssistantDashboard from './pages/LabAssistantDashboard';
import TechnicianDashboard from './pages/TechnicianDashboard';

const ALL_AUTHENTICATED_ROLES = [
  'administrator',
  'student',
  'faculty',
  'lab_assistant',
  'technician',
];

function DashboardRedirect() {
  const { membership } = useAuth();
  const targetPath = getDashboardPathByRole(membership?.role);

  if (!targetPath) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={targetPath} replace />;
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/check-email" element={<CheckEmail />} />
            <Route path="/verify-email" element={<VerifyEmail />} />

            {/* Dedicated Equipment QR Scan Route (All Authenticated Roles) */}
            <Route element={<ProtectedRoute allowedRoles={ALL_AUTHENTICATED_ROLES} />}>
              <Route path="/equipment/scan/:qrToken" element={<EquipmentScan />} />
            </Route>

            {/* Generic Dashboard Redirect */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardRedirect />
                </ProtectedRoute>
              }
            />

            {/* Role-Specific Protected Dashboard Routes */}
            <Route element={<ProtectedRoute allowedRoles={['administrator']} />}>
              <Route path="/dashboard/admin" element={<AdminDashboard />} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={['student']} />}>
              <Route path="/dashboard/student" element={<StudentDashboard />} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={['faculty']} />}>
              <Route path="/dashboard/faculty" element={<FacultyDashboard />} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={['lab_assistant']} />}>
              <Route path="/dashboard/lab-assistant" element={<LabAssistantDashboard />} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={['technician']} />}>
              <Route path="/dashboard/technician" element={<TechnicianDashboard />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  );
}

export default App;
