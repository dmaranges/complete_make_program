import { jest } from "@jest/globals";
import request from "supertest";
import { createApp } from "../app.js";
import { issueAccessToken } from "../middlewares/requireAuth.js";

const userId = "00000000-0000-4000-8000-000000000001";
const inviteId = "00000000-0000-4000-8000-000000000002";
const branchId = "00000000-0000-4000-8000-000000000003";
const groupId = "00000000-0000-4000-8000-000000000004";
const identity = { id: userId, email: "educator@example.test", fullName: "Educator", avatar: null };

const setup = ({ invite = false, verified = true } = {}) => {
  let accepted = false;
  const query = jest.fn(async (sql) => {
    if (sql.includes("WHERE google_id =")) {
      return { rows: [{ id: userId }] };
    }
    if (sql.includes("SELECT id FROM users WHERE id")) {
      return { rowCount: 1, rows: [{ id: userId }] };
    }
    if (sql.includes('u.full_name AS "fullName"')) {
      const scope = accepted
        ? { role: "EDUCATOR", groupId, scoutGroupNumber: 1, branchId }
        : { role: null, groupId: null, scoutGroupNumber: null, branchId: null };
      return { rows: [{ ...identity, ...scope }] };
    }
    if (sql.includes("FROM invitations") && invite) {
      return { rows: [{ role: "EDUCATOR", groupId, branchId, acceptedBy: accepted ? userId : null }] };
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
