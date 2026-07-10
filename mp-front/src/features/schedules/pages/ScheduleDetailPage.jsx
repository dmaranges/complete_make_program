import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import { fetchScheduleDetail } from "../schedulesSlice";
import ActivitiesTable from "../components/ActivitiesTable";
import ActivityDetailForm from "../components/ActivityDetailForm";
import GoalsList from "../components/GoalsList";

const ScheduleDetailPage = () => {
  const { scheduleId } = useParams();
  const dispatch = useDispatch();
  const { currentSchedule, loading, activeSelectedActivity } = useSelector(
    (state) => state.schedules
  );

  useEffect(() => {
    if (scheduleId) {
      dispatch(fetchScheduleDetail(scheduleId));
    }
  }, [scheduleId, dispatch]);

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-slate-900 mb-2">
          Schedule Details
        </h1>
        <p className="text-slate-600">Edit your schedule and activities</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <p className="text-slate-600">Loading schedule...</p>
        </div>
      ) : currentSchedule ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="bg-white p-6 rounded-lg shadow-md mb-6">
              <h2 className="text-2xl font-semibold text-slate-900 mb-4">
                Day Goals
              </h2>
              <GoalsList goals={currentSchedule.dayGoals || []} />
            </div>

            <div className="bg-white p-6 rounded-lg shadow-md">
              <h2 className="text-2xl font-semibold text-slate-900 mb-4">
                Activities
              </h2>
              <ActivitiesTable activities={currentSchedule.activities || []} />
            </div>
          </div>

          <div className="lg:col-span-1">
            {activeSelectedActivity && (
              <div className="bg-white p-6 rounded-lg shadow-md sticky top-20">
                <h2 className="text-2xl font-semibold text-slate-900 mb-4">
                  Activity Details
                </h2>
                <ActivityDetailForm activity={activeSelectedActivity} />
              </div>
            )}
          </div>
        </div>
      ) : (
        <p className="text-slate-600">Schedule not found</p>
      )}
    </div>
  );
};

export default ScheduleDetailPage;
