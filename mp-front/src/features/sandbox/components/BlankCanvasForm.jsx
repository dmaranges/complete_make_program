import { useId } from "react";
import { v4 as uuidv4 } from "uuid";
import Button from "../../../components/Button";

const inputClasses =
  "mt-1 w-full min-w-0 rounded-md border border-slate-300 px-3 py-2 focus:border-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600";

const labelClasses = "block min-w-0 text-sm font-medium text-slate-700";
const detailFields = ["objectives", "introduction", "description", "closure"];

const readText = (formData, name) => (formData.get(name) ?? "").trim();

const BlankCanvasForm = ({ activity, labels, onSave, onCancel }) => {
  const materialsId = useId();

  const handleSubmit = (formData) => {
    onSave({
      id: activity?.id ?? uuidv4(),
      startTime: readText(formData, "startTime"),
      title: readText(formData, "title"),
      responsible: readText(formData, "responsible"),
      objectives: readText(formData, "objectives"),
      introduction: readText(formData, "introduction"),
      description: readText(formData, "description"),
      closure: readText(formData, "closure"),
      materials: readText(formData, "materials")
        .split(/\r?\n/)
        .map((material) => material.trim())
        .filter(Boolean),
    });
  };

  return (
    <form
      action={handleSubmit}
      className="mt-4 space-y-4 border-t border-slate-200 pt-4"
    >
      <div className="grid gap-4 md:grid-cols-3">
        <label className={labelClasses}>
          {labels.fields.startTime}
          <input
            type="time"
            name="startTime"
            defaultValue={activity?.startTime ?? "09:00"}
            required
            autoFocus={Boolean(activity)}
            className={inputClasses}
          />
        </label>
        <label className={labelClasses}>
          {labels.fields.title}
          <input
            type="text"
            name="title"
            defaultValue={activity?.title}
            required
            pattern={".*\\S.*"}
            className={inputClasses}
          />
        </label>
        <label className={labelClasses}>
          {labels.fields.responsible}
          <input
            type="text"
            name="responsible"
            defaultValue={activity?.responsible}
            className={inputClasses}
          />
        </label>
      </div>

      {activity && (
        <div className="grid gap-4 md:grid-cols-2">
          {detailFields.map((field) => (
            <label key={field} className={labelClasses}>
              {labels.fields[field]}
              <textarea
                name={field}
                rows={3}
                defaultValue={activity[field]}
                className={inputClasses}
              />
            </label>
          ))}
          <div className="md:col-span-2">
            <label htmlFor={materialsId} className={labelClasses}>
              {labels.fields.materials}
            </label>
            <textarea
              id={materialsId}
              name="materials"
              rows={3}
              defaultValue={activity.materials?.join("\n")}
              aria-describedby={`${materialsId}-hint`}
              className={`${inputClasses} text-sm text-slate-700`}
            />
            <p id={`${materialsId}-hint`} className="text-sm text-slate-600">
              {labels.materialsHint}
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" className="min-h-11">
          {labels.saveActivity}
        </Button>
        {activity && (
          <Button variant="secondary" className="min-h-11" onClick={onCancel}>
            {labels.cancel}
          </Button>
        )}
      </div>
    </form>
  );
};

export default BlankCanvasForm;
