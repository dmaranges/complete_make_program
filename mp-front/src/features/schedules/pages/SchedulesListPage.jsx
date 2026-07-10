import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import { fetchSchedules } from "../schedulesSlice";

const SchedulesListPage = () => {
  const { cycleId } = useParams();
  const dispatch = useDispatch();
  const { schedules, loading } = useSelector((state) => state.schedules);

  useEffect(() => {
    if (cycleId) {
      dispatch(fetchSchedules(cycleId));
    }
  }, [cycleId, dispatch]);

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-slate-900 mb-2">
          Schedules for Cycle {cycleId}
        </h1>
        <p className="text-slate-600">View schedules in this cycle</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <p className="text-slate-600">Loading schedules...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {schedules.length > 0 ? (
            schedules.map((schedule) => (
              <div
                key={schedule.id}
                className="bg-white p-6 rounded-lg shadow-md border border-slate-200"
              >
                <h3 className="text-lg font-semibold text-slate-900">
                  {schedule.date}
                </h3>
                <p className="text-slate-600 mt-2">
                  {schedule.activities?.length || 0} activities
                </p>
                <button className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition">
                  View Details
                </button>
              </div>
            ))
          ) : (
            <p className="text-slate-600">No schedules found</p>
          )}
        </div>
      )}
    </div>
  );
};

export default SchedulesListPage;
