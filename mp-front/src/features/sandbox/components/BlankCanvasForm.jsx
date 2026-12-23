import { v4 as uuidv4 } from "uuid";
import Button from "../../../components/Button";

const inputClasses =
  "mt-1 w-full min-w-0 rounded-md border border-slate-300 px-3 py-2 focus:border-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600";

const BlankCanvasForm = ({ onAddActivity }) => {
  const handleSubmit = (formData) => {
    onAddActivity({
      id: uuidv4(),
      startTime: formData.get("startTime"),
      title: formData.get("title").trim(),
      responsible: formData.get("responsible").trim(),
    });
  };

  return (
    <form
      action={handleSubmit}
      className="mt-4 space-y-4 border-t border-slate-200 pt-4"
    >
      <div className="grid gap-4 md:grid-cols-3">
        <label className="block min-w-0 text-sm font-medium text-slate-700">
          Start Time
          <input
            type="time"
            name="startTime"
            defaultValue="09:00"
            required
            className={inputClasses}
          />
        </label>
        <label className="block min-w-0 text-sm font-medium text-slate-700">
          Activity Name
          <input
            type="text"
            name="title"
            required
            pattern={".*\\S.*"}
            className={inputClasses}
          />
        </label>
        <label className="block min-w-0 text-sm font-medium text-slate-700">
          Responsible Person
          <input type="text" name="responsible" className={inputClasses} />
        </label>
      </div>

      <Button type="submit" className="min-h-11">
        Save Activity
      </Button>
    </form>
  );
};

export default BlankCanvasForm;
