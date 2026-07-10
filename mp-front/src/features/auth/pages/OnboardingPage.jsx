import { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import AuthContext from "../../../core/context/AuthContext";

const OnboardingPage = () => {
  const [scoutGroupNumber, setScoutGroupNumber] = useState("");
  const { updateUser } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (scoutGroupNumber.trim()) {
      updateUser({
        scoutGroupNumber: parseInt(scoutGroupNumber),
        status: "PENDING_APPROVAL",
      });
      navigate("/cycles");
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-md">
        <h1 className="text-3xl font-bold text-slate-900 mb-6">Onboarding</h1>
        <p className="text-slate-600 mb-6">
          Welcome! Please enter your Scout Group number to continue.
        </p>
        <form onSubmit={handleSubmit}>
          <div className="mb-6">
            <label
              htmlFor="scoutGroupNumber"
              className="block text-sm font-medium text-slate-700 mb-2"
            >
              Scout Group Number
            </label>
            <input
              type="number"
              id="scoutGroupNumber"
              value={scoutGroupNumber}
              onChange={(e) => setScoutGroupNumber(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none"
              placeholder="Enter group number"
              required
            />
          </div>
          <button
            type="submit"
            className="w-full px-4 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 transition"
          >
            Continue
          </button>
        </form>
      </div>
    </div>
  );
};

export default OnboardingPage;
