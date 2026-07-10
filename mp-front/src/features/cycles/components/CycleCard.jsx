import { useNavigate } from "react-router-dom";

const CycleCard = ({ cycle }) => {
  const navigate = useNavigate();

  const handleViewSchedules = () => {
    navigate(`/cycles/${cycle.id}/schedules`);
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md border border-slate-200 hover:shadow-lg transition">
      <h3 className="text-xl font-semibold text-slate-900 mb-2">
        {cycle.cycleName}
      </h3>
      <p className="text-slate-600 mb-2">{cycle.branchName}</p>
      <p className="text-sm text-slate-500 mb-4">
        {cycle.startDate} to {cycle.endDate}
      </p>
      <div className="flex justify-between items-center">
        <span
          className={`px-3 py-1 rounded-full text-xs font-medium ${
            cycle.status === "ACTIVE"
              ? "bg-green-100 text-green-800"
              : "bg-gray-100 text-gray-800"
          }`}
        >
          {cycle.status}
        </span>
        <button
          onClick={handleViewSchedules}
          className="px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition"
        >
          View Schedules
        </button>
      </div>
    </div>
  );
};

export default CycleCard;
