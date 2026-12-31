import { exportPDFSchedule } from "../../../utils/pdfExporter";
import { isInvalidProgramLink } from "../../../utils/programLinks";

const ExportPDFButton = ({ formId, activities, goals, links, language, label }) => {
  const hasInvalidLinks = links.some(isInvalidProgramLink);
  const handleExport = (event) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const date = fields.get("date");
    if (!date || hasInvalidLinks) {
      return;
    }
    const emphasis = (fields.get("emphasis") ?? "").trim();
    exportPDFSchedule({ date, emphasis, dayGoals: goals, links, activities }, language);
  };

  return (
    <form id={formId} onSubmit={handleExport}>
      <button
        type="submit"
        disabled={hasInvalidLinks}
        className="w-full px-4 py-3 bg-green-600 text-white font-semibold rounded-md hover:bg-green-700 transition flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span aria-hidden="true" className="text-lg">📥</span>
        {label}
      </button>
    </form>
  );
};

export default ExportPDFButton;
