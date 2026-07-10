import { useContext } from "react";
import { Navigate } from "react-router-dom";
import AuthContext from "../context/AuthContext";

const StatusGuard = ({ children }) => {
  const { user } = useContext(AuthContext);

  if (user && user.status === "PENDING_APPROVAL") {
    return <Navigate to="/onboarding" replace />;
  }

  return children;
};

export default StatusGuard;