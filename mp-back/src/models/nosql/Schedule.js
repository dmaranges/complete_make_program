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
  return schedule;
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

export const scheduleSummary = (schedule) => ({
  id: schedule._id.toHexString(),
  cycleId: schedule.cycleId.toHexString(),
  date: schedule.date,
  activityCount: schedule.activities.length,
});

export const scheduleDetail = (schedule, user) => ({
  id: schedule._id.toHexString(),
  cycleId: schedule.cycleId.toHexString(),
  date: schedule.date,
  emphasis: schedule.emphasis ?? "",
  dayGoals: schedule.dayGoals,
  activities: schedule.activities,
  capabilities: scheduleCapabilities(user),
});

export const commentForResponse = ({ _id, scheduleId, ...comment }) => ({
  id: _id.toHexString(),
  scheduleId: scheduleId.toHexString(),
  ...comment,
});
