import { useState, useEffect } from "react";
import { useDispatch } from "react-redux";
import { updateActivity } from "../schedulesSlice";
import useDebounce from "../hooks/useDebounce";

const ActivityDetailForm = ({ activity }) => {
  const [formData, setFormData] = useState(activity || {});
  const debouncedFormData = useDebounce(formData, 1000);
  const dispatch = useDispatch();

  useEffect(() => {
    if (activity) {
      setFormData(activity);
    }
  }, [activity]);

  useEffect(() => {
    if (debouncedFormData && debouncedFormData.id) {
      dispatch(updateActivity(debouncedFormData));
    }
  }, [debouncedFormData, dispatch]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  if (!activity) {
    return (
      <div className="text-center py-8">
        <p className="text-slate-600">Select an activity to edit</p>
      </div>
    );
  }

  return (
    <form className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Activity Title
        </label>
        <input
          type="text"
          name="title"
          value={formData.title || ""}
          onChange={handleChange}
          className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-600 outline-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Start Time
          </label>
          <input
            type="time"
            name="startTime"
            value={formData.startTime || ""}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-600 outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            End Time
          </label>
          <input
            type="time"
            name="endTime"
            value={formData.endTime || ""}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-600 outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Responsible
        </label>
        <input
          type="text"
          name="responsible"
          value={formData.responsible || ""}
          onChange={handleChange}
          className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-600 outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Objectives
        </label>
        <textarea
          name="objectives"
          value={formData.objectives || ""}
          onChange={handleChange}
          rows="3"
          className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-600 outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Location
        </label>
        <input
          type="text"
          name="location"
          value={formData.location || ""}
          onChange={handleChange}
          className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-600 outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Materials
        </label>
        <textarea
          name="materials"
          value={formData.materials || ""}
          onChange={handleChange}
          rows="2"
          className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-600 outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Development
        </label>
        <textarea
          name="development"
          value={formData.development || ""}
          onChange={handleChange}
          rows="3"
          className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-600 outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Closure
        </label>
        <textarea
          name="closure"
          value={formData.closure || ""}
          onChange={handleChange}
          rows="2"
          className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-600 outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Resources
        </label>
        <textarea
          name="resources"
          value={formData.resources || ""}
          onChange={handleChange}
          rows="2"
          className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-600 outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Summary / Concrete Idea
        </label>
        <textarea
          name="summary"
          value={formData.summary || ""}
          onChange={handleChange}
          rows="2"
          className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-600 outline-none"
        />
      </div>

      <p className="text-xs text-slate-500 mt-4">
        Changes are auto-saved after 1 second of inactivity
      </p>
    </form>
  );
};

export default ActivityDetailForm;