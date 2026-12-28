import { z } from "zod";
import { calendarDate, endpoint, HttpError, nonblankText, objectId, parseInput, uuid } from "../middlewares/generalValidation.js";
import { withPlanningWrite } from "../middlewares/checkIsolation.js";
import { findBranch } from "../models/sql/ScoutGroup.js";
import { cycleFilter, cycleForResponse, cyclesCollection, findScopedCycle, listCycles } from "../models/nosql/Cycle.js";
import { schedulesCollection } from "../models/nosql/Schedule.js";

const cycleParams = z.strictObject({ id: objectId });
const editableCycle = z.strictObject({
  cycleName: nonblankText.max(150),
  startDate: calendarDate,
  endDate: calendarDate,
});
const createInput = editableCycle.extend({ branchId: uuid });
const patchInput = editableCycle.partial().refine((fields) => Object.keys(fields).length > 0);

const requireDateOrder = ({ startDate, endDate }) => {
  if (endDate < startDate) {
    throw new HttpError(400, "INVALID_DATE_RANGE", "The cycle end date must be on or after its start date.");
  }
};

/**
 * Builds the cycle handlers for the authenticated planning API.
 * @param {object} config - PostgreSQL pool and MongoDB planning database.
 * @returns {Object<string, import("express").RequestHandler>}
 */
export const createCyclesController = ({ pool, planning }) => ({
  list: endpoint(async (req) => (await listCycles(planning, req.user)).map(cycleForResponse)),
  create: endpoint((req) => {
    const { branchId, ...fields } = parseInput(createInput, req.body);
    requireDateOrder(fields);
    return withPlanningWrite(pool, req.user.id, "cycle:create", async (db, user) => {
      if (branchId !== user.branchId) {
        throw new HttpError(403, "FORBIDDEN", "The branch is outside your scope.");
      }
      const branch = await findBranch(db, branchId);
      if (!branch) {
        throw new HttpError(404, "BRANCH_NOT_FOUND", "The scout branch does not exist.");
      }
      const cycle = {
        ...fields,
        branchId,
        branchName: branch.name,
        scoutGroupNumber: user.scoutGroupNumber,
        createdByUserId: user.id,
        status: "ACTIVE",
        createdAt: new Date(),
      };
      const { insertedId } = await cyclesCollection(planning).insertOne(cycle);
      return cycleForResponse({ ...cycle, _id: insertedId });
    });
  }, 201),
  update: endpoint((req) => {
    const { id } = parseInput(cycleParams, req.params);
    const patch = parseInput(patchInput, req.body);
    return withPlanningWrite(pool, req.user.id, "cycle:edit", async (_, user) => {
      const cycle = await findScopedCycle(planning, user, id);
      requireDateOrder({ ...cycle, ...patch });
      await cyclesCollection(planning).updateOne(cycleFilter(cycle), { $set: patch });
      return cycleForResponse({ ...cycle, ...patch });
    });
  }),
  remove: endpoint((req) => {
    const { id } = parseInput(cycleParams, req.params);
    return withPlanningWrite(pool, req.user.id, "cycle:delete", async (_, user) => {
      const cycle = await findScopedCycle(planning, user, id);
      if (await schedulesCollection(planning).findOne({ cycleId: cycle._id })) {
        throw new HttpError(409, "CYCLE_HAS_SCHEDULES", "Remove the cycle's programs before deleting it.");
      }
      await cyclesCollection(planning).deleteOne(cycleFilter(cycle));
    });
  }, 204),
});
