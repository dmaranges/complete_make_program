import { randomUUID } from "node:crypto";
import { HttpError } from "../../middlewares/generalValidation.js";
import { requireRole, roles } from "../../middlewares/requireStatus.js";
import { lockTransactionKey, withTransaction } from "../../server/config/sqlDb.js";
import { findBranch, findGroup } from "./ScoutGroup.js";

const sessionUserSelect = `SELECT u.id, u.email, u.full_name AS "fullName", u.avatar_url AS avatar,
    a.role, a.scout_group_id AS "groupId", g.group_number AS "scoutGroupNumber", a.branch_id AS "branchId"
  FROM users AS u LEFT JOIN role_assignments AS a ON a.user_id = u.id
  LEFT JOIN scout_groups AS g ON g.id = a.scout_group_id`;

export const getSessionUser = async (db, id) => {
  const { rows } = await db.query(sessionUserSelect + " WHERE u.id = $1", [id]);
  return rows[0];
};

export const toSessionProfile = ({ id, email, fullName, avatar, role, scoutGroupNumber, branchId }) =>
  ({ id, email, fullName, avatar, role, scoutGroupNumber, branchId });

export const listGroupMembers = async (db, actor) => {
  requireRole(actor, roles.GROUP_LEADER);
  const { rows } = await db.query(
    sessionUserSelect + " WHERE a.scout_group_id = $1 AND a.branch_id IS NOT NULL ORDER BY u.full_name, u.id",
    [actor.groupId],
  );
  return rows.map(toSessionProfile);
};

export const getLockedUser = async (db, id) => {
  const result = await db.query("SELECT id FROM users WHERE id = $1 FOR UPDATE", [id]);
  if (result.rowCount === 0) {
    throw new HttpError(404, "USER_NOT_FOUND", "The profile does not exist.");
  }
  return getSessionUser(db, id);
};

const lockEmail = (db, email) => lockTransactionKey(db, "identity:email:" + email);

const setAssignment = (db, id, role, groupId = null, branchId = null) =>
  db.query(
    `INSERT INTO role_assignments (user_id, role, scout_group_id, branch_id)
     VALUES ($1, $2, $3, $4) ON CONFLICT (user_id) DO UPDATE
     SET role = EXCLUDED.role, scout_group_id = EXCLUDED.scout_group_id, branch_id = EXCLUDED.branch_id`,
    [id, role, groupId, branchId],
  );

const groupLeaderDepartureConflict = async (db, user) => {
  // Serialize departures so two leaders cannot leave the group without an active leader.
  await lockTransactionKey(db, "identity:group-leadership:" + user.groupId);
  const { rowCount } = await db.query(
    "SELECT 1 FROM role_assignments WHERE scout_group_id = $1 AND role = $2 AND user_id <> $3 LIMIT 1",
    [user.groupId, roles.GROUP_LEADER, user.id],
  );
  if (rowCount === 0) {
    return new HttpError(409, "GROUP_LEADER_SUCCESSOR_REQUIRED", "The group needs another active group leader.");
  }
  return null;
};

const branchLeaderTransferConflict = async (db, user) => {
  const { rows: [group] } = await db.query(
    'SELECT lower(btrim(official_email)) AS "officialEmail" FROM scout_groups WHERE id = $1 FOR SHARE',
    [user.groupId],
  );
  if (group?.officialEmail === user.email) {
    return new HttpError(409, "OFFICIAL_GROUP_EMAIL", "An administrator must update the official group email before the transfer.");
  }
  return null;
};

const assignmentConflict = async (db, user, role, groupId) => {
  if (user.role === roles.ADMIN && role !== roles.ADMIN) {
    return new HttpError(409, "ADMIN_ASSIGNMENT", "An administrator cannot be reassigned by this operation.");
  }
  if (user.role === roles.GROUP_LEADER && (role !== roles.GROUP_LEADER || groupId !== user.groupId)) {
    return groupLeaderDepartureConflict(db, user);
  }
  if (user.role === roles.BRANCH_LEADER && groupId && groupId !== user.groupId) {
    return branchLeaderTransferConflict(db, user);
  }
  return null;
};

const changeAssignment = async (db, user, role, groupId = null, branchId = null) => {
  const conflict = await assignmentConflict(db, user, role, groupId);
  if (conflict) throw conflict;
  await setAssignment(db, user.id, role, groupId, branchId);
};

const identityConflict = () =>
  new HttpError(409, "IDENTITY_CONFLICT", "This email is associated with a different profile.");

const saveGoogleIdentity = async (db, { subject, email, fullName, avatar }) => {
  await lockTransactionKey(db, "identity:google:" + subject);
  await lockEmail(db, email);
  const { rows: [existing] } = await db.query(
    "SELECT id FROM users WHERE google_id = $1 FOR UPDATE",
    [subject],
  );
  if (existing) {
    await db.query("UPDATE users SET email = $2, full_name = $3, avatar_url = $4 WHERE id = $1",
      [existing.id, email, fullName, avatar]);
    return existing.id;
  }

  const { rows: [created] } = await db.query(
    `INSERT INTO users (id, google_id, email, full_name, avatar_url) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (email) DO UPDATE
     SET google_id = EXCLUDED.google_id, full_name = EXCLUDED.full_name, avatar_url = EXCLUDED.avatar_url
     WHERE users.google_id IS NULL RETURNING id`,
    [randomUUID(), subject, email, fullName, avatar],
  );
  if (!created) {
    throw identityConflict();
  }
  return created.id;
};

export const signInProfile = async (pool, identity) => {
  try {
    return await withTransaction(pool, async (db) => {
      const id = await saveGoogleIdentity(db, identity);
      const user = await getSessionUser(db, id);
      const { rows: [designation] } = await db.query(
        'SELECT scout_group_id AS "groupId" FROM group_leader_designations WHERE email = $1 FOR UPDATE',
        [identity.email],
      );
      if (!designation || await assignmentConflict(db, user, roles.GROUP_LEADER, designation.groupId)) {
        return user;
      }
      await setAssignment(db, id, roles.GROUP_LEADER, designation.groupId);
      await db.query("DELETE FROM group_leader_designations WHERE email = $1", [identity.email]);
      return getSessionUser(db, id);
    });
  } catch (error) {
    if (error.code === "23505") {
      throw identityConflict();
    }
    throw error;
  }
};

export const provisionAdministrator = (pool, email) =>
  withTransaction(pool, async (db) => {
    await lockEmail(db, email);
    const { rows: [user] } = await db.query(
      "INSERT INTO users (id, email) VALUES ($1, $2) ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email RETURNING id",
      [randomUUID(), email],
    );
    await db.query("DELETE FROM group_leader_designations WHERE email = $1", [email]);
    await changeAssignment(db, await getSessionUser(db, user.id), roles.ADMIN);
    return user.id;
  });

const findDesignationTarget = async (db, { userId, email }) => {
  if (userId) {
    return getLockedUser(db, userId);
  }
  await lockEmail(db, email);
  const { rows: [profile] } = await db.query("SELECT id FROM users WHERE email = $1 FOR UPDATE", [email]);
  return profile && getSessionUser(db, profile.id);
};

export const designateGroupLeader = (pool, actorId, input) =>
  withTransaction(pool, async (db) => {
    requireRole(await getLockedUser(db, actorId), roles.ADMIN);
    const group = await findGroup(db, input.scoutGroupNumber);
    if (!group) {
      throw new HttpError(404, "GROUP_NOT_FOUND", "The scout group does not exist.");
    }
    const target = await findDesignationTarget(db, input);
    if (!target) {
      await db.query(
        `INSERT INTO group_leader_designations (email, scout_group_id) VALUES ($1, $2)
         ON CONFLICT (email) DO UPDATE SET scout_group_id = EXCLUDED.scout_group_id`,
        [input.email, group.id],
      );
      return { email: input.email, role: roles.GROUP_LEADER, scoutGroupNumber: group.scoutGroupNumber };
    }
    await changeAssignment(db, target, roles.GROUP_LEADER, group.id);
    return toSessionProfile(await getSessionUser(db, target.id));
  });

const requireGroup = (user, groupId) => {
  if (user.groupId !== groupId) {
    throw new HttpError(403, "FORBIDDEN", "The operation is outside your scout group.");
  }
};

export const promoteBranchLeader = (pool, actorId, targetId) =>
  withTransaction(pool, async (db) => {
    const actor = await getLockedUser(db, actorId);
    requireRole(actor, roles.GROUP_LEADER);
    const target = await getLockedUser(db, targetId);
    requireGroup(actor, target.groupId);
    if (target.role === roles.BRANCH_LEADER) {
      return toSessionProfile(target);
    }
    requireRole(target, roles.EDUCATOR);
    await changeAssignment(db, target, roles.BRANCH_LEADER, target.groupId, target.branchId);
    return toSessionProfile(await getSessionUser(db, targetId));
  });

export const createInvitation = (pool, actorId, input) =>
  withTransaction(pool, async (db) => {
    const actor = await getLockedUser(db, actorId);
    requireRole(actor, roles.GROUP_LEADER);
    const branch = await findBranch(db, input.branchId);
    if (!branch) {
      throw new HttpError(404, "BRANCH_NOT_FOUND", "The scout branch does not exist.");
    }
    requireGroup(actor, branch.groupId);
    if (input.userId && !await getSessionUser(db, input.userId)) {
      throw new HttpError(404, "USER_NOT_FOUND", "The profile does not exist.");
    }
    const { rows: [invitation] } = await db.query(
      `INSERT INTO invitations
       (id, issuer_id, recipient_user_id, recipient_email, role, scout_group_id, branch_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT DO NOTHING
       RETURNING id, role, recipient_user_id AS "userId", recipient_email AS email,
                 branch_id AS "branchId", created_at AS "createdAt"`,
      [randomUUID(), actorId, input.userId ?? null, input.email ?? null, input.role, branch.groupId, branch.id],
    );
    if (!invitation) {
      throw new HttpError(409, "INVITATION_EXISTS", "The invitation is already pending.");
    }
    return { ...invitation, scoutGroupNumber: branch.scoutGroupNumber, branchName: branch.name };
  });

export const listInvitations = async (db, { id, email }) => {
  const { rows } = await db.query(
    `SELECT i.id, i.role, i.branch_id AS "branchId", b.name AS "branchName",
            g.group_number AS "scoutGroupNumber", g.group_name AS "groupName", i.created_at AS "createdAt"
       FROM invitations AS i JOIN scout_groups AS g ON g.id = i.scout_group_id
       JOIN scout_branches AS b ON b.id = i.branch_id
       WHERE i.accepted_at IS NULL AND (i.recipient_user_id = $1 OR i.recipient_email = $2)
       ORDER BY i.created_at`,
    [id, email],
  );
  return rows;
};

export const acceptInvitation = (pool, userId, invitationId) =>
  withTransaction(pool, async (db) => {
    const user = await getLockedUser(db, userId);
    const { rows: [invitation] } = await db.query(
      `SELECT role, scout_group_id AS "groupId", branch_id AS "branchId", accepted_by AS "acceptedBy"
         FROM invitations
         WHERE id = $1 AND (recipient_user_id = $2 OR recipient_email = $3 OR accepted_by = $2)
         FOR UPDATE`,
      [invitationId, userId, user.email],
    );
    if (!invitation || (invitation.acceptedBy && invitation.acceptedBy !== userId)) {
      throw new HttpError(404, "INVITATION_NOT_FOUND", "The invitation does not exist.");
    }
    if (invitation.acceptedBy) {
      return toSessionProfile(user);
    }
    await changeAssignment(db, user, invitation.role, invitation.groupId, invitation.branchId);
    await db.query("UPDATE invitations SET accepted_by = $2, accepted_at = now() WHERE id = $1",
      [invitationId, userId]);
    return toSessionProfile(await getSessionUser(db, userId));
  });
