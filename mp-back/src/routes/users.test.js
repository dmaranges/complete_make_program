import { jest } from "@jest/globals";
import request from "supertest";
import { createApp } from "../app.js";
import { issueAccessToken } from "../middlewares/requireAuth.js";

const userId = "00000000-0000-4000-8000-000000000001";
const inviteId = "00000000-0000-4000-8000-000000000002";
const branchId = "00000000-0000-4000-8000-000000000003";
const groupId = "00000000-0000-4000-8000-000000000004";
const identity = { id: userId, email: "educator@example.test", fullName: "Educator", avatar: null };
const originGroupId = "00000000-0000-4000-8000-000000000007";
const originBranchId = "00000000-0000-4000-8000-000000000008";
const noAssignment = { role: null, groupId: null, scoutGroupNumber: null, branchId: null };
const invitedAssignment = { role: "EDUCATOR", groupId, scoutGroupNumber: 1, branchId };

const setup = ({
  invite = false, verified = true, initialAssignment = noAssignment,
  hasSuccessor = false, officialEmail = "group@example.test",
} = {}) => {
  let accepted = false;
  let assignment = initialAssignment;
  const query = jest.fn(async (sql, values) => {
    if (sql.includes("WHERE google_id =")) {
      return { rows: [{ id: userId }] };
    }
    if (sql.includes("SELECT id FROM users WHERE id")) {
      return { rowCount: 1, rows: [{ id: userId }] };
    }
    if (sql.includes('u.full_name AS "fullName"')) {
      return { rows: [{ ...identity, ...assignment }] };
    }
    if (sql.includes("FROM invitations") && invite) {
      return { rows: [{ ...invitedAssignment, acceptedBy: accepted ? userId : null }] };
    }
    if (sql.startsWith("SELECT 1 FROM role_assignments")) {
      return { rowCount: hasSuccessor ? 1 : 0 };
    }
    if (sql.startsWith("SELECT lower(btrim(official_email))")) {
      return { rows: [{ officialEmail }] };
    }
    if (sql.includes("INSERT INTO role_assignments")) {
      const [, role, assignedGroup, assignedBranch] = values;
      assignment = { role, groupId: assignedGroup, scoutGroupNumber: 1, branchId: assignedBranch };
    }
    if (sql.startsWith("UPDATE invitations SET accepted_by")) {
      accepted = true;
    }
    return { rows: [] };
  });
  const pool = { query, connect: async () => ({ query, release: () => {} }) };
  const config = {
    pool,
    jwtSecret: "a-session-secret-reserved-for-test-fixtures",
    jwtExpiresIn: "1h",
    corsOrigins: [],
    verifyGoogleCredential: async () => ({
      sub: "verified-google-subject",
      email: identity.email,
      email_verified: verified,
      name: identity.fullName,
    }),
  };
  return { app: createApp(config), token: issueAccessToken(userId, config), query };
};

test("Google sign-in returns an application session and profile", async () => {
  const { app } = setup();
  const login = await request(app).post("/auth/google").send({ credential: "id-token" }).expect(200);
  expect(login.body.token).toEqual(expect.any(String));
  expect(login.body.user).toMatchObject({ id: userId, email: identity.email, role: null });
  const profile = await request(app).get("/api/v1/users/me")
    .set("Authorization", "Bearer " + login.body.token).expect(200);
  expect(profile.body).toEqual(login.body.user);
});

test("unverified Google email is rejected before looking up a profile", async () => {
  const { app, query } = setup({ verified: false });
  await request(app).post("/auth/google").send({ credential: "id-token" }).expect(401);
  expect(query).not.toHaveBeenCalled();
});

test("the API requires a valid application token", async () => {
  const { app } = setup();
  await request(app).get("/api/v1/users/me").expect(401);
});

test("accepting an addressed invitation activates one role and is safe to retry", async () => {
  const { app, token, query } = setup({ invite: true });
  const path = "/api/v1/users/me/invitations/" + inviteId + "/accept";
  const first = await request(app).post(path).set("Authorization", "Bearer " + token).expect(200);
  const retry = await request(app).post(path).set("Authorization", "Bearer " + token).expect(200);
  expect(first.body).toMatchObject({ role: "EDUCATOR", scoutGroupNumber: 1, branchId });
  expect(retry.body).toEqual(first.body);
  expect(query.mock.calls.filter(([sql]) => sql.includes("INSERT INTO role_assignments"))).toHaveLength(1);
});

test("an unrelated invitation is unavailable to the caller", async () => {
  const { app, token, query } = setup();
  await request(app).post("/api/v1/users/me/invitations/" + inviteId + "/accept")
    .set("Authorization", "Bearer " + token).expect(404);
  expect(query.mock.calls.some(([sql]) => sql.includes("INSERT INTO role_assignments"))).toBe(false);
});

const originAssignment = (role) => ({
  role, groupId: originGroupId, scoutGroupNumber: 2,
  branchId: role === "GROUP_LEADER" ? null : originBranchId,
});
const acceptPath = "/api/v1/users/me/invitations/" + inviteId + "/accept";

test.each(["EDUCATOR", "PROTAGONIST", "BRANCH_LEADER"])(
  "accepting an invitation replaces the %s assignment with the destination group's assignment",
  async (role) => {
    const { app, token, query } = setup({ invite: true, initialAssignment: originAssignment(role) });
    const auth = "Bearer " + token;
    const response = await request(app).post(acceptPath).set("Authorization", auth).expect(200);
    expect(response.body).toMatchObject({ role: "EDUCATOR", scoutGroupNumber: 1, branchId });
    expect(query.mock.calls.filter(([sql]) => sql.includes("ON CONFLICT (user_id) DO UPDATE"))
      .map(([, values]) => values)).toEqual([[userId, "EDUCATOR", groupId, branchId]]);
    const me = await request(app).get("/api/v1/users/me").set("Authorization", auth).expect(200);
    expect(me.body).toEqual(response.body);
  },
);

test.each([
  ["GROUP_LEADER", {}, "GROUP_LEADER_SUCCESSOR_REQUIRED"],
  ["BRANCH_LEADER", { officialEmail: identity.email }, "OFFICIAL_GROUP_EMAIL"],
  ["ADMIN", {}, "ADMIN_ASSIGNMENT"],
])("blocks an ineligible %s transfer and leaves the invitation pending", async (role, options, code) => {
  const { app, token, query } = setup({ invite: true, initialAssignment: originAssignment(role), ...options });
  const response = await request(app).post(acceptPath).set("Authorization", "Bearer " + token).expect(409);
  expect(response.body.code).toBe(code);
  expect(query.mock.calls.some(([sql]) => sql.includes("INSERT INTO role_assignments") ||
    sql.startsWith("UPDATE invitations SET accepted_by"))).toBe(false);
});

test("a group leader can transfer when another leader is active in the origin group", async () => {
  const { app, token, query } = setup({
    invite: true, initialAssignment: originAssignment("GROUP_LEADER"), hasSuccessor: true,
  });
  const response = await request(app).post(acceptPath).set("Authorization", "Bearer " + token).expect(200);
  expect(response.body).toMatchObject({ role: "EDUCATOR", scoutGroupNumber: 1, branchId });
  expect(query.mock.calls.find(([sql]) => sql.startsWith("SELECT 1 FROM role_assignments"))?.[1])
    .toEqual([originGroupId, "GROUP_LEADER", userId]);
});

const districtId = "00000000-0000-4000-8000-000000000005";
const zoneId = "00000000-0000-4000-8000-000000000006";
const territory = { districtId, districtNumber: 1, zoneId, zoneName: "Zone 1" };
const groupDetails = {
  id: groupId,
  scoutGroupNumber: 1,
  name: "Test Scout Group",
  officialEmail: "group@example.test",
  foundingDate: null,
  ...territory,
};
const groupPayload = {
  scoutGroupNumber: 1,
  name: groupDetails.name,
  officialEmail: groupDetails.officialEmail,
  districtId,
  branches: ["Scouts"],
};
const ownGroupPath = "/api/v1/users/me/group";
const foundingDatePath = ownGroupPath + "/founding-date";
const groupsPath = "/api/v1/admin/groups";
const districtsPath = "/api/v1/admin/districts";
const officialEmailPath = groupsPath + "/" + groupId + "/official-email";

const setupGroups = (role, { currentRole = role, districtExists = true, assignedTerritory = territory } = {}) => {
  let locked = false;
  const details = { ...groupDetails, ...assignedTerritory };
  const query = jest.fn(async (sql, values) => {
    if (sql.includes("SELECT id FROM users WHERE id")) {
      locked = true;
      return { rowCount: 1, rows: [{ id: userId }] };
    }
    if (sql.includes('u.full_name AS "fullName"')) {
      const activeRole = locked ? currentRole : role;
      const assigned = activeRole !== null && activeRole !== "ADMIN";
      return { rows: [{ ...identity, role: activeRole, groupId: assigned ? groupId : null }] };
    }
    if (sql.startsWith("UPDATE scout_groups SET founding_date")) {
      details.foundingDate = values[1];
      return { rowCount: 1, rows: [] };
    }
    if (sql.startsWith("UPDATE scout_groups SET official_email")) {
      details.officialEmail = values[1];
      return { rowCount: 1, rows: [] };
    }
    if (sql.includes("FROM scout_groups AS g")) {
      return { rows: [{ ...details }] };
    }
    if (sql.includes("FROM scout_districts AS d JOIN scout_zones")) {
      return { rows: [territory] };
    }
    if (sql.startsWith("SELECT id FROM scout_districts")) {
      return { rowCount: districtExists ? 1 : 0, rows: districtExists ? [{ id: districtId }] : [] };
    }
    if (sql.startsWith("INSERT INTO scout_groups")) {
      return { rowCount: 1, rows: [] };
    }
    if (sql.startsWith("SELECT id, name FROM scout_branches")) {
      return { rows: [{ id: branchId, name: "Scouts" }] };
    }
    return { rows: [] };
  });
  const pool = { query, connect: async () => ({ query, release: () => {} }) };
  const config = {
    pool,
    jwtSecret: "a-session-secret-reserved-for-test-fixtures",
    jwtExpiresIn: "1h",
    corsOrigins: [],
  };
  return { app: createApp(config), auth: "Bearer " + issueAccessToken(userId, config), query };
};

test.each(["GROUP_LEADER", "BRANCH_LEADER", "EDUCATOR", "PROTAGONIST"])(
  "%s can read the group from the active assignment",
  async (role) => {
    const { app, auth, query } = setupGroups(role);
    const response = await request(app).get(ownGroupPath).set("Authorization", auth).expect(200);
    expect(response.body).toEqual(groupDetails);
    expect(query.mock.calls.find(([sql]) => sql.includes("WHERE g.id ="))?.[1]).toEqual([groupId]);
  },
);

test("an existing group remains readable while its district assignment is pending", async () => {
  const pendingTerritory = { districtId: null, districtNumber: null, zoneId: null, zoneName: null };
  const { app, auth } = setupGroups("GROUP_LEADER", { assignedTerritory: pendingTerritory });
  const response = await request(app).get(ownGroupPath).set("Authorization", auth).expect(200);
  expect(response.body).toEqual({ ...groupDetails, ...pendingTerritory });
});

test.each(["ADMIN", null])("an account with role %s has no assigned group details", async (role) => {
  const { app, auth } = setupGroups(role);
  await request(app).get(ownGroupPath).set("Authorization", auth).expect(403);
});

test("the group leader can set and clear only the founding date of the assigned group", async () => {
  const { app, auth, query } = setupGroups("GROUP_LEADER");
  const first = await request(app).patch(foundingDatePath).set("Authorization", auth)
    .send({ foundingDate: "1984-02-29" }).expect(200);
  const cleared = await request(app).patch(foundingDatePath).set("Authorization", auth)
    .send({ foundingDate: null }).expect(200);
  expect(first.body.foundingDate).toBe("1984-02-29");
  expect(cleared.body.foundingDate).toBeNull();
  expect(query.mock.calls.filter(([sql]) => sql.startsWith("UPDATE scout_groups"))
    .map(([, values]) => values)).toEqual([[groupId, "1984-02-29"], [groupId, null]]);
});

test.each(["ADMIN", "BRANCH_LEADER", "EDUCATOR", "PROTAGONIST", null])(
  "role %s cannot update the foundation date",
  async (role) => {
    const { app, auth, query } = setupGroups(role);
    await request(app).patch(foundingDatePath).set("Authorization", auth)
      .send({ foundingDate: null }).expect(403);
    expect(query.mock.calls.some(([sql]) => sql.startsWith("UPDATE scout_groups"))).toBe(false);
  },
);

test("a role change during the request prevents a founding date write", async () => {
  const { app, auth, query } = setupGroups("GROUP_LEADER", { currentRole: "EDUCATOR" });
  await request(app).patch(foundingDatePath).set("Authorization", auth)
    .send({ foundingDate: null }).expect(403);
  expect(query.mock.calls.some(([sql]) => sql.startsWith("UPDATE scout_groups"))).toBe(false);
});

test.each([
  {},
  { foundingDate: "2025-02-29" },
  { foundingDate: "0000-01-01" },
  { foundingDate: null, groupId },
])("the founding date endpoint rejects invalid dates and extra fields", async (payload) => {
  const { app, auth } = setupGroups("GROUP_LEADER");
  await request(app).patch(foundingDatePath).set("Authorization", auth).send(payload).expect(400);
});

test("an administrator can read the district catalog and register a group with an unset foundation date", async () => {
  const { app, auth, query } = setupGroups("ADMIN");
  const districts = await request(app).get(districtsPath).set("Authorization", auth).expect(200);
  expect(districts.body).toEqual([territory]);
  const registered = await request(app).post(groupsPath).set("Authorization", auth)
    .send(groupPayload).expect(201);
  expect(registered.body).toEqual({ ...groupDetails, branches: [{ id: branchId, name: "Scouts" }] });
  expect(query.mock.calls.find(([sql]) => sql.startsWith("INSERT INTO scout_groups"))?.[1][4]).toBe(districtId);
  const groups = await request(app).get(groupsPath).set("Authorization", auth).expect(200);
  expect(groups.body).toEqual([groupDetails]);
});

test("group registration requires a known district and leaves the date for the group leader", async () => {
  const { app, auth } = setupGroups("ADMIN", { districtExists: false });
  await request(app).post(groupsPath).set("Authorization", auth)
    .send({ ...groupPayload, districtId: undefined }).expect(400);
  await request(app).post(groupsPath).set("Authorization", auth)
    .send({ ...groupPayload, foundingDate: "1984-02-29" }).expect(400);
  const rejected = await request(app).post(groupsPath).set("Authorization", auth).send(groupPayload).expect(404);
  expect(rejected.body.code).toBe("DISTRICT_NOT_FOUND");
});

test("a group leader cannot access the administrative group and district directories", async () => {
  const { app, auth } = setupGroups("GROUP_LEADER");
  await request(app).get(districtsPath).set("Authorization", auth).expect(403);
  await request(app).get(groupsPath).set("Authorization", auth).expect(403);
  await request(app).post(groupsPath).set("Authorization", auth).send(groupPayload).expect(403);
});

test.each(["GROUP_LEADER", "BRANCH_LEADER", "EDUCATOR", "PROTAGONIST"])(
  "role %s cannot change a group's official email",
  async (role) => {
    const { app, auth } = setupGroups(role);
    await request(app).patch(officialEmailPath).set("Authorization", auth)
      .send({ officialEmail: "replacement@example.test" }).expect(403);
  },
);

test("an administrator can replace the official email without editing the foundation date", async () => {
  const { app, auth } = setupGroups("ADMIN");
  await request(app).patch(officialEmailPath).set("Authorization", auth)
    .send({ officialEmail: "replacement@example.test", foundingDate: null }).expect(400);
  const response = await request(app).patch(officialEmailPath).set("Authorization", auth)
    .send({ officialEmail: " replacement@Example.test " }).expect(200);
  expect(response.body).toEqual({ ...groupDetails, officialEmail: "replacement@example.test" });
});
