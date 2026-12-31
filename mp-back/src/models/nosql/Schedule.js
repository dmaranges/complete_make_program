import { ObjectId } from "mongodb";
import { HttpError } from "../../middlewares/generalValidation.js";
import { requirePermission, scheduleCapabilities } from "../../middlewares/checkIsolation.js";
import { findScopedCycle } from "./Cycle.js";

export const schedulesCollection = (db) => db.collection("schedules");
export const commentsCollection = (db) => db.collection("activityComments");

export const findScopedSchedule = async (db, user, id) => {
  requirePermission(user, "planning:read");
  const schedule = await schedulesCollection(db).findOne({ _id: new ObjectId(id) });
  if (!schedule) {
    throw new HttpError(404, "SCHEDULE_NOT_FOUND", "The program does not exist.");
  }
  const cycle = await findScopedCycle(db, user, schedule.cycleId);
  if (schedule.scoutGroupNumber !== cycle.scoutGroupNumber) {
    throw new HttpError(403, "FORBIDDEN", "The program is outside your scope.");
  }
  return { schedule, cycle };
};

export const parentCycleFilter = (cycle) => ({
  cycleId: cycle._id,
  scoutGroupNumber: cycle.scoutGroupNumber,
});

export const scheduleFilter = (schedule) => ({
  _id: schedule._id,
  cycleId: schedule.cycleId,
  scoutGroupNumber: schedule.scoutGroupNumber,
});

const isOutsideCycleRange = (date, cycle) => date < cycle.startDate || date > cycle.endDate;

export const normalizeDayGoals = (goals = []) => goals.map((goal) => typeof goal === "string"
  ? { text: goal, cycleObjectiveId: null }
  : { text: goal.text, cycleObjectiveId: goal.cycleObjectiveId ?? null });

const uniqueGoalsByText = (goals) => {
  const uniqueGoals = new Map();
  for (const goal of goals) {
    uniqueGoals.set(goal.text, uniqueGoals.has(goal.text) ? null : goal);
  }
  return uniqueGoals;
};

export const resolveDayGoals = (submitted, saved) => {
  const unchanged = submitted.length === saved.length &&
    submitted.every((goal, index) => typeof goal === "string" && goal === saved[index].text);
  if (unchanged) return saved;

  const normalized = normalizeDayGoals(submitted);
  const uniqueSaved = uniqueGoalsByText(saved);
  const uniqueSubmitted = uniqueGoalsByText(normalized);

  // Preserve links when the legacy editor sends back uniquely identifiable goals as text.
  return normalized.map((goal, index) => {
    if (typeof submitted[index] !== "string" || !uniqueSubmitted.get(goal.text)) return goal;
    return { ...goal, cycleObjectiveId: uniqueSaved.get(goal.text)?.cycleObjectiveId ?? null };
  });
};

export const listCycleObjectiveUsage = async (db, cycle) => {
  const usedByObjective = new Map((cycle.cycleObjectives ?? []).map(({ id }) => [id, []]));
  if (usedByObjective.size === 0) return [];

  const programs = await schedulesCollection(db).find({
    ...parentCycleFilter(cycle),
    "dayGoals.cycleObjectiveId": { $in: [...usedByObjective.keys()] },
  }, {
    projection: { _id: 1, date: 1, emphasis: 1, "dayGoals.cycleObjectiveId": 1 },
  }).sort({ date: 1, _id: 1 }).toArray();

  for (const program of programs) {
    const linkedObjectives = new Set(program.dayGoals.map((goal) => goal?.cycleObjectiveId));
    const details = { id: program._id.toHexString(), date: program.date, emphasis: program.emphasis ?? "" };
    for (const id of linkedObjectives) {
      usedByObjective.get(id)?.push(details);
    }
  }

  return Array.from(usedByObjective, ([cycleObjectiveId, linkedPrograms]) =>
    ({ cycleObjectiveId, programCount: linkedPrograms.length, programs: linkedPrograms }));
};

export const scheduleSummary = (schedule, cycle) => ({
  id: schedule._id.toHexString(),
  cycleId: schedule.cycleId.toHexString(),
  date: schedule.date,
  isOutsideCycleRange: isOutsideCycleRange(schedule.date, cycle),
  activityCount: schedule.activities.length,
});

export const scheduleDetail = (schedule, user, cycle) => {
  const dayGoalDetails = normalizeDayGoals(schedule.dayGoals);
  return {
    id: schedule._id.toHexString(),
    cycleId: schedule.cycleId.toHexString(),
    date: schedule.date,
    isOutsideCycleRange: isOutsideCycleRange(schedule.date, cycle),
    emphasis: schedule.emphasis ?? "",
    dayGoals: dayGoalDetails.map(({ text }) => text),
    dayGoalDetails,
    links: schedule.links ?? [],
    activities: schedule.activities,
    capabilities: scheduleCapabilities(user),
  };
};

export const commentForResponse = ({ _id, scheduleId, ...comment }) => ({
  id: _id.toHexString(),
  scheduleId: scheduleId.toHexString(),
  ...comment,
});
