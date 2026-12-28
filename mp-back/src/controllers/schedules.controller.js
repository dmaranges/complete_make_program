import { isDeepStrictEqual } from "node:util";
import { z } from "zod";
import { calendarDate, endpoint, HttpError, nonblankText, objectId, optionalText, parseInput, time } from "../middlewares/generalValidation.js";
import { requirePermission, withPlanningWrite } from "../middlewares/checkIsolation.js";
import { findScopedCycle } from "../models/nosql/Cycle.js";
import {
  commentForResponse, commentsCollection, findScopedSchedule, parentCycleFilter,
  scheduleDetail, scheduleFilter, schedulesCollection, scheduleSummary,
} from "../models/nosql/Schedule.js";

const activityId = nonblankText.max(128);
const scheduleParams = z.strictObject({ id: objectId });
const commentParams = scheduleParams.extend({ activityId });
const listQuery = z.strictObject({ cycleId: objectId });
const commentInput = z.strictObject({ body: nonblankText.max(4000) });
const metadata = z.strictObject({ date: calendarDate, emphasis: optionalText, dayGoals: z.array(nonblankText) });
const createInput = metadata.extend({ cycleId: objectId });

const activity = z.strictObject({
  id: activityId,
  startTime: time,
  endTime: time,
  title: nonblankText,
  responsible: optionalText,
  objectives: optionalText,
  location: optionalText,
  materials: optionalText,
  development: optionalText,
  closure: optionalText,
  resources: optionalText,
  summary: optionalText,
}).refine(({ startTime, endTime }) => startTime < endTime);

const saveInput = metadata.extend({
  activities: z.array(activity).refine((items) => new Set(items.map(({ id }) => id)).size === items.length),
});

const requireMetadataChanges = (user, previous, updated) => {
  if (previous.date !== updated.date || (previous.emphasis ?? "") !== updated.emphasis ||
      !isDeepStrictEqual(previous.dayGoals, updated.dayGoals)) {
    requirePermission(user, "schedule:edit");
  }
};

const requireActivityChanges = (user, previous, updated) => {
  const previousById = new Map(previous.map((item) => [item.id, item]));
  const updatedById = new Map(updated.map((item) => [item.id, item]));

  for (const item of updated) {
    const old = previousById.get(item.id);
    if (!old) {
      requirePermission(user, "activity:create");
    } else if (!isDeepStrictEqual(old, item)) {
      requirePermission(user, "activity:edit");
    }
  }
  for (const id of previousById.keys()) {
    if (!updatedById.has(id)) {
      requirePermission(user, "activity:delete");
    }
  }
};

const findActivitySchedule = async (db, user, { id, activityId }) => {
  const schedule = await findScopedSchedule(db, user, id);
  if (!schedule.activities.some((item) => item.id === activityId)) {
    throw new HttpError(404, "ACTIVITY_NOT_FOUND", "The activity does not exist in this program.");
  }
  return schedule;
};

/**
 * Builds handlers for scoped programs, activity updates and feedback.
 * @param {object} config - PostgreSQL pool and MongoDB planning database.
 * @returns {Object<string, import("express").RequestHandler>}
 */
export const createSchedulesController = ({ pool, planning }) => ({
  list: endpoint(async (req) => {
    requirePermission(req.user, "planning:read");
    const { cycleId } = parseInput(listQuery, req.query);
    const cycle = await findScopedCycle(planning, req.user, cycleId);
    const schedules = await schedulesCollection(planning)
      .find(parentCycleFilter(cycle)).sort({ date: 1, _id: 1 }).toArray();
    return schedules.map(scheduleSummary);
  }),
  detail: endpoint(async (req) => {
    const { id } = parseInput(scheduleParams, req.params);
    return scheduleDetail(await findScopedSchedule(planning, req.user, id), req.user);
  }),
  create: endpoint((req) => {
    const { cycleId, ...fields } = parseInput(createInput, req.body);
    return withPlanningWrite(pool, req.user.id, "schedule:create", async (_, user) => {
      const cycle = await findScopedCycle(planning, user, cycleId);
      const schedule = { ...fields, ...parentCycleFilter(cycle), activities: [], createdAt: new Date() };
      const { insertedId } = await schedulesCollection(planning).insertOne(schedule);
      return scheduleDetail({ ...schedule, _id: insertedId }, user);
    });
  }, 201),
  save: endpoint((req) => {
    const { id } = parseInput(scheduleParams, req.params);
    const fields = parseInput(saveInput, req.body);
    return withPlanningWrite(pool, req.user.id, "schedule:save", async (_, user) => {
      const schedule = await findScopedSchedule(planning, user, id);
      requireMetadataChanges(user, schedule, fields);
      requireActivityChanges(user, schedule.activities, fields.activities);
      await schedulesCollection(planning).updateOne(scheduleFilter(schedule), { $set: fields });
      return scheduleDetail({ ...schedule, ...fields }, user);
    });
  }),
  remove: endpoint((req) => {
    const { id } = parseInput(scheduleParams, req.params);
    return withPlanningWrite(pool, req.user.id, "schedule:delete", async (_, user) => {
      const schedule = await findScopedSchedule(planning, user, id);
      await schedulesCollection(planning).deleteOne(scheduleFilter(schedule));
    });
  }, 204),
  listComments: endpoint(async (req) => {
    requirePermission(req.user, "feedback:read");
    const params = parseInput(commentParams, req.params);
    const schedule = await findActivitySchedule(planning, req.user, params);
    const comments = await commentsCollection(planning)
      .find({ scheduleId: schedule._id, activityId: params.activityId }).sort({ createdAt: 1, _id: 1 }).toArray();
    return comments.map(commentForResponse);
  }),
  addComment: endpoint((req) => {
    const params = parseInput(commentParams, req.params);
    const { body } = parseInput(commentInput, req.body);
    return withPlanningWrite(pool, req.user.id, "feedback:create", async (_, user) => {
      const schedule = await findActivitySchedule(planning, user, params);
      const comment = { scheduleId: schedule._id, activityId: params.activityId, authorUserId: user.id, body, createdAt: new Date() };
      const { insertedId } = await commentsCollection(planning).insertOne(comment);
      return commentForResponse({ ...comment, _id: insertedId });
    });
  }, 201),
});
