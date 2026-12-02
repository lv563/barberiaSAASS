import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { SuperAdminAuthProvider } from "./context/SuperAdminAuthContext";
import { ProtectedRoute } from "./components/admin/ProtectedRoute";
import { SuperAdminProtectedRoute } from "./components/admin/SuperAdminProtectedRoute";
import { LandingPage } from "./pages/public/LandingPage";
import { BookingPage } from "./pages/public/BookingPage";
import { LoginPage } from "./pages/admin/LoginPage";
import { RegisterPage } from "./pages/admin/RegisterPage";
import { DashboardPage } from "./pages/admin/DashboardPage";
import { AppointmentsPage } from "./pages/admin/AppointmentsPage";
import { ClientsPage } from "./pages/admin/ClientsPage";
import { SchedulePage } from "./pages/admin/SchedulePage";
import { SettingsPage } from "./pages/admin/SettingsPage";
import { SuperAdminLoginPage } from "./pages/superadmin/SuperAdminLoginPage";
import { SuperAdminDashboardPage } from "./pages/superadmin/SuperAdminDashboardPage";

export default function App() {
  return (
    <AuthProvider>
      <SuperAdminAuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/registro" element={<RegisterPage />} />
          <Route path="/b/:slug" element={<BookingPage />} />

          <Route path="/admin/login" element={<LoginPage />} />
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/appointments"
            element={
              <ProtectedRoute>
                <AppointmentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/clients"
            element={
              <ProtectedRoute>
                <ClientsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/schedule"
            element={
              <ProtectedRoute>
                <SchedulePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <ProtectedRoute>
                <SettingsPage />
              </ProtectedRoute>
            }
          />

          <Route path="/super-admin/login" element={<SuperAdminLoginPage />} />
          <Route
            path="/super-admin/dashboard"
            element={
              <SuperAdminProtectedRoute>
                <SuperAdminDashboardPage />
              </SuperAdminProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </SuperAdminAuthProvider>
    </AuthProvider>
  );
}
