import { use, useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { apiErrorText, apiStatus } from "../api/axiosClient";
import AuthContext from "../context/AuthContext";
import { assignmentKey, planningScope } from "../../features/auth/authSlice";

const StatusGuard = ({ children, labels }) => {
  const { user, refreshProfile } = use(AuthContext);
  const { pathname } = useLocation();
  const [verification, setVerification] = useState(null);
  const assignment = assignmentKey(user);

  useEffect(() => {
    let controller;
    const verifyAccess = () => {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      refreshProfile(signal)
        .then(() => {
          if (!signal.aborted) setVerification({ pathname, assignment });
        })
        .catch((error) => {
          if (!signal.aborted) setVerification({ pathname, assignment, error: apiStatus(error) });
        });
    };
    verifyAccess();
    window.addEventListener("focus", verifyAccess);
    return () => {
      controller.abort();
      window.removeEventListener("focus", verifyAccess);
    };
  }, [assignment, pathname, refreshProfile]);

  const currentVerification = verification?.pathname === pathname && verification.assignment === assignment;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 md:px-6">
      {!currentVerification ? <p role="status">{labels.loading}</p> : (
        verification.error !== undefined
          ? <p role="alert" className="text-red-700">{apiErrorText(verification.error, labels)}</p>
          : planningScope(user)
            ? <div key={assignment}>{children}</div>
            : <Navigate to="/profile" replace />
      )}
    </main>
  );
};

export default StatusGuard;
