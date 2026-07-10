import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { useContext } from "react";
import AuthContext from "./core/context/AuthContext";
import AuthGuard from "./core/guards/AuthGuard";
import StatusGuard from "./core/guards/StatusGuard";
import NavBar from "./components/NavBar";

// Pages
import LoginPage from "./features/auth/pages/LoginPage";
import OnboardingPage from "./features/auth/pages/OnboardingPage";
import CyclesDashboardPage from "./features/cycles/pages/CyclesDashboardPage";
import SchedulesListPage from "./features/schedules/pages/SchedulesListPage";
import ScheduleDetailPage from "./features/schedules/pages/ScheduleDetailPage";
import SandboxPage from "./features/sandbox/pages/SandboxPage";

const App = () => {
  const { user } = useContext(AuthContext);

  return (
    <Router>
      <NavBar />
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/schedule" element={<SandboxPage />} />

        {/* Onboarding Route - Only for authenticated users without group assignment */}
        <Route
          path="/onboarding"
          element={
            <AuthGuard>
              <OnboardingPage />
            </AuthGuard>
          }
        />

        {/* Protected Routes - Require approval */}
        <Route
          path="/cycles"
          element={
            <AuthGuard>
              <StatusGuard>
                <CyclesDashboardPage />
              </StatusGuard>
            </AuthGuard>
          }
        />

        <Route
          path="/cycles/:cycleId/schedules"
          element={
            <AuthGuard>
              <StatusGuard>
                <SchedulesListPage />
              </StatusGuard>
            </AuthGuard>
          }
        />

        <Route
          path="/cycles/:cycleId/schedules/:scheduleId"
          element={
            <AuthGuard>
              <StatusGuard>
                <ScheduleDetailPage />
              </StatusGuard>
            </AuthGuard>
          }
        />

        {/* Root redirect */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
};

export default App;
