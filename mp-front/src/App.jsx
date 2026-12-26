import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { useState } from "react";
import AuthGuard from "./core/guards/AuthGuard";
import StatusGuard from "./core/guards/StatusGuard";
import NavBar from "./components/NavBar";
import { translations } from "./core/i18n/translations";

// Pages
import LoginPage from "./features/auth/pages/LoginPage";
import OnboardingPage from "./features/auth/pages/OnboardingPage";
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
  const [language, setLanguage] = useState(getInitialLanguage);
  const labels = translations[language];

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
              <h1>Protagonist Member Summary</h1>
              <p className="text-slate-600 dark:text-slate-300">
                The summary will be available when member management is enabled.
              </p>
            </main>
          }
        />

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
