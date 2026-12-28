import { HttpError } from "./generalValidation.js";

export const roles = {
  ADMIN: "ADMIN",
  GROUP_LEADER: "GROUP_LEADER",
  BRANCH_LEADER: "BRANCH_LEADER",
  EDUCATOR: "EDUCATOR",
  PROTAGONIST: "PROTAGONIST",
};

export const requireRole = (user, role) => {
  if (user.role !== role) {
    throw new HttpError(403, "FORBIDDEN", "This operation is not available for your role.");
  }
};
