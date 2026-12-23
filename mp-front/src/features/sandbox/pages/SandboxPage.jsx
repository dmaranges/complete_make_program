import { useRef, useState } from "react";
import Button from "../../../components/Button";
import Table from "../../../components/Table";
import BlankCanvasForm from "../components/BlankCanvasForm";
import ExportPDFButton from "../components/ExportPDFButton";

const SandboxPage = () => {
  const [activities, setActivities] = useState([]);
  const [goals, setGoals] = useState([]);
  const activityForm = useRef(null);
  const hasActivities = activities.length > 0;

  const handleAddActivity = (activity) => {
    setActivities((currentActivities) => [...currentActivities, activity]);
    const disclosure = activityForm.current;
    disclosure?.removeAttribute("open");
    disclosure?.querySelector("summary")?.focus();
  };

  const handleRemoveActivity = (id) => {
    setActivities((currentActivities) =>
      currentActivities.filter((activity) => activity.id !== id)
    );
  };

  const handleAddGoal = (goal) => {
    setGoals([...goals, goal]);
  };

  const handleRemoveGoal = (index) => {
    setGoals(goals.filter((_, i) => i !== index));
  };

  const activityColumns = [
    { key: "startTime", label: "Start Time" },
    { key: "title", label: "Activity Name" },
    {
      key: "responsible",
      label: "Responsible Person",
      render: (responsible) => responsible || "Unassigned",
    },
    {
      key: "actions",
      label: "Actions",
      render: (_, activity) => (
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" className="min-h-11" disabled>
            Edit<span className="sr-only"> {activity.title}</span>
          </Button>
          <Button
            variant="danger"
            className="min-h-11"
            onClick={() => handleRemoveActivity(activity.id)}
          >
            Remove<span className="sr-only"> {activity.title}</span>
          </Button>
        </div>
      ),
    },
  ];

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 text-left md:px-6">
      <h1>Create Program</h1>

      <section
        aria-label="Activities"
        className="space-y-4 rounded-lg bg-white p-4 shadow-md md:p-6"
      >
        {hasActivities && (
          <Table
            columns={activityColumns}
            data={activities}
            className="rounded-md border border-slate-200"
          />
        )}
        <details ref={activityForm}>
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 [&::-webkit-details-marker]:hidden">
            Add Activity
          </summary>
          <BlankCanvasForm onAddActivity={handleAddActivity} />
        </details>
      </section>

      {hasActivities && (
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="rounded-lg bg-white p-4 shadow-md md:p-6 lg:col-span-2">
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

          <div className="h-fit rounded-lg bg-white p-4 shadow-md md:p-6">
            <h2 className="text-2xl font-semibold text-slate-900 mb-4">
              Export
            </h2>
            <ExportPDFButton activities={activities} goals={goals} />
          </div>
        </div>
      )}
    </main>
  );
};

export default SandboxPage;
