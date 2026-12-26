import { exportPDFSchedule } from "../../../utils/pdfExporter";

const ExportPDFButton = ({ activities, goals, language, label }) => {
  const handleExport = () => {
    exportPDFSchedule({ dayGoals: goals, activities }, language);
  };

  return (
    <button
      type="button"
      onClick={handleExport}
      className="w-full px-4 py-3 bg-green-600 text-white font-semibold rounded-md hover:bg-green-700 transition flex items-center justify-center gap-2"
    >
      <span aria-hidden="true" className="text-lg">📥</span>
      {label}
    </button>
  );
};

export default ExportPDFButton;
