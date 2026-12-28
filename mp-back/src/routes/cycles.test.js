import { jest } from "@jest/globals";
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
