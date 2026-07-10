import { useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthContext from "../core/context/AuthContext";

const NavBar = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);

  const handleCreateProgram = () => {
    navigate("/schedule");
  };

  const handleMyCycles = () => {
    navigate("/cycles");
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
    setShowDropdown(false);
  };

  // Scenario A: Unauthenticated User
  const renderUnauthenticated = () => (
    <div className="flex items-center gap-4">
      <button
        onClick={handleCreateProgram}
        className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 transition"
      >
        Create Program
      </button>
      <button
        onClick={() => navigate("/login")}
        className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition"
      >
        Login
      </button>
    </div>
  );

  // Scenario B: Logged In / Onboarding / Pending
  const renderPending = () => (
    <div className="flex items-center gap-4">
      <button
        onClick={handleCreateProgram}
        className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 transition"
      >
        Create Program
      </button>
      <div className="relative">
        <button
          onClick={() => setShowDropdown(!showDropdown)}
          className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center hover:bg-gray-400 transition"
        >
          <img
            src={user?.avatar || "https://via.placeholder.com/40"}
            alt="avatar"
            className="w-10 h-10 rounded-full object-cover"
          />
        </button>
        {showDropdown && (
          <div className="absolute right-0 mt-2 w-40 bg-white rounded-md shadow-lg z-50">
            <button
              onClick={handleLogout}
              className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 transition"
            >
              Sign Out
            </button>
          </div>
        )}
      </div>
    </div>
  );

  // Scenario C: Fully Approved / Associated
  const renderApproved = () => (
    <div className="flex items-center gap-4">
      <button
        onClick={handleMyCycles}
        className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 transition"
      >
        My Cycles
      </button>
      <button
        onClick={handleCreateProgram}
        className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 transition"
      >
        Create Program
      </button>
      <div className="relative">
        <button
          onClick={() => setShowDropdown(!showDropdown)}
          className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center hover:bg-gray-400 transition"
        >
          <img
            src={user?.avatar || "https://via.placeholder.com/40"}
            alt="avatar"
            className="w-10 h-10 rounded-full object-cover"
          />
        </button>
        {showDropdown && (
          <div className="absolute right-0 mt-2 w-40 bg-white rounded-md shadow-lg z-50">
            <button
              onClick={handleLogout}
              className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 transition"
            >
              Sign Out
            </button>
          </div>
        )}
      </div>
    </div>
  );

  const renderRightZone = () => {
    if (!user) {
      return renderUnauthenticated();
    }

    if (!user.scoutGroupNumber || user.status === "PENDING_APPROVAL") {
      return renderPending();
    }

    return renderApproved();
  };

  return (
    <nav className="flex justify-between items-center h-16 px-6 bg-white border-b border-gray-200 sticky top-0 z-40">
      <Link
        to="/"
        className="text-xl font-bold text-slate-900 hover:text-slate-700 transition"
      >
        Make Program
      </Link>
      {renderRightZone()}
    </nav>
  );
};

export default NavBar;

const navItems = [
  { label: 'Home', to: '/' },
  { label: 'Projects', to: '/projects' },
  { label: 'About', to: '/about' },
]

const NavBar = () => {
  const { user, signOut } = useContext(AuthContext)

  const authButtons = useMemo(() => {
    if (user === null) {
      return (
        <div className="flex gap-2">
          <Link
            to="/signin"
            className="rounded-md border border-slate-300 px-3 py-1 text-sm text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
          >
            Sign In
          </Link>
          <Link
            to="/signup"
            className="rounded-md bg-slate-900 px-3 py-1 text-sm text-white transition hover:bg-slate-800"
          >
            Sign Up
          </Link>
        </div>
      )
    }

    if (user?.isGuest) {
      return (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={signOut}
            className="rounded-md border border-slate-300 px-3 py-1 text-sm text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
          >
            Sign Out
          </button>
        </div>
      )
    }

    return (
      <div className="flex items-center gap-3">
        <span className="text-sm text-slate-600">{user.name}</span>
        <button
          type="button"
          onClick={signOut}
          className="rounded-md border border-slate-300 px-3 py-1 text-sm text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
        >
          Sign Out
        </button>
      </div>
    )
  }, [signOut, user])

  return (
    <nav className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-4">
          <Link to="/" className="text-lg font-semibold text-slate-900">
            Make Program
          </Link>
        </div>

        <div className="hidden sm:flex sm:items-center sm:gap-3">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `rounded-md px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-3">{authButtons}</div>
      </div>
    </nav>
  )
}

export default NavBar
