import { HttpError } from "./generalValidation.js";
import { roles } from "./requireStatus.js";
import { getLockedUser } from "../models/sql/User.js";
import { lockTransactionKey, withTransaction } from "../server/config/sqlDb.js";

const readPermissions = ["planning:read", "feedback:read"];
const educatorPermissions = [
  ...readPermissions,
  "schedule:save",
  "schedule:edit",
  "activity:create",
  "activity:edit",
  "activity:delete",
];

const rolePermissions = {
  [roles.GROUP_LEADER]: [...readPermissions, "feedback:create"],
  [roles.BRANCH_LEADER]: [
    ...educatorPermissions,
    "cycle:create",
    "cycle:edit",
    "cycle:delete",
    "schedule:create",
    "schedule:delete",
  ],
  [roles.EDUCATOR]: educatorPermissions,
  [roles.PROTAGONIST]: readPermissions,
};

export const can = (user, permission) =>
  rolePermissions[user.role]?.includes(permission) ?? false;

export const requirePermission = (user, permission) => {
  if (!can(user, permission)) {
    throw new HttpError(403, "FORBIDDEN", "This operation is not available for your role.");
  }
};

export const planningScope = (user) => {
  requirePermission(user, "planning:read");
  return user.branchId
    ? { scoutGroupNumber: user.scoutGroupNumber, branchId: user.branchId }
    : { scoutGroupNumber: user.scoutGroupNumber };
};

export const requireCycleScope = (user, cycle) => {
  const scope = planningScope(user);
  if (cycle.scoutGroupNumber !== scope.scoutGroupNumber ||
      (scope.branchId && cycle.branchId !== scope.branchId)) {
    throw new HttpError(403, "FORBIDDEN", "The planning resource is outside your scope.");
  }
};

export const withPlanningWrite = (pool, userId, permission, operation) =>
  withTransaction(pool, async (db) => {
    const user = await getLockedUser(db, userId);
    requirePermission(user, permission);
    // Serialize changes within the group, including cycle deletion and program creation.
    await lockTransactionKey(db, "planning:group:" + user.groupId);
    return operation(db, user);
  });

export const scheduleCapabilities = (user) => ({
  editProgram: can(user, "schedule:edit"),
  deleteProgram: can(user, "schedule:delete"),
  addActivity: can(user, "activity:create"),
  editActivity: can(user, "activity:edit"),
  removeActivity: can(user, "activity:delete"),
  readFeedback: can(user, "feedback:read"),
  addFeedback: can(user, "feedback:create"),
});
