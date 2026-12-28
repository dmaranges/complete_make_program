import { createAction } from "@reduxjs/toolkit";

export const resetPrivateData = createAction("auth/resetPrivateData");

export const planningScope = (user) => {
  if (!user?.scoutGroupNumber) return null;
  if (user.role === "GROUP_LEADER") return user.scoutGroupNumber + ":group";
  if (["BRANCH_LEADER", "EDUCATOR", "PROTAGONIST"].includes(user.role) && user.branchId) {
    return user.scoutGroupNumber + ":" + user.branchId;
  }
  return null;
};

export const assignmentKey = (user) =>
  JSON.stringify([user?.id, user?.role, user?.scoutGroupNumber, user?.branchId]);
