import { useActionState } from "react";
import { Link } from "react-router-dom";
import Button, { SubmitButton } from "../../../components/Button";

const CycleCard = ({ cycle, canManage, labels, onEdit, onDelete }) => {
  const [, remove, pending] = useActionState(async () => {
    if (window.confirm(labels.confirmDeleteCycle)) await onDelete(cycle.id);
    return null;
  }, null);

  return (
    <article className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 md:p-5">
      <h2 className="text-lg font-semibold wrap-anywhere text-slate-900">{cycle.cycleName}</h2>
      <p className="text-slate-600">{cycle.branchName}</p>
      <p className="text-sm text-slate-600">{cycle.startDate} – {cycle.endDate}</p>
      <p className="self-start rounded-full bg-green-100 px-3 py-1 text-sm text-green-800">
        {cycle.status === "ACTIVE" ? labels.active : cycle.status}
      </p>
      <div className="mt-auto flex flex-wrap items-center gap-2">
        <Link className="inline-flex min-h-11 items-center rounded-md px-2 font-medium text-blue-700 underline focus-visible:outline-2" to={"/cycles/" + cycle.id + "/schedules"}>
          {labels.viewSchedules}
        </Link>
        {canManage && (
          <form action={remove} className="flex flex-wrap gap-2">
            <Button variant="secondary" disabled={pending} onClick={() => onEdit(cycle)}>{labels.editCycle}</Button>
            <SubmitButton variant="danger">{labels.deleteCycle}</SubmitButton>
          </form>
        )}
      </div>
    </article>
  );
};

export default CycleCard;
