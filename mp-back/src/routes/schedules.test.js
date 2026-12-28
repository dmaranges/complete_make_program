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
const commentsPath = "/api/v1/schedules/" + scheduleId + "/activities/opening/comments";

const setup = ({ role = "PROTAGONIST", branch = branchId, group = 1 } = {}) => {
  const query = async (sql) => sql.includes('u.full_name AS "fullName"')
    ? { rows: [{ id: userId, role, groupId, scoutGroupNumber: group, branchId: branch }] }
    : { rowCount: 1, rows: [{ id: userId }] };
  const commentFind = jest.fn(() => ({ sort: () => ({ toArray: async () => [] }) }));
  const insertComment = jest.fn(async () => ({ insertedId: new ObjectId("000000000000000000000003") }));
  const config = {
    pool: { query, connect: async () => ({ query, release: () => {} }) },
    planning: { collection: (name) => ({
      schedules: { findOne: async () => ({
        _id: scheduleId, cycleId, scoutGroupNumber: 1, date: "2027-01-16", dayGoals: [], activities: [{ id: "opening" }],
      }) },
      cycles: { findOne: async () => ({ _id: cycleId, scoutGroupNumber: 1, branchId }) },
      activityComments: { find: commentFind, insertOne: insertComment },
    })[name] },
    jwtSecret: "a-session-secret-reserved-for-test-fixtures",
    jwtExpiresIn: "1h",
    corsOrigins: [],
    verifyGoogleCredential: async () => ({}),
  };
  return { app: createApp(config), token: issueAccessToken(userId, config), commentFind, insertComment };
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
