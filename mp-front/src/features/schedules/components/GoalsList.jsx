import { useState } from "react";

const GoalsList = ({ goals = [] }) => {
  const [newGoal, setNewGoal] = useState("");

  const handleAddGoal = () => {
    if (newGoal.trim()) {
      // TODO: Dispatch action to add goal to Redux store
      setNewGoal("");
    }
  };

  const handleRemoveGoal = (index) => {
    // TODO: Dispatch action to remove goal from Redux store
  };

  return (
    <div>
      <div className="space-y-2 mb-4">
        {goals.length > 0 ? (
          goals.map((goal, index) => (
            <div
              key={index}
              className="flex justify-between items-center p-3 bg-gray-50 rounded-md border border-slate-200"
            >
              <span className="text-slate-700">{goal}</span>
              <button
                onClick={() => handleRemoveGoal(index)}
                className="text-red-600 hover:text-red-800 font-bold text-lg"
              >
                ✕
              </button>
            </div>
          ))
        ) : (
          <p className="text-slate-500 text-sm">No goals added yet</p>
        )}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={newGoal}
          onChange={(e) => setNewGoal(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === "Enter") {
              handleAddGoal();
            }
          }}
          placeholder="Add a new goal"
          className="flex-1 px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-600 outline-none"
        />
        <button
          onClick={handleAddGoal}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition font-medium"
        >
          +
        </button>
      </div>
    </div>
  );
};

export default GoalsList;