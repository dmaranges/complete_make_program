import { useId, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import Button from "../../../components/Button";
import { scoutBranches } from "../../../core/i18n/translations";
import {
  activityTypeRules,
  defaultActivityType,
  resolveActivityType,
} from "../activityTypes";

const inputClasses =
  "mt-1 w-full min-w-0 rounded-md border border-slate-300 px-3 py-2 focus:border-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600";

const labelClasses = "block min-w-0 text-sm font-medium text-slate-700";
const detailFields = ["objectives", "introduction", "description", "closure"];
const nonblankPattern = ".*\\S.*";

const readText = (formData, name) => (formData.get(name) ?? "").trim();

const BlankCanvasForm = ({ activity, labels, onSave, onCancel }) => {
  const materialsId = useId();
  const [type, setType] = useState(() => resolveActivityType(activity?.type));
  const { hasEducationalDetails, hasParticipatingBranches } = activityTypeRules[type];

  const handleSubmit = (formData) => {
    const updatedActivity = {
      id: activity?.id ?? uuidv4(),
      type,
      startTime: readText(formData, "startTime"),
      title: readText(formData, "title"),
      responsible: readText(formData, "responsible"),
    };

    if (hasEducationalDetails) {
      for (const field of detailFields) {
        updatedActivity[field] = readText(formData, field);
      }
      updatedActivity.materials = readText(formData, "materials")
        .split(/\r?\n/)
        .map((material) => material.trim())
        .filter(Boolean);
    }

    if (hasParticipatingBranches) {
      updatedActivity.branches = formData.getAll("branches");
    }

    onSave(updatedActivity);
    if (!activity) {
      setType(defaultActivityType);
    }
  };

  return (
    <form
      action={handleSubmit}
      className="mt-4 space-y-4 border-t border-slate-200 pt-4"
    >
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <label className={labelClasses}>
          {labels.fields.type}
          <select
            name="type"
            value={type}
            onChange={(event) => setType(event.target.value)}
            className={inputClasses}
          >
            {Object.keys(activityTypeRules).map((value) => (
              <option key={value} value={value}>
                {labels.activityTypes[value]}
              </option>
            ))}
          </select>
        </label>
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
            pattern={nonblankPattern}
            className={inputClasses}
          />
        </label>
        <label className={labelClasses}>
          {labels.fields.responsible}
          <input
            type="text"
            name="responsible"
            defaultValue={activity?.responsible}
            required
            pattern={nonblankPattern}
            className={inputClasses}
          />
        </label>
      </div>

      <fieldset
        hidden={!hasParticipatingBranches}
        disabled={!hasParticipatingBranches}
        className="min-w-0"
      >
        <legend className={labelClasses}>{labels.fields.branches}</legend>
        <div className="mt-1 grid gap-x-4 md:grid-cols-2">
          {Object.entries(scoutBranches).map(([branch, name]) => (
            <label key={branch} className="flex min-h-11 items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                name="branches"
                value={branch}
                defaultChecked={activity?.branches?.includes(branch)}
                className="size-4 accent-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600"
              />
              {name}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset
        hidden={!hasEducationalDetails}
        disabled={!hasEducationalDetails}
        className="min-w-0"
      >
        <legend className="sr-only">{labels.activityDetails}</legend>
        <div className="grid gap-4 md:grid-cols-2">
          {detailFields.map((field) => (
            <label key={field} className={labelClasses}>
              {labels.fields[field]}
              <textarea
                name={field}
                rows={3}
                defaultValue={activity?.[field]}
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
              defaultValue={activity?.materials?.join("\n")}
              aria-describedby={`${materialsId}-hint`}
              className={`${inputClasses} text-sm text-slate-700`}
            />
            <p id={`${materialsId}-hint`} className="text-sm text-slate-600">
              {labels.materialsHint}
            </p>
          </div>
        </div>
      </fieldset>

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
