import { useState } from "react";

const OnboardingForm = ({ onSubmit }) => {
  const [scoutGroupNumber, setScoutGroupNumber] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!scoutGroupNumber.trim()) {
      setError("Scout group number is required");
      return;
    }
    onSubmit(parseInt(scoutGroupNumber));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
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
          onChange={(e) => {
            setScoutGroupNumber(e.target.value);
            setError("");
          }}
          className={`w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-blue-600 outline-none ${
            error ? "border-red-500" : "border-slate-300"
          }`}
          placeholder="e.g., 42"
        />
        {error && <p className="text-red-600 text-sm mt-1">{error}</p>}
      </div>

      <button
        type="submit"
        className="w-full px-4 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 transition"
      >
        Submit
      </button>
    </form>
  );
};

export default OnboardingForm;
