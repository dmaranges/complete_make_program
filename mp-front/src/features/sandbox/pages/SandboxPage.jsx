import { useId, useRef, useState } from "react";
import Button from "../../../components/Button";
import ProgramLinks from "../../../components/ProgramLinks";
import Table from "../../../components/Table";
import { resolveActivityType } from "../activityTypes";
import BlankCanvasForm from "../components/BlankCanvasForm";
import ExportPDFButton from "../components/ExportPDFButton";

const exportInputClasses =
  "mt-1 min-h-11 w-full min-w-0 rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-700 scheme-light focus-visible:outline-2 focus-visible:outline-blue-600";

const SandboxPage = ({ language, labels }) => {
  const [activities, setActivities] = useState([]);
  const [goals, setGoals] = useState([]);
  const [links, setLinks] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const activityForm = useRef(null);
  const editButton = useRef(null);
  const exportFormId = useId();
  const hasActivities = activities.length > 0;
  const activitiesByStartTime = [...activities].sort((first, second) =>
    first.startTime.localeCompare(second.startTime)
  );
  const editingActivity = activities.find((activity) => activity.id === editingId);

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
    setEditingId((currentId) => (currentId === id ? null : currentId));
  };

  const handleEditActivity = (event, id) => {
    editButton.current = event.currentTarget;
    activityForm.current?.removeAttribute("open");
    setEditingId(id);
  };

  const closeEditor = () => {
    setEditingId(null);
    editButton.current?.focus();
  };

  const handleSaveActivity = (updatedActivity) => {
    setActivities((currentActivities) =>
      currentActivities.map((activity) =>
        activity.id === updatedActivity.id
          ? { ...activity, ...updatedActivity }
          : activity
      )
    );
    closeEditor();
  };

  const handleAddGoal = (goal) => {
    setGoals([...goals, goal]);
  };

  const handleRemoveGoal = (index) => {
    setGoals(goals.filter((_, i) => i !== index));
  };

  const activityColumns = [
    { key: "startTime", label: labels.fields.startTime },
    {
      key: "title",
      label: labels.fields.title,
      render: (title, activity) => (
        <div>
          <span className="font-medium">{title}</span>
          <span className="block text-xs text-slate-600">
            {labels.activityTypes[resolveActivityType(activity.type)]}
          </span>
        </div>
      ),
    },
    {
      key: "responsible",
      label: labels.fields.responsible,
      render: (responsible) => responsible || labels.unassigned,
    },
    {
      key: "actions",
      label: labels.actions,
      render: (_, activity) => (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            className="min-h-11"
            onClick={(event) => handleEditActivity(event, activity.id)}
          >
            {labels.edit}<span className="sr-only"> {activity.title}</span>
          </Button>
          <Button
            variant="danger"
            className="min-h-11"
            onClick={() => handleRemoveActivity(activity.id)}
          >
            {labels.remove}<span className="sr-only"> {activity.title}</span>
          </Button>
        </div>
      ),
    },
  ];

  return (
    <main lang={language} className="mx-auto w-full max-w-6xl px-4 py-6 text-left md:px-6">
      <h1>{labels.title}</h1>

      <section
        aria-label={labels.activities}
        className="space-y-4 rounded-lg bg-white p-4 shadow-md md:p-6"
      >
        <div hidden={!hasActivities}>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {labels.activityDate}
                <input
                  type="date"
                  name="date"
                  form={exportFormId}
                  required
                  aria-describedby={`${exportFormId}-date-hint`}
                  className={exportInputClasses}
                />
              </label>
              <p id={`${exportFormId}-date-hint`} className="mt-1 text-sm text-slate-600">
                {labels.dateRequiredForExport}
              </p>
            </div>
            <label className="block text-sm font-medium text-slate-700">
              {labels.emphasis}
              <input
                type="text"
                name="emphasis"
                form={exportFormId}
                className={exportInputClasses}
              />
            </label>
          </div>
        </div>
        {hasActivities && (
          <Table
            columns={activityColumns}
            data={activitiesByStartTime}
            className="rounded-md border border-slate-200"
          />
        )}
        <details ref={activityForm}>
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 [&::-webkit-details-marker]:hidden">
            {labels.addActivity}
          </summary>
          <BlankCanvasForm labels={labels} onSave={handleAddActivity} />
        </details>
        {editingActivity && (
          <section aria-labelledby="sandbox-activity-editor">
            <h2 id="sandbox-activity-editor">{labels.editActivity}</h2>
            <BlankCanvasForm
              key={editingActivity.id}
              activity={editingActivity}
              labels={labels}
              onSave={handleSaveActivity}
              onCancel={closeEditor}
            />
          </section>
        )}
      </section>

      {hasActivities && (
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="rounded-lg bg-white p-4 shadow-md md:p-6 lg:col-span-2">
            <h2 className="text-2xl font-semibold text-slate-900 mb-4">
              {labels.goals}
            </h2>
            <div className="space-y-3">
              {goals.map((goal, index) => (
                <div
                  key={index}
                  className="flex justify-between items-center p-3 bg-gray-50 rounded-md"
                >
                  <span className="text-slate-700">{goal}</span>
                  <button
                    type="button"
                    aria-label={`${labels.removeGoal} ${goal}`}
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
              placeholder={labels.addGoal}
              aria-label={labels.addGoal}
              onKeyPress={(e) => {
                if (e.key === "Enter" && e.target.value) {
                  handleAddGoal(e.target.value);
                  e.target.value = "";
                }
              }}
              className="w-full mt-4 px-4 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-600 outline-none"
            />
          </div>

          <section className="rounded-lg bg-white p-4 shadow-md md:p-6 lg:col-span-2">
            <ProgramLinks links={links} editable onChange={setLinks} language={language} />
          </section>

          <div className="h-fit rounded-lg bg-white p-4 shadow-md md:p-6 lg:col-start-3 lg:row-start-1">
            <h2 className="text-2xl font-semibold text-slate-900 mb-4">
              {labels.export}
            </h2>
            <ExportPDFButton
              formId={exportFormId}
              activities={activitiesByStartTime}
              goals={goals}
              links={links}
              language={language}
              label={labels.exportPdf}
            />
          </div>
        </div>
      )}
    </main>
  );
};

export default SandboxPage;
