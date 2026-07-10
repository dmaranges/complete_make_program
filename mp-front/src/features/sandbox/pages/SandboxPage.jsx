import { useState } from "react";
import BlankCanvasForm from "../components/BlankCanvasForm";
import ExportPDFButton from "../components/ExportPDFButton";

const SandboxPage = () => {
  const [activities, setActivities] = useState([]);
  const [goals, setGoals] = useState([]);

  const handleAddActivity = (activity) => {
    setActivities([...activities, activity]);
  };

  const handleRemoveActivity = (index) => {
    setActivities(activities.filter((_, i) => i !== index));
  };

  const handleAddGoal = (goal) => {
    setGoals([...goals, goal]);
  };

  const handleRemoveGoal = (index) => {
    setGoals(goals.filter((_, i) => i !== index));
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-slate-900 mb-2">
          Create Program
        </h1>
        <p className="text-slate-600">
          Create a schedule without saving to the database
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="bg-white p-6 rounded-lg shadow-md mb-6">
            <h2 className="text-2xl font-semibold text-slate-900 mb-4">
              Day Goals
            </h2>
            <div className="space-y-3">
              {goals.map((goal, index) => (
                <div
                  key={index}
                  className="flex justify-between items-center p-3 bg-gray-50 rounded-md"
                >
                  <span className="text-slate-700">{goal}</span>
                  <button
                    onClick={() => handleRemoveGoal(index)}
                    className="text-red-600 hover:text-red-800 font-bold"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
            <input
              type="text"
              placeholder="Add a goal"
              onKeyPress={(e) => {
                if (e.key === "Enter" && e.target.value) {
                  handleAddGoal(e.target.value);
                  e.target.value = "";
                }
              }}
              className="w-full mt-4 px-4 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-600 outline-none"
            />
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-2xl font-semibold text-slate-900 mb-4">
              Activities
            </h2>
            <BlankCanvasForm onAddActivity={handleAddActivity} />
            <div className="mt-6 space-y-4">
              {activities.map((activity, index) => (
                <div
                  key={index}
                  className="p-4 bg-gray-50 rounded-md border border-slate-200"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold text-slate-900">
                        {activity.title}
                      </h3>
                      <p className="text-sm text-slate-600">
                        {activity.startTime} - {activity.endTime}
                      </p>
                    </div>
                    <button
                      onClick={() => handleRemoveActivity(index)}
                      className="text-red-600 hover:text-red-800 font-bold"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white p-6 rounded-lg shadow-md sticky top-20">
            <h2 className="text-2xl font-semibold text-slate-900 mb-4">
              Export
            </h2>
            <ExportPDFButton activities={activities} goals={goals} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default SandboxPage;
