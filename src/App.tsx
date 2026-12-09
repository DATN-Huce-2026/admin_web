import { Navigate, Route, Routes } from "react-router-dom";

import { AdminLayout } from "./components/AdminLayout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { ExercisesPage } from "./pages/ExercisesPage";
import { LoginPage } from "./pages/LoginPage";
import { PatientDetailPage } from "./pages/PatientDetailPage";
import { PatientsPage } from "./pages/PatientsPage";
import { ReviewsPage } from "./pages/ReviewsPage";
import { UsersPage } from "./pages/UsersPage";
import { useAuth } from "./contexts/AuthContext";

function DashboardHome() {
  const { user } = useAuth();
  return <Navigate to={user?.role === "doctor" ? "/patients" : "/users"} replace />;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute allowedRoles={["admin", "doctor"]} />}>
        <Route element={<AdminLayout />}>
          <Route index element={<DashboardHome />} />
          <Route path="patients" element={<PatientsPage />} />
          <Route path="patients/:patientId" element={<PatientDetailPage />} />
          <Route path="reviews" element={<ReviewsPage />} />
          <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route path="users" element={<UsersPage />} />
            <Route path="exercises" element={<ExercisesPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/users" replace />} />
    </Routes>
  );
}

