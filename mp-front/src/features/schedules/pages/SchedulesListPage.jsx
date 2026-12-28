import { use, useActionState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axiosClient, { apiErrorText, apiStatus } from "../../../core/api/axiosClient";
import AuthContext from "../../../core/context/AuthContext";
import { useAppDispatch, useAppSelector } from "../../../store/hooks";
import Button, { SubmitButton } from "../../../components/Button";
import { planningScope } from "../../auth/authSlice";
import { fetchCycles } from "../../cycles/cycleSlice";
import { fetchSchedules, saveSchedule, scheduleQueryKey } from "../schedulesSlice";
import { exportPDFProgramList } from "../../../utils/pdfExporter";

const fieldClass = "mt-1 block min-h-11 w-full rounded-md border border-slate-300 px-3 py-2 focus-visible:outline-2 focus-visible:outline-blue-600";

/**
 * Displays the program summaries from the selected cycle.
 * @param {object} props - Programs, cycle program path and localized labels.
 * @returns {import("react").ReactElement}
 */
const ProgramCards = ({ programs, path, labels }) => {
  if (!programs.length) return <p className="text-slate-600">{labels.noPrograms}</p>;

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {programs.map((schedule) => (
        <li key={schedule.id} className="rounded-xl border border-slate-200 p-4">
          <h2 className="text-lg font-semibold"><time dateTime={schedule.date}>{schedule.date}</time></h2>
          <p className="mt-1 text-slate-600">{labels.activityCount}: {schedule.activityCount}</p>
          <Link to={path + "/" + schedule.id} className="mt-2 inline-flex min-h-11 items-center text-blue-700 underline">{labels.viewProgram}</Link>
        </li>
      ))}
    </ul>
  );
};

const SchedulesListPage = ({ labels, language }) => {
  const { cycleId } = useParams();
  const { user } = use(AuthContext);
  const scope = planningScope(user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const cycles = useAppSelector((state) => state.cycles.byScope[scope]?.items);
  const entry = useAppSelector((state) => state.schedules.lists[scheduleQueryKey(cycleId)]);
  const status = entry?.status;
  const programs = status === "ready" ? entry.data : [];
  const revision = useAppSelector((state) => state.schedules.revision);
  const cycle = cycles?.find((item) => item.id === cycleId);
  const canCreate = user.role === "BRANCH_LEADER" && cycle?.branchId === user.branchId;
  const path = "/cycles/" + cycleId + "/schedules";

  useEffect(() => {
    dispatch(fetchSchedules(cycleId));
    dispatch(fetchCycles(scope));
  }, [cycleId, dispatch, scope]);

  const [error, createProgram] = useActionState(async (_, fields) => {
    try {
      const { data } = await axiosClient.post("/schedules", {
        cycleId,
        date: fields.get("date"),
        emphasis: fields.get("emphasis").trim(),
        dayGoals: [],
      });
      dispatch(saveSchedule({ revision, schedule: data }));
      navigate(path + "/" + data.id);
      return null;
    } catch (failure) {
      return apiStatus(failure);
    }
  }, null);

  return (
    <div className="space-y-5">
      <Link to="/cycles" className="inline-flex min-h-11 items-center text-blue-700 underline">{labels.cycles}</Link>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">{labels.programs}</h1>
          {cycle && <p className="mt-1 text-slate-600">{cycle.cycleName} · {cycle.branchName}</p>}
        </div>
        {programs.length > 0 && <Button variant="secondary" onClick={() => exportPDFProgramList(programs, cycle?.cycleName, language)}>{labels.export}</Button>}
      </header>
      {canCreate && status === "ready" && (
        <form key={cycleId} action={createProgram} className="space-y-3 rounded-xl border border-slate-200 p-4">
          <h2 className="text-xl font-semibold">{labels.createProgram}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>{labels.activityDate}<input className={fieldClass} type="date" name="date" required /></label>
            <label>{labels.emphasis}<input className={fieldClass} name="emphasis" /></label>
          </div>
          <SubmitButton>{labels.createProgram}</SubmitButton>
          {error !== null && <p role="alert" className="text-red-700">{apiErrorText(error, labels)}</p>}
        </form>
      )}
      {(!status || status === "pending") && <p role="status">{labels.loading}</p>}
      {status === "error" && <p role="alert" className="text-red-700">{apiErrorText(entry.error, labels)}</p>}
      {status === "ready" && <ProgramCards programs={programs} path={path} labels={labels} />}
    </div>
  );
};

export default SchedulesListPage;
