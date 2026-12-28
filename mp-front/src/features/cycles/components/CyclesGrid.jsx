import CycleCard from "./CycleCard";

const CyclesGrid = ({ cycles, managedBranch, labels, onEdit, onDelete }) => {
  if (!cycles.length) return <p className="text-slate-600">{labels.noCycles}</p>;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cycles.map((cycle) => (
        <CycleCard
          key={cycle.id}
          cycle={cycle}
          canManage={cycle.branchId === managedBranch}
          onEdit={onEdit}
          onDelete={onDelete}
          labels={labels}
        />
      ))}
    </div>
  );
};

export default CyclesGrid;
