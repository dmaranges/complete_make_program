import { ObjectId } from "mongodb";
import { HttpError } from "../../middlewares/generalValidation.js";
import { planningScope, requireCycleScope } from "../../middlewares/checkIsolation.js";

export const cyclesCollection = (db) => db.collection("cycles");

export const cycleForResponse = ({ _id, cycleName, branchId, branchName, startDate, endDate, status, cycleObjectives = [] }) =>
  ({ id: _id.toHexString(), cycleName, branchId, branchName, startDate, endDate, status, cycleObjectives });

export const listCycles = (db, user) =>
  cyclesCollection(db).find(planningScope(user)).sort({ startDate: 1, _id: 1 }).toArray();

export const findScopedCycle = async (db, user, id) => {
  const cycle = await cyclesCollection(db).findOne({ _id: new ObjectId(id) });
  if (!cycle) {
    throw new HttpError(404, "CYCLE_NOT_FOUND", "The cycle does not exist.");
  }
  requireCycleScope(user, cycle);
  return cycle;
};

export const cycleFilter = (cycle) => ({
  _id: cycle._id,
  scoutGroupNumber: cycle.scoutGroupNumber,
  branchId: cycle.branchId,
});
