import { z } from "zod";
import {
  calendarDate, emailAddress, endpoint, groupNumber, hasOneRecipient, HttpError,
  nonblankText, parseInput, recipientFields, uuid,
} from "../middlewares/generalValidation.js";
import { requireRole, roles } from "../middlewares/requireStatus.js";
import {
  createGroup, getGroupDetails, listBranches, listDistricts, listGroups, updateGroupFoundingDate, updateGroupOfficialEmail,
} from "../models/sql/ScoutGroup.js";
import {
  acceptInvitation, createInvitation, designateGroupLeader, getLockedUser,
  listGroupMembers, listInvitations, promoteBranchLeader, toSessionProfile,
} from "../models/sql/User.js";
import { withTransaction } from "../server/config/sqlDb.js";

const targetParams = z.strictObject({ id: uuid });
const invitationInput = z.strictObject({
  ...recipientFields,
  role: z.enum([roles.EDUCATOR, roles.PROTAGONIST]),
  branchId: uuid,
}).refine(hasOneRecipient);
const leaderInput = z.strictObject({
  ...recipientFields,
  scoutGroupNumber: groupNumber,
}).refine(hasOneRecipient);
const groupInput = z.strictObject({
  scoutGroupNumber: groupNumber,
  name: nonblankText.max(150),
  officialEmail: emailAddress,
  districtId: uuid,
  branches: z.array(nonblankText.max(100)).min(1).max(20)
    .refine((branches) => new Set(branches).size === branches.length),
});
const foundingDateInput = z.strictObject({
  foundingDate: calendarDate.refine((date) => !date.startsWith("0000-")).nullable(),
});
const officialEmailInput = z.strictObject({ officialEmail: emailAddress });

/**
 * Builds the protected profile, group, invitation and role-management handlers.
 * @param {import("pg").Pool} pool - Identity database pool.
 * @returns {Object<string, import("express").RequestHandler>}
 */
export const createUsersController = (pool) => ({
  me: endpoint((req) => toSessionProfile(req.user)),
  group: endpoint((req) => {
    if (!req.user.groupId) {
      throw new HttpError(403, "FORBIDDEN", "This account has no assigned scout group.");
    }
    return getGroupDetails(pool, req.user.groupId);
  }),
  setFoundingDate: endpoint((req) => {
    requireRole(req.user, roles.GROUP_LEADER);
    const { foundingDate } = parseInput(foundingDateInput, req.body);
    return withTransaction(pool, async (db) => {
      const leader = await getLockedUser(db, req.user.id);
      requireRole(leader, roles.GROUP_LEADER);
      return updateGroupFoundingDate(db, leader.groupId, foundingDate);
    });
  }),
  members: endpoint((req) => listGroupMembers(pool, req.user)),
  invitations: endpoint((req) => listInvitations(pool, req.user)),
  accept: endpoint((req) => acceptInvitation(pool, req.user.id, parseInput(targetParams, req.params).id)),
  invite: endpoint((req) => createInvitation(pool, req.user.id, parseInput(invitationInput, req.body)), 201),
  promote: endpoint((req) => promoteBranchLeader(pool, req.user.id, parseInput(targetParams, req.params).id)),
  designate: endpoint((req) => designateGroupLeader(pool, req.user.id, parseInput(leaderInput, req.body)), 201),
  branches: endpoint((req) => req.user.groupId
    ? listBranches(pool, req.user.groupId, req.user.branchId)
    : []),
  groups: endpoint((req) => {
    requireRole(req.user, roles.ADMIN);
    return listGroups(pool);
  }),
  setOfficialEmail: endpoint((req) => {
    requireRole(req.user, roles.ADMIN);
    const { id } = parseInput(targetParams, req.params);
    const { officialEmail } = parseInput(officialEmailInput, req.body);
    return updateGroupOfficialEmail(pool, id, officialEmail);
  }),
  districts: endpoint((req) => {
    requireRole(req.user, roles.ADMIN);
    return listDistricts(pool);
  }),
  registerGroup: endpoint((req) => {
    requireRole(req.user, roles.ADMIN);
    return createGroup(pool, parseInput(groupInput, req.body));
  }, 201),
});
