import Button from "../../../components/Button";

const GoalsList = ({ goals, editable, onChange, labels }) => {
  if (!editable) return (
    <ul className="list-inside list-disc space-y-1">
      {goals.map((goal, index) => <li key={index} className="wrap-anywhere">{goal}</li>)}
    </ul>
  );

  return (
    <div className="space-y-2">
      {goals.map((goal, index) => (
        <div key={index} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
          <input
            className="min-h-11 min-w-40 grow rounded-md border border-slate-300 px-3 py-2 focus-visible:outline-2 focus-visible:outline-blue-600"
            aria-label={labels.goals + " " + (index + 1)}
            value={goal}
            onChange={(event) => onChange(goals.map((item, position) => position === index ? event.target.value : item))}
          />
          <Button variant="secondary" onClick={() => onChange(goals.filter((_, position) => position !== index))}>{labels.removeGoal}</Button>
        </div>
      ))}
      <Button variant="secondary" onClick={() => onChange([...goals, ""])}>{labels.addGoal}</Button>
    </div>
  );
};

export default GoalsList;
