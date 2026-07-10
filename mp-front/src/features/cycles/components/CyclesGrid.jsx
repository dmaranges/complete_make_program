import CycleCard from "./CycleCard";

const CyclesGrid = ({ cycles }) => {
  if (cycles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <p className="text-slate-600 text-lg mb-4">No cycles available yet</p>
        <p className="text-slate-500">Contact your group leader to create one</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {cycles.map((cycle) => (
        <CycleCard key={cycle.id} cycle={cycle} />
      ))}
    </div>
  );
};

export default CyclesGrid;
