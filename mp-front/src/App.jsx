import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { use, useEffect, useState } from "react";
import AuthGuard from "./core/guards/AuthGuard";
import StatusGuard from "./core/guards/StatusGuard";
import NavBar from "./components/NavBar";
import AuthContext from "./core/context/AuthContext";
import { planningScope } from "./features/auth/authSlice";
import { translations } from "./core/i18n/translations";

// Pages
import LoginPage from "./features/auth/pages/LoginPage";
import ProfilePage from "./features/auth/pages/ProfilePage";
import CyclesDashboardPage from "./features/cycles/pages/CyclesDashboardPage";
import SchedulesListPage from "./features/schedules/pages/SchedulesListPage";
import ScheduleDetailPage from "./features/schedules/pages/ScheduleDetailPage";
import SandboxPage from "./features/sandbox/pages/SandboxPage";

const languageStorageKey = "make-program.language";

const getInitialLanguage = () => {
  try {
    return window.localStorage.getItem(languageStorageKey) === "es" ? "es" : "en";
  } catch {
    return "en";
  }
};

const App = () => {
  const { user } = use(AuthContext);
  const [language, setLanguage] = useState(getInitialLanguage);
  const labels = translations[language];

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const handleLanguageChange = () => {
    const nextLanguage = language === "en" ? "es" : "en";
    setLanguage(nextLanguage);
    try {
      window.localStorage.setItem(languageStorageKey, nextLanguage);
    } catch {
      // Keep the language in memory when browser storage is unavailable.
    }
  };

  return (
    <Router>
      <NavBar
        language={language}
        labels={labels.navigation}
        onLanguageChange={handleLanguageChange}
      />
      <Routes>
        {/* Public Routes */}
        <Route
          path="/login"
          element={<LoginPage language={language} labels={labels.login} />}
        />
        <Route
          path="/schedule"
          element={<SandboxPage language={language} labels={labels.sandbox} />}
        />
        <Route
          path="/members"
          element={
            <main className="mx-auto w-full max-w-4xl px-4 py-8 text-left md:px-6">
              <h1 className="mb-3 text-2xl font-bold">{labels.navigation.members}</h1>
              <p className="text-slate-600 dark:text-slate-300">
                {labels.navigation.membersPending}
              </p>
            </main>
          }
        />

        <Route
          path="/profile"
          element={
            <AuthGuard>
              <ProfilePage key={user?.id} labels={labels.private} language={language} />
            </AuthGuard>
          }
        />
        <Route path="/onboarding" element={<Navigate to="/profile" replace />} />

        {/* Protected Routes - Require approval */}
        <Route
          path="/cycles"
          element={
            <AuthGuard>
              <StatusGuard labels={labels.private}>
                <CyclesDashboardPage labels={labels.private} />
              </StatusGuard>
            </AuthGuard>
          }
        />

        <Route
          path="/cycles/:cycleId/schedules"
          element={
            <AuthGuard>
              <StatusGuard labels={labels.private}>
                <SchedulesListPage labels={labels.private} language={language} />
              </StatusGuard>
            </AuthGuard>
          }
        />

        <Route
          path="/cycles/:cycleId/schedules/:scheduleId"
          element={
            <AuthGuard>
              <StatusGuard labels={labels.private}>
                <ScheduleDetailPage labels={labels.private} language={language} />
              </StatusGuard>
            </AuthGuard>
          }
        />

        {/* Root redirect */}
        <Route path="/" element={<Navigate to={!user ? "/login" : planningScope(user) ? "/cycles" : "/profile"} replace />} />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
};

export default App;
