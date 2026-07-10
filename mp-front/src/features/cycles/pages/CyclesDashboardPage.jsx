import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchCycles } from "../cycleSlice";
import CyclesGrid from "../components/CyclesGrid";

const CyclesDashboardPage = () => {
  const dispatch = useDispatch();
  const { items: cycles, loading } = useSelector((state) => state.cycles);

  useEffect(() => {
    if (cycles.length === 0) {
      dispatch(fetchCycles());
    }
  }, [dispatch, cycles.length]);

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-slate-900 mb-2">My Cycles</h1>
        <p className="text-slate-600">
          View and manage your scout program cycles
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <p className="text-slate-600">Loading cycles...</p>
        </div>
      ) : (
        <CyclesGrid cycles={cycles} />
      )}
    </div>
  );
};

export default CyclesDashboardPage;
