import { use } from "react";
import { Navigate, useLocation } from "react-router-dom";
import AuthContext from "../../../core/context/AuthContext";
import { planningScope } from "../authSlice";
import GoogleLoginButton from "../components/GoogleLoginButton";

const LoginPage = ({ language, labels }) => {
  const { user } = use(AuthContext);
  const { state } = useLocation();

  if (user) {
    const from = state?.from;
    const planningPath = from?.pathname === "/cycles" || from?.pathname?.startsWith("/cycles/");
    const destination = planningScope(user) && planningPath ? from : "/profile";
    return <Navigate to={destination} replace />;
  }

  return (
    <main lang={language} className="mx-auto flex w-full max-w-md flex-col px-4 py-12 md:py-20">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
        <h1 className="mb-3 text-center text-3xl font-bold text-slate-900">{labels.title}</h1>
        <p className="mb-6 text-center text-slate-600">{labels.help}</p>
        <GoogleLoginButton language={language} labels={labels} />
      </div>
    </main>
  );
};

export default LoginPage;
