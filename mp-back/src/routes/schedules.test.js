import { jest } from "@jest/globals";
import { ObjectId } from "mongodb";
import request from "supertest";
import { createApp } from "../app.js";
import { issueAccessToken } from "../middlewares/requireAuth.js";

const userId = "00000000-0000-4000-8000-000000000001";
const branchId = "00000000-0000-4000-8000-000000000002";
const groupId = "00000000-0000-4000-8000-000000000003";
const scheduleId = new ObjectId("000000000000000000000001");
const cycleId = new ObjectId("000000000000000000000002");
const objectiveId = "00000000-0000-4000-8000-000000000004";
const retiredObjectiveId = "00000000-0000-4000-8000-000000000005";
const schedulesPath = "/api/v1/schedules";
const schedulePath = schedulesPath + "/" + scheduleId;
const commentsPath = schedulePath + "/activities/opening/comments";

const setup = ({
  role = "PROTAGONIST", branch = branchId, group = 1, dayGoals = [], links, activities = [{ id: "opening" }],
} = {}) => {
  let schedule = { _id: scheduleId, cycleId, scoutGroupNumber: 1, date: "2027-01-16", dayGoals, links, activities };
  const cycle = {
    _id: cycleId, scoutGroupNumber: 1, branchId, startDate: "2027-01-01", endDate: "2027-03-31",
    cycleObjectives: [{ id: objectiveId, text: "Work together" }],
  };
  const query = async (sql) => sql.includes('u.full_name AS "fullName"')
    ? { rows: [{ id: userId, role, groupId, scoutGroupNumber: group, branchId: branch }] }
    : { rowCount: 1, rows: [{ id: userId }] };
  const commentFind = jest.fn(() => ({ sort: () => ({ toArray: async () => [] }) }));
  const insertComment = jest.fn(async () => ({ insertedId: new ObjectId("000000000000000000000003") }));
  const insertSchedule = jest.fn(async () => ({ insertedId: scheduleId }));
  const updateSchedule = jest.fn(async (_, { $set }) => {
    schedule = { ...schedule, ...$set };
    return { matchedCount: 1 };
  });
  const config = {
    pool: { query, connect: async () => ({ query, release: () => {} }) },
    planning: { collection: (name) => ({
      schedules: {
        findOne: async () => schedule,
        find: () => ({ sort: () => ({ toArray: async () => [schedule] }) }),
        insertOne: insertSchedule,
        updateOne: updateSchedule,
      },
      cycles: { findOne: async () => cycle },
      activityComments: { find: commentFind, insertOne: insertComment },
    })[name] },
    jwtSecret: "a-session-secret-reserved-for-test-fixtures",
    jwtExpiresIn: "1h",
    corsOrigins: [],
    verifyGoogleCredential: async () => ({}),
  };
  return {
    app: createApp(config), token: issueAccessToken(userId, config), commentFind, insertComment,
    insertSchedule, updateSchedule,
  };
};

test("a protagonist can read branch feedback and cannot post it", async () => {
  const { app, token, insertComment } = setup();
  await request(app).get(commentsPath).set("Authorization", "Bearer " + token).expect(200, []);
  await request(app).post(commentsPath).set("Authorization", "Bearer " + token)
    .send({ body: "Feedback" }).expect(403);
  expect(insertComment).not.toHaveBeenCalled();
});

test("feedback in another branch of the same group remains inaccessible", async () => {
  const { app, token, commentFind } = setup({ branch: "00000000-0000-4000-8000-000000000009" });
  await request(app).get(commentsPath).set("Authorization", "Bearer " + token).expect(403);
  expect(commentFind).not.toHaveBeenCalled();
});

test("a group leader can comment on activities in any branch of their group", async () => {
  const { app, token, insertComment } = setup({ role: "GROUP_LEADER", branch: null });
  const result = await request(app).post(commentsPath).set("Authorization", "Bearer " + token)
    .send({ body: "Feedback" }).expect(201);
  expect(result.body).toMatchObject({ authorUserId: userId, activityId: "opening", body: "Feedback" });
  expect(insertComment).toHaveBeenCalledWith(expect.objectContaining({ scheduleId, authorUserId: userId }));
});

test("a group leader cannot comment on activities in another group", async () => {
  const { app, token, insertComment } = setup({ role: "GROUP_LEADER", branch: null, group: 2 });
  await request(app).post(commentsPath).set("Authorization", "Bearer " + token)
    .send({ body: "Feedback" }).expect(403);
  expect(insertComment).not.toHaveBeenCalled();
});

const savedGoal = { text: "Work together in pairs", cycleObjectiveId: objectiveId };
const saveFields = { date: "2027-01-16", activities: [] };
const imageLink = { url: "https://example.com/photo.png", type: "image" };

test("a program editor can update, preserve on omission, and clear links", async () => {
  const { app, token } = setup({ role: "EDUCATOR", activities: [] });
  const authorization = "Bearer " + token;
  const body = { ...saveFields, dayGoals: [] };
  const update = (payload) => request(app).put(schedulePath).set("Authorization", authorization)
    .send(payload).expect(200);

  expect((await update({ ...body, links: [imageLink] })).body.links).toEqual([imageLink]);
  expect((await update(body)).body.links).toEqual([imageLink]);
  expect((await update({ ...body, links: [] })).body.links).toEqual([]);
});

test("a protagonist can read program links and cannot clear them", async () => {
  const { app, token, updateSchedule } = setup({ links: [imageLink], activities: [] });
  const authorization = "Bearer " + token;
  const detail = await request(app).get(schedulePath).set("Authorization", authorization).expect(200);
  expect(detail.body.links).toEqual([imageLink]);
  await request(app).put(schedulePath).set("Authorization", authorization)
    .send({ ...saveFields, dayGoals: [], links: [] }).expect(403);
  expect(updateSchedule).not.toHaveBeenCalled();
});

test("program links reject addresses outside HTTP and HTTPS", async () => {
  const { app, token, updateSchedule } = setup({ role: "EDUCATOR", activities: [] });
  await request(app).put(schedulePath).set("Authorization", "Bearer " + token)
    .send({ ...saveFields, dayGoals: [], links: [{ url: "javascript:alert(1)", type: "auto" }] }).expect(400);
  expect(updateSchedule).not.toHaveBeenCalled();
});

test("existing text goals remain compatible and have no cycle objective reference", async () => {
  const { app, token } = setup({ dayGoals: ["Free goal"] });
  const detail = await request(app).get(schedulePath).set("Authorization", "Bearer " + token).expect(200);
  expect(detail.body.dayGoals).toEqual(["Free goal"]);
  expect(detail.body.dayGoalDetails).toEqual([{ text: "Free goal", cycleObjectiveId: null }]);
});

test("a branch leader can create a linked program outside the cycle dates", async () => {
  const { app, token, insertSchedule } = setup({ role: "BRANCH_LEADER" });
  const date = "2027-04-01";
  const response = await request(app).post(schedulesPath).set("Authorization", "Bearer " + token)
    .send({ cycleId: cycleId.toHexString(), date, dayGoals: [savedGoal] }).expect(201);
  expect(response.body).toMatchObject({ date, isOutsideCycleRange: true, dayGoalDetails: [savedGoal] });
  expect(insertSchedule).toHaveBeenCalledWith(expect.objectContaining({ date, dayGoals: [savedGoal] }));
});

test("a legacy save preserves linked goals and allows a date outside the cycle", async () => {
  const { app, token } = setup({ role: "EDUCATOR", dayGoals: [savedGoal], activities: [] });
  const date = "2026-12-31";
  const authorization = "Bearer " + token;
  const response = await request(app).put(schedulePath).set("Authorization", authorization)
    .send({ ...saveFields, date, dayGoals: [savedGoal.text, "New free goal"] }).expect(200);
  expect(response.body.dayGoalDetails).toEqual([savedGoal, { text: "New free goal", cycleObjectiveId: null }]);
  expect(response.body).toMatchObject({ date, isOutsideCycleRange: true });
  const list = await request(app).get(schedulesPath).query({ cycleId: cycleId.toHexString() })
    .set("Authorization", authorization).expect(200);
  expect(list.body[0]).toMatchObject({ date, isOutsideCycleRange: true });
});

test("editing a program can remove its link to a cycle objective while keeping the goal text", async () => {
  const { app, token, updateSchedule } = setup({ role: "EDUCATOR", dayGoals: [savedGoal], activities: [] });
  const dayGoals = [{ text: savedGoal.text, cycleObjectiveId: null }];
  const response = await request(app).put(schedulePath).set("Authorization", "Bearer " + token)
    .send({ ...saveFields, dayGoals }).expect(200);
  expect(response.body.dayGoalDetails).toEqual(dayGoals);
  expect(updateSchedule).toHaveBeenCalledWith(expect.any(Object), { $set: expect.objectContaining({ dayGoals }) });
});

test("a program cannot add an objective reference that does not belong to its cycle", async () => {
  const { app, token, updateSchedule } = setup({ role: "EDUCATOR", activities: [] });
  const response = await request(app).put(schedulePath).set("Authorization", "Bearer " + token)
    .send({ ...saveFields, dayGoals: [{ text: "Unknown objective", cycleObjectiveId: retiredObjectiveId }] }).expect(400);
  expect(response.body.code).toBe("INVALID_CYCLE_OBJECTIVE");
  expect(updateSchedule).not.toHaveBeenCalled();
});

test("a saved goal linked to a removed objective remains editable", async () => {
  const retiredGoal = { text: "An older objective", cycleObjectiveId: retiredObjectiveId };
  const { app, token } = setup({ role: "EDUCATOR", dayGoals: [retiredGoal], activities: [] });
  const dayGoals = [{ ...retiredGoal, text: "An updated day goal" }];
  const response = await request(app).put(schedulePath).set("Authorization", "Bearer " + token)
    .send({ ...saveFields, dayGoals }).expect(200);
  expect(response.body.dayGoalDetails).toEqual(dayGoals);
});
