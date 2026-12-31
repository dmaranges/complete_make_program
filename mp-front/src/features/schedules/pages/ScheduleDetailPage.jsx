import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { v4 as uuid } from "uuid";
import axiosClient, { apiErrorText, apiStatus } from "../../../core/api/axiosClient";
import { useAppDispatch, useAppSelector } from "../../../store/hooks";
import Button, { SubmitButton } from "../../../components/Button";
import ProgramLinks from "../../../components/ProgramLinks";
import { exportPDFSchedule } from "../../../utils/pdfExporter";
import { isInvalidProgramLink, programLinksForSave } from "../../../utils/programLinks";
import { activityFields, fetchScheduleDetail, removeSchedule, saveSchedule, scheduleQueryKey } from "../schedulesSlice";
import ActivitiesTable from "../components/ActivitiesTable";
import ActivityDetailForm from "../components/ActivityDetailForm";
import GoalsList from "../components/GoalsList";

const panelClass = "space-y-4 rounded-xl border border-slate-200 bg-white p-4 md:p-6";
const headingClass = "text-xl font-semibold text-slate-900";
const fieldClass = "mt-1 block min-h-11 w-full rounded-md border border-slate-300 px-3 py-2 focus-visible:outline-2 focus-visible:outline-blue-600";
const withLatestActivity = (activities, latest) =>
  activities.map((activity) => activity.id === latest?.id ? latest : activity);
const activityPayload = (activity) => Object.fromEntries(
  ["id", ...activityFields].map((field) => [field, activity[field] ?? ""]),
);
const validActivity = ({ title, startTime, endTime }) =>
  title.trim() && startTime && endTime && startTime < endTime;

/**
 * Shows the outcome of the program editor's explicit save action.
 * @param {object} props - Current save result and localized status text.
 * @returns {import("react").ReactElement|null}
 */
const SaveResult = ({ state, labels }) => {
  if (!state) return null;
  if (state.message === "saved") return <p role="status" className="mt-2 text-green-800">{labels.saved}</p>;
  const text = state.message ? labels[state.message] : apiErrorText(state.error, labels);
  return <p role="alert" className="mt-2 text-red-700">{text}</p>;
};

/**
 * Loads feedback for a saved activity and enables posting only with the server capability.
 * @param {object} props - Activity endpoint, posting capability, and labels.
 * @returns {import("react").ReactElement}
 */
const ActivityFeedback = ({ url, canComment, labels, language }) => {
  const [comments, setComments] = useState(null);
  const [error, setError] = useState(null);
  const [body, setBody] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    axiosClient.get(url, { signal: controller.signal })
      .then(({ data }) => setComments(data))
      .catch((failure) => {
        if (!controller.signal.aborted) setError(apiStatus(failure));
      });
    return () => controller.abort();
  }, [url]);

  const [writeError, submit, pending] = useActionState(async () => {
    if (!body.trim()) return 400;
    try {
      const { data } = await axiosClient.post(url, { body: body.trim() });
      setComments((current) => [...current, data]);
      setBody("");
      return null;
    } catch (failure) {
      return apiStatus(failure);
    }
  }, null);

  return (
    <section className={panelClass}>
      <h2 className={headingClass}>{labels.feedback}</h2>
      {error !== null && <p role="alert" className="text-red-700">{apiErrorText(error, labels)}</p>}
      {!comments && error === null && <p role="status">{labels.loading}</p>}
      {comments?.length === 0 && <p className="text-slate-600">{labels.noFeedback}</p>}
      {comments?.length > 0 && (
        <ul className="divide-y divide-slate-200">
          {comments.map(({ id, createdAt, body: message }) => (
            <li key={id} className="space-y-1 py-3">
              <time dateTime={createdAt} className="text-sm text-slate-600">{new Date(createdAt).toLocaleString(language)}</time>
              <p className="whitespace-pre-wrap wrap-anywhere">{message}</p>
            </li>
          ))}
        </ul>
      )}
      {canComment && comments && (
        <form className="space-y-3" action={submit}>
          <label className="block">{labels.newComment}
            <textarea className={fieldClass} required maxLength={4000} rows={3} value={body} disabled={pending} onChange={(event) => setBody(event.target.value)} />
          </label>
          <SubmitButton>{labels.comment}</SubmitButton>
          {writeError !== null && <p role="alert" className="text-red-700">{apiErrorText(writeError, labels)}</p>}
        </form>
      )}
    </section>
  );
};

/**
 * Edits the current program using its server-provided capabilities.
 * @param {object} props - Saved program, localized labels, and active language.
 * @returns {import("react").ReactElement}
 */
const ScheduleEditor = ({ schedule, labels, language }) => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const revision = useAppSelector((state) => state.schedules.revision);
  const [draft, setDraft] = useState(schedule);
  const [selectedId, setSelectedId] = useState(null);
  const [editorVersion, setEditorVersion] = useState(0);
  const latestActivity = useRef(null);
  const { capabilities } = schedule;
  const links = draft.links ?? [];
  const hasInvalidLinks = links.some(isInvalidProgramLink);
  const cyclePath = "/cycles/" + schedule.cycleId + "/schedules";
  const url = "/schedules/" + encodeURIComponent(schedule.id);
  const canSave = ["editProgram", "addActivity", "editActivity", "removeActivity"]
    .some((operation) => capabilities[operation]);

  const recordInput = useCallback((activity) => {
    latestActivity.current = activity;
  }, []);

  const commitActivity = useCallback((activity) => {
    if (latestActivity.current !== activity) return;
    setDraft((current) => ({ ...current, activities: withLatestActivity(current.activities, activity) }));
  }, []);

  const selectActivity = (id) => {
    if (latestActivity.current) commitActivity(latestActivity.current);
    latestActivity.current = null;
    setSelectedId(id);
  };

  const addActivity = () => {
    const activity = { ...activityPayload({ id: uuid() }), isNew: true };
    selectActivity(activity.id);
    setDraft((current) => ({ ...current, activities: [...current.activities, activity] }));
  };

  const removeActivity = (id) => {
    if (selectedId === id) selectActivity(null);
    setDraft((current) => ({ ...current, activities: current.activities.filter((activity) => activity.id !== id) }));
  };

  const preparePayload = () => ({
    date: draft.date,
    emphasis: draft.emphasis,
    dayGoals: draft.dayGoals.map((goal) => goal.trim()).filter(Boolean),
    links: programLinksForSave(links),
    activities: withLatestActivity(draft.activities, latestActivity.current).map(activityPayload),
  });

  const [saveState, save, saving] = useActionState(async () => {
    if (hasInvalidLinks) return null;
    const payload = preparePayload();
    if (!payload.activities.every(validActivity)) return { message: "invalidActivity" };

    try {
      const { data } = await axiosClient.put(url, payload);
      latestActivity.current = null;
      setDraft(data);
      setEditorVersion((value) => value + 1);
      dispatch(saveSchedule({ revision, schedule: data }));
      return { message: "saved" };
    } catch (failure) {
      return { error: apiStatus(failure) };
    }
  }, null);

  const [deleteError, remove, deleting] = useActionState(async () => {
    if (!window.confirm(labels.confirmDeleteProgram)) return null;
    try {
      await axiosClient.delete(url);
      dispatch(removeSchedule({ revision, cycleId: schedule.cycleId, id: schedule.id }));
      navigate(cyclePath, { replace: true });
      return null;
    } catch (failure) {
      return apiStatus(failure);
    }
  }, null);

  const selected = draft.activities.find((activity) => activity.id === selectedId);
  const feedbackUrl = selected && url + "/activities/" + encodeURIComponent(selected.id) + "/comments";
  const setMetadata = (field, value) => setDraft((current) => ({ ...current, [field]: value }));
  const exportProgram = () => {
    const program = preparePayload();
    program.activities.sort((left, right) => left.startTime.localeCompare(right.startTime));
    exportPDFSchedule(program, language, { includeActivityType: false });
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-3xl font-bold text-slate-900">{labels.program}</h1>
        <Button variant="secondary" disabled={!draft.date || hasInvalidLinks} onClick={exportProgram}>{labels.export}</Button>
      </header>
      <form action={save}>
        <fieldset disabled={saving || deleting} className="min-w-0 space-y-5">
          <section className={panelClass}>
            <div className="grid gap-4 sm:grid-cols-2">
              <label>{labels.activityDate}
                <input className={fieldClass} type="date" required readOnly={!capabilities.editProgram} value={draft.date} onChange={(event) => setMetadata("date", event.target.value)} />
              </label>
              <label>{labels.emphasis}
                <input className={fieldClass} readOnly={!capabilities.editProgram} value={draft.emphasis} onChange={(event) => setMetadata("emphasis", event.target.value)} />
              </label>
            </div>
            <h2 className={headingClass}>{labels.goals}</h2>
            <GoalsList goals={draft.dayGoals} editable={capabilities.editProgram} onChange={(goals) => setMetadata("dayGoals", goals)} labels={labels} />
          </section>
          <section className={panelClass}>
            <ProgramLinks links={links} editable={capabilities.editProgram} onChange={(items) => setMetadata("links", items)} language={language} />
          </section>
          <section className={panelClass}>
            <h2 className={headingClass}>{labels.activities}</h2>
            <ActivitiesTable activities={draft.activities} capabilities={capabilities} selectedId={selectedId} onSelect={selectActivity} onRemove={removeActivity} labels={labels} />
            {capabilities.addActivity && <Button onClick={addActivity}>{labels.addActivity}</Button>}
          </section>
          {selected && (
            <section className={panelClass}>
              <h2 className={headingClass}>{labels.selectedActivity}</h2>
              <ActivityDetailForm
                key={selected.id + ":" + editorVersion}
                activity={selected}
                editable={capabilities.editActivity || selected.isNew}
                onInput={recordInput}
                onCommit={commitActivity}
                labels={labels}
              />
            </section>
          )}
          {canSave && <SubmitButton disabled={hasInvalidLinks}>{labels.save}</SubmitButton>}
        </fieldset>
        <SaveResult state={saveState} labels={labels} />
      </form>
      {selected && !selected.isNew && capabilities.readFeedback && (
        <ActivityFeedback key={feedbackUrl} url={feedbackUrl} canComment={capabilities.addFeedback} labels={labels} language={language} />
      )}
      {capabilities.deleteProgram && (
        <form action={remove} className="space-y-2">
          <SubmitButton variant="danger" disabled={saving}>{labels.deleteProgram}</SubmitButton>
          {deleteError !== null && <p role="alert" className="text-red-700">{apiErrorText(deleteError, labels)}</p>}
        </form>
      )}
    </div>
  );
};

const ScheduleDetailPage = ({ labels, language }) => {
  const { cycleId, scheduleId } = useParams();
  const dispatch = useAppDispatch();
  const entry = useAppSelector((state) => state.schedules.details[scheduleQueryKey(scheduleId)]);

  useEffect(() => {
    dispatch(fetchScheduleDetail(scheduleId));
  }, [dispatch, scheduleId]);

  const program = entry?.data;
  const missing = program && program.cycleId !== cycleId;

  return (
    <div className="space-y-4">
      <Link to={"/cycles/" + cycleId + "/schedules"} className="inline-flex min-h-11 items-center text-blue-700 underline">{labels.programs}</Link>
      {!entry || entry.status === "pending" ? <p role="status">{labels.loading}</p> : null}
      {entry?.status === "error" && <p role="alert" className="text-red-700">{apiErrorText(entry.error, labels)}</p>}
      {missing && <p role="alert" className="text-red-700">{apiErrorText(404, labels)}</p>}
      {program && !missing && <ScheduleEditor key={scheduleId} schedule={program} labels={labels} language={language} />}
    </div>
  );
};

export default ScheduleDetailPage;
