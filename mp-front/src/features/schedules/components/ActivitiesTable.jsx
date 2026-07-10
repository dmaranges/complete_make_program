import { useDispatch } from "react-redux";
import { setActiveSelectedActivity, addActivity } from "../schedulesSlice";
import { v4 as uuidv4 } from "uuid";

const ActivitiesTable = ({ activities }) => {
  const dispatch = useDispatch();

  const handleSelectActivity = (activity) => {
    dispatch(setActiveSelectedActivity(activity));
  };

  const handleAddActivity = () => {
    const newActivity = {
      id: uuidv4(),
      startTime: "09:00",
      endTime: "10:00",
      title: "New Activity",
      responsible: "",
      objectives: "",
      location: "",
      materials: "",
      development: "",
      closure: "",
      resources: "",
      summary: "",
    };
    dispatch(addActivity(newActivity));
    dispatch(setActiveSelectedActivity(newActivity));
  };

  return (
    <div>
      <div className="overflow-x-auto mb-6">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-300">
              <th className="px-4 py-2 text-left text-sm font-semibold text-slate-900">
                Start Time
              </th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-slate-900">
                End Time
              </th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-slate-900">
                Activity
              </th>
              <th className="px-4 py-2 text-left text-sm font-semibold text-slate-900">
                Responsible
              </th>
              <th className="px-4 py-2 text-center text-sm font-semibold text-slate-900">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {activities.length > 0 ? (
              activities.map((activity) => (
                <tr
                  key={activity.id}
                  className="border-b border-slate-200 hover:bg-slate-50"
                >
                  <td className="px-4 py-3 text-sm text-slate-700">
                    {activity.startTime}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-700">
                    {activity.endTime}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-700">
                    {activity.title}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-700">
                    {activity.responsible}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => handleSelectActivity(activity)}
                      className="text-blue-600 hover:text-blue-800 font-medium text-sm"
                    >
                      ✏️ Edit
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="px-4 py-4 text-center text-slate-600">
                  No activities yet
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <button
        onClick={handleAddActivity}
        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition"
      >
        <span className="text-lg">+</span>
        Add Activity
      </button>
    </div>
  );
};

export default ActivitiesTable;