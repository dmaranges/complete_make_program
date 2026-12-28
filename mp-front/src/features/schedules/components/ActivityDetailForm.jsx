import { useEffect, useState } from "react";
import useDebounce from "../hooks/useDebounce";
import { activityFields } from "../schedulesSlice";

const textAreas = ["objectives", "materials", "development", "closure", "resources", "summary"];
const fieldClass = "mt-1 block min-h-11 w-full rounded-md border border-slate-300 px-3 py-2 focus-visible:outline-2 focus-visible:outline-blue-600";

const ActivityDetailForm = ({ activity, editable, onInput, onCommit, labels }) => {
  const [draft, setDraft] = useState(activity);
  const debounced = useDebounce(draft, 1000);

  useEffect(() => {
    if (editable) onCommit(debounced);
  }, [debounced, editable, onCommit]);

  const changeField = (event) => {
    const next = { ...draft, [event.target.name]: event.target.value };
    setDraft(next);
    onInput(next);
  };

  if (!editable) return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {activityFields.map((field) => (
        <div key={field} className="space-y-1">
          <dt className="font-medium">{labels.fields[field]}</dt>
          <dd className="whitespace-pre-wrap wrap-anywhere text-slate-600">{activity[field] || "–"}</dd>
        </div>
      ))}
    </dl>
  );

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {activityFields.map((field) => {
        const isTime = field === "startTime" || field === "endTime";
        const props = {
          name: field,
          value: draft[field],
          onChange: changeField,
          onBlur: () => onCommit(draft),
          className: fieldClass,
        };
        return (
          <label key={field}>
            {labels.fields[field]}
            {textAreas.includes(field) ? <textarea {...props} rows={3} /> : (
              <input {...props} type={isTime ? "time" : "text"} />
            )}
          </label>
        );
      })}
    </div>
  );
};

export default ActivityDetailForm;
