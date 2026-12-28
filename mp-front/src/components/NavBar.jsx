import { use } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import AuthContext from "../core/context/AuthContext";
import { planningScope } from "../features/auth/authSlice";

const mainLinks = [
  { to: "/schedule", labelKey: "newActivity" },
  { to: "/cycles", labelKey: "cycles" },
  { to: "/members", labelKey: "members" },
];

const controlClasses =
  "flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium leading-tight text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

const linkClasses = `${controlClasses} justify-center text-center aria-[current=page]:bg-blue-50 aria-[current=page]:text-blue-800`;

/**
 * Renders the primary navigation and the current session's account control.
 * @param {object} props - Active language, navigation labels, and language switch handler.
 * @returns {import("react").ReactElement}
 */
const NavBar = ({ language, labels, onLanguageChange }) => {
  const { user, logout } = use(AuthContext);
  const { key: locationKey } = useLocation();
  const navigate = useNavigate();
  const visibleLinks = mainLinks.filter(({ to }) => to !== "/cycles" || planningScope(user));

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav
      aria-label={labels.main}
      lang={language}
      className="sticky top-0 z-40 flex flex-col gap-1 border-b border-slate-200 bg-white px-3 py-2 md:flex-row md:items-center md:justify-between md:gap-6 md:px-5 lg:px-6"
    >
      <Link
        to="/"
        className="flex min-h-11 items-center self-start rounded-lg px-3 text-lg font-bold whitespace-nowrap text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 md:self-auto"
      >
        Make Program
      </Link>
      <ul className="grid grid-cols-2 gap-1 md:flex md:flex-wrap md:justify-end md:gap-2">
        {visibleLinks.map(({ to, labelKey }) => (
          <li key={to}>
            <NavLink to={to} className={linkClasses}>
              {labels[labelKey]}
            </NavLink>
          </li>
        ))}
        <li className="flex min-w-0 items-center gap-1">
          <button
            type="button"
            onClick={onLanguageChange}
            aria-label={labels.changeLanguage}
            className={`${controlClasses} shrink-0 justify-center`}
          >
            {labels.languageCode}
          </button>
          {user ? (
            <details key={locationKey} className="group relative min-w-0 flex-1">
              <summary className={`${linkClasses} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
                {labels.profile}
                <span aria-hidden="true" className="group-open:rotate-180">
                  ▾
                </span>
              </summary>
              <div className="absolute top-full right-0 mt-2 w-56 rounded-lg border border-slate-200 bg-white p-2 text-left shadow-lg">
                <div className="px-2 py-1 wrap-anywhere">
                  <p className="text-sm font-semibold text-slate-900">{user.fullName}</p>
                  <p className="text-sm text-slate-600">{user.email}</p>
                </div>
                <NavLink to="/profile" className={controlClasses}>
                  {labels.profile}
                </NavLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  className={`${controlClasses} w-full justify-start`}
                >
                  {labels.signOut}
                </button>
              </div>
            </details>
          ) : (
            <NavLink to="/login" className={`${linkClasses} min-w-0 flex-1`}>
              {labels.signIn}
            </NavLink>
          )}
        </li>
      </ul>
    </nav>
  );
};

export default NavBar;
