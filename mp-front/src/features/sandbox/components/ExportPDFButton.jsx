import { exportPDFSchedule } from "../../../utils/pdfExporter";

const ExportPDFButton = ({ activities, goals }) => {
  const handleExport = () => {
    exportPDFSchedule({
      dayGoals: goals,
      activities: activities,
    });
  };

  return (
    <button
      onClick={handleExport}
      className="w-full px-4 py-3 bg-green-600 text-white font-semibold rounded-md hover:bg-green-700 transition flex items-center justify-center gap-2"
    >
      <span className="text-lg">📥</span>
      Export to PDF
    </button>
  );
};

export default ExportPDFButton;
