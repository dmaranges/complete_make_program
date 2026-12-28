import { z } from "zod";
import { emailAddress, endpoint, groupNumber, hasOneRecipient, nonblankText, parseInput, recipientFields, uuid } from "../middlewares/generalValidation.js";
import { requireRole, roles } from "../middlewares/requireStatus.js";
import { createGroup, listBranches, listGroups } from "../models/sql/ScoutGroup.js";
import {
  acceptInvitation, createInvitation, designateGroupLeader, listGroupMembers, listInvitations, promoteBranchLeader, toSessionProfile,
} from "../models/sql/User.js";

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
  branches: z.array(nonblankText.max(100)).min(1).max(20)
    .refine((branches) => new Set(branches).size === branches.length),
});

/**
 * Builds the protected profile, invitation and role-management handlers.
 * @param {import("pg").Pool} pool - Identity database pool.
 * @returns {Object<string, import("express").RequestHandler>}
 */
export const createUsersController = (pool) => ({
  me: endpoint((req) => toSessionProfile(req.user)),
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
  registerGroup: endpoint((req) => {
    requireRole(req.user, roles.ADMIN);
    return createGroup(pool, parseInput(groupInput, req.body));
  }, 201),
});
