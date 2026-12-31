import { jest } from "@jest/globals";
import { ObjectId } from "mongodb";
import request from "supertest";
import { createApp } from "../app.js";
import { issueAccessToken } from "../middlewares/requireAuth.js";

const userId = "00000000-0000-4000-8000-000000000001";
const branchId = "00000000-0000-4000-8000-000000000002";

test.each([
  ["GROUP_LEADER", null, { scoutGroupNumber: 1 }],
  ["BRANCH_LEADER", branchId, { scoutGroupNumber: 1, branchId }],
  ["EDUCATOR", branchId, { scoutGroupNumber: 1, branchId }],
  ["PROTAGONIST", branchId, { scoutGroupNumber: 1, branchId }],
])("%s lists cycles only in the assigned scope", async (role, branch, expectedScope) => {
  const find = jest.fn(() => ({ sort: () => ({ toArray: async () => [] }) }));
  const config = {
    pool: { query: async () => ({ rows: [{ id: userId, role, scoutGroupNumber: 1, branchId: branch }] }) },
    planning: { collection: () => ({ find }) },
    jwtSecret: "a-session-secret-reserved-for-test-fixtures",
    jwtExpiresIn: "1h",
    corsOrigins: [],
    verifyGoogleCredential: async () => ({}),
  };
  const app = createApp(config);
  const token = issueAccessToken(userId, config);
  await request(app).get("/api/v1/cycles").set("Authorization", "Bearer " + token).expect(200, []);
  expect(find).toHaveBeenCalledWith(expectedScope);
});

const cycleId = new ObjectId("000000000000000000000001");
const objectiveId = "00000000-0000-4000-8000-000000000003";
const unusedObjectiveId = "00000000-0000-4000-8000-000000000004";
const cyclePath = "/api/v1/cycles/" + cycleId;
const cycleFields = { cycleName: "Teamwork", startDate: "2027-01-01", endDate: "2027-03-31" };
const groupId = "00000000-0000-4000-8000-000000000005";

const setupObjectives = ({ role = "BRANCH_LEADER", branch = branchId, group = 1, programs = [] } = {}) => {
  const user = { id: userId, role, scoutGroupNumber: group, groupId, branchId: branch };
  const query = async (sql) => sql.includes("FROM scout_branches")
    ? { rows: [{ id: branchId, name: "Scouts" }] }
    : { rowCount: 1, rows: [user] };
  const cycle = {
    ...cycleFields, _id: cycleId, scoutGroupNumber: 1, branchId, branchName: "Scouts", status: "ACTIVE",
    cycleObjectives: [{ id: objectiveId, text: "Work together" }, { id: unusedObjectiveId, text: "Learn outdoors" }],
  };
  const insertOne = jest.fn(async () => ({ insertedId: cycleId }));
  const updateOne = jest.fn(async () => ({}));
  const sort = jest.fn(() => ({ toArray: async () => programs }));
  const usageFind = jest.fn(() => ({ sort }));
  const collections = {
    cycles: { findOne: async () => cycle, insertOne, updateOne },
    schedules: { find: usageFind },
  };
  const config = {
    pool: { query, connect: async () => ({ query, release: () => {} }) },
    planning: { collection: (name) => collections[name] },
    jwtSecret: "a-session-secret-reserved-for-test-fixtures",
    jwtExpiresIn: "1h",
    corsOrigins: [],
  };
  return { app: createApp(config), auth: "Bearer " + issueAccessToken(userId, config), insertOne, updateOne, usageFind, sort };
};

test("cycle creation accepts no objectives and issues stable IDs for supplied objectives", async () => {
  const { app, auth, insertOne } = setupObjectives();
  const path = "/api/v1/cycles";
  const empty = await request(app).post(path).set("Authorization", auth)
    .send({ ...cycleFields, branchId }).expect(201);
  expect(empty.body.cycleObjectives).toEqual([]);

  const added = await request(app).post(path).set("Authorization", auth)
    .send({ ...cycleFields, branchId, cycleObjectives: [{ text: "  Work together  " }] }).expect(201);
  expect(added.body.cycleObjectives).toEqual([{ id: expect.any(String), text: "Work together" }]);
  expect(insertOne).toHaveBeenLastCalledWith(expect.objectContaining({
    cycleObjectives: added.body.cycleObjectives,
  }));
});

test("cycle updates keep objective IDs and allow clearing the list", async () => {
  const { app, auth, updateOne } = setupObjectives();
  const changed = await request(app).patch(cyclePath).set("Authorization", auth)
    .send({ cycleObjectives: [{ id: objectiveId, text: "Practice teamwork" }] }).expect(200);
  expect(changed.body.cycleObjectives).toEqual([{ id: objectiveId, text: "Practice teamwork" }]);
  expect(updateOne).toHaveBeenLastCalledWith(expect.any(Object), { $set: { cycleObjectives: changed.body.cycleObjectives } });

  const cleared = await request(app).patch(cyclePath).set("Authorization", auth)
    .send({ cycleObjectives: [] }).expect(200);
  expect(cleared.body.cycleObjectives).toEqual([]);
});

test("cycle updates reject duplicate objective IDs and IDs from other cycles", async () => {
  const { app, auth, updateOne } = setupObjectives();
  const unknownId = "00000000-0000-4000-8000-000000000006";
  await request(app).patch(cyclePath).set("Authorization", auth)
    .send({ cycleObjectives: [{ id: unknownId, text: "Other objective" }] }).expect(400);
  await request(app).patch(cyclePath).set("Authorization", auth)
    .send({ cycleObjectives: [{ id: objectiveId, text: "One" }, { id: objectiveId, text: "Two" }] }).expect(400);
  expect(updateOne).not.toHaveBeenCalled();
});

test("objective usage counts a saved program once and includes unlinked objectives with zero uses", async () => {
  const programId = new ObjectId("000000000000000000000010");
  const date = "2027-04-01";
  const emphasis = "Teamwork day";
  const { app, auth, usageFind, sort } = setupObjectives({
    programs: [{
      _id: programId, date, emphasis,
      dayGoals: [{ cycleObjectiveId: objectiveId }, { cycleObjectiveId: objectiveId }],
    }],
  });
  const usage = await request(app).get(cyclePath + "/objective-usage").set("Authorization", auth).expect(200);
  expect(usage.body).toEqual([
    { cycleObjectiveId: objectiveId, programCount: 1, programs: [{ id: programId.toHexString(), date, emphasis }] },
    { cycleObjectiveId: unusedObjectiveId, programCount: 0, programs: [] },
  ]);
  expect(usageFind).toHaveBeenCalledWith({
    cycleId, scoutGroupNumber: 1,
    "dayGoals.cycleObjectiveId": { $in: [objectiveId, unusedObjectiveId] },
  }, expect.any(Object));
  expect(sort).toHaveBeenCalledWith({ date: 1, _id: 1 });
});

test.each([
  { role: "GROUP_LEADER", branch: null, group: 2 },
  { role: "PROTAGONIST", branch: "00000000-0000-4000-8000-000000000007" },
])("objective usage requires access to the parent cycle", async (scope) => {
  const { app, auth, usageFind } = setupObjectives(scope);
  await request(app).get(cyclePath + "/objective-usage").set("Authorization", auth).expect(403);
  expect(usageFind).not.toHaveBeenCalled();
});
