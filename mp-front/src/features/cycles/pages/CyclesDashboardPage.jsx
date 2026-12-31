import { use, useActionState, useEffect, useState } from "react";
import axiosClient, { apiErrorText, apiStatus } from "../../../core/api/axiosClient";
import AuthContext from "../../../core/context/AuthContext";
import { planningScope } from "../../auth/authSlice";
import { useAppDispatch, useAppSelector } from "../../../store/hooks";
import Button, { SubmitButton } from "../../../components/Button";
import { fetchCycles, removeCycle, saveCycle } from "../cycleSlice";
import CyclesGrid from "../components/CyclesGrid";

const fieldClass = "mt-1 block min-h-11 w-full rounded-md border border-slate-300 px-3 py-2 focus-visible:outline-2 focus-visible:outline-blue-600";

/**
 * Edits one cycle's metadata for the current branch leader.
 * @param {object} props - Selected cycle, API callback, and local labels.
 * @returns {import("react").ReactElement}
 */
const CycleForm = ({ cycle, labels, onSave, onCancel }) => {
  const [cycleName, setCycleName] = useState(cycle?.cycleName ?? "");
  const [startDate, setStartDate] = useState(cycle?.startDate ?? "");
  const [endDate, setEndDate] = useState(cycle?.endDate ?? "");
  const [error, submit] = useActionState(async () => {
    if (!cycleName.trim() || endDate < startDate) return labels.invalidCycle;
    try {
      await onSave({ cycleName: cycleName.trim(), startDate, endDate });
      return null;
    } catch (failure) {
      return apiErrorText(apiStatus(failure), labels);
    }
  }, null);

  return (
    <form action={submit} className="space-y-4 rounded-xl border border-slate-200 p-4">
      <h2 className="text-xl font-semibold">{cycle ? labels.editCycle : labels.createCycle}</h2>
      <div className="grid gap-3 md:grid-cols-3">
        <label>{labels.cycleName}<input className={fieldClass} required maxLength="150" value={cycleName} onChange={(event) => setCycleName(event.target.value)} /></label>
        <label>{labels.cycleStart}<input className={fieldClass} type="date" required value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label>
        <label>{labels.cycleEnd}<input className={fieldClass} type="date" required min={startDate} value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label>
      </div>
      <div className="flex flex-wrap gap-2">
        <SubmitButton>{labels.save}</SubmitButton>
        <Button variant="secondary" onClick={onCancel}>{labels.cancel}</Button>
      </div>
      {error && <p role="alert" className="text-red-700">{error}</p>}
    </form>
  );
};

const CyclesDashboardPage = ({ labels }) => {
  const { user } = use(AuthContext);
  const scope = planningScope(user);
  const dispatch = useAppDispatch();
  const { byScope, revision } = useAppSelector((state) => state.cycles);
  const entry = byScope[scope];
  const status = entry?.status;
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState(null);
  const canManage = user.role === "BRANCH_LEADER";

  useEffect(() => {
    dispatch(fetchCycles(scope));
  }, [dispatch, scope]);

  const persist = async (values) => {
    const { data } = editing.id
      ? await axiosClient.patch("/cycles/" + editing.id, values)
      : await axiosClient.post("/cycles", { ...values, branchId: user.branchId });
    dispatch(saveCycle({ scope, revision, cycle: data }));
    setEditing((current) => current === editing ? null : current);
  };

  const deleteCycle = async (id) => {
    setError(null);
    try {
      await axiosClient.delete("/cycles/" + id);
      dispatch(removeCycle({ scope, revision, id }));
      setEditing((current) => current?.id === id ? null : current);
    } catch (failure) {
      const code = failure.response?.data?.code;
      setError(code === "CYCLE_HAS_SCHEDULES" ? code : apiStatus(failure));
    }
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-slate-900">{labels.cycles}</h1>
        {canManage && status === "ready" && (
          <Button onClick={() => setEditing({})}>{labels.createCycle}</Button>
        )}
      </header>
      {canManage && editing && <CycleForm key={editing.id ?? "new"} cycle={editing.id ? editing : null} labels={labels} onSave={persist} onCancel={() => setEditing(null)} />}
      {error !== null && <p role="alert" className="text-red-700">{apiErrorText(error, labels)}</p>}
      {(!status || status === "pending") && <p role="status">{labels.loading}</p>}
      {status === "error" && <p role="alert" className="text-red-700">{apiErrorText(entry.error, labels)}</p>}
      {status === "ready" && (
        <CyclesGrid
          cycles={entry.items}
          managedBranch={canManage ? user.branchId : null}
          labels={labels}
          onEdit={setEditing}
          onDelete={deleteCycle}
        />
      )}
    </div>
  );
};

export default CyclesDashboardPage;
