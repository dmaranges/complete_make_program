import { exportPDFSchedule } from "../../../utils/pdfExporter";

const ExportPDFButton = ({ formId, activities, goals, language, label }) => {
  const handleExport = (event) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const date = fields.get("date");
    if (!date) {
      return;
    }
    const emphasis = (fields.get("emphasis") ?? "").trim();
    exportPDFSchedule({ date, emphasis, dayGoals: goals, activities }, language);
  };

  return (
    <form id={formId} onSubmit={handleExport}>
      <button
        type="submit"
        className="w-full px-4 py-3 bg-green-600 text-white font-semibold rounded-md hover:bg-green-700 transition flex items-center justify-center gap-2"
      >
        <span aria-hidden="true" className="text-lg">📥</span>
        {label}
      </button>
    </form>
  );
};

export default ExportPDFButton;
