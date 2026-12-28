import Button from "../../../components/Button";

const ActivitiesTable = ({ activities, capabilities, selectedId, onSelect, onRemove, labels }) => {
  if (!activities.length) return <p className="text-slate-600">{labels.noActivities}</p>;

  const sortedActivities = [...activities].sort((left, right) => left.startTime.localeCompare(right.startTime));
  const columns = ["startTime", "endTime", "title", "responsible"];

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="bg-slate-100">
          <tr>
            {columns.map((column) => <th key={column} scope="col" className="px-3 py-2">{labels.fields[column]}</th>)}
            <th scope="col" className="px-3 py-2">{labels.actions}</th>
          </tr>
        </thead>
        <tbody>
          {sortedActivities.map((activity) => (
            <tr key={activity.id} className="border-b border-slate-200">
              {columns.map((column) => <td key={column} className="min-w-20 px-3 py-2">{activity[column] || "–"}</td>)}
              <td className="px-3 py-2">
                <div className="flex min-w-max gap-2">
                  <Button variant="secondary" aria-pressed={selectedId === activity.id} onClick={() => onSelect(activity.id)}>
                    {capabilities.editActivity || activity.isNew ? labels.editActivity : labels.viewActivity}
                  </Button>
                  {(capabilities.removeActivity || activity.isNew) && <Button variant="danger" onClick={() => onRemove(activity.id)}>{labels.removeActivity}</Button>}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ActivitiesTable;
