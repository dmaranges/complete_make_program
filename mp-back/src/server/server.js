import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { ObjectId } from "mongodb";
import { createApp } from "../app.js";
import { emailAddress, parseInput } from "../middlewares/generalValidation.js";
import { roles } from "../middlewares/requireStatus.js";
import { cyclesCollection } from "../models/nosql/Cycle.js";
import { schedulesCollection } from "../models/nosql/Schedule.js";
import { createGroup, findGroup, listBranches } from "../models/sql/ScoutGroup.js";
import { createInvitation, provisionAdministrator } from "../models/sql/User.js";
import { createMongoClient, initializePlanning } from "./config/mogoDb.js";
import { createSqlPool, migrateSql, withTransaction } from "./config/sqlDb.js";

const requireSetting = (env, name) => {
  const value = env[name]?.trim();
  if (!value) {
    throw new Error("Missing required setting: " + name);
  }
  return value;
};

const readServerConfig = (env) => {
  const port = Number(env.PORT || 3000);
  const jwtSecret = requireSetting(env, "JWT_SECRET");
  const expiry = env.JWT_EXPIRES_IN?.trim() || "1h";
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer from 1 to 65535.");
  }
  if (Buffer.byteLength(jwtSecret) < 32) {
    throw new Error("JWT_SECRET must be at least 32 bytes.");
  }
  if (!/^[1-9][0-9]*(?:s|m|h|d)?$/.test(expiry)) {
    throw new Error("JWT_EXPIRES_IN must be positive seconds or a duration ending in s, m, h or d.");
  }
  return {
    port,
    jwtSecret,
    jwtExpiresIn: /^[0-9]+$/.test(expiry) ? Number(expiry) : expiry,
    googleClientId: requireSetting(env, "GOOGLE_CLIENT_ID"),
    corsOrigins: (env.CORS_ORIGINS ?? "http://localhost:5173").split(",").map((origin) => origin.trim()).filter(Boolean),
  };
};

const seedZones = [
  {
    id: "00000000-0000-4000-8000-000000000901",
    name: "Development Zone 1",
    districtId: "00000000-0000-4001-8000-000000000901",
  },
  {
    id: "00000000-0000-4000-8000-000000000902",
    name: "Development Zone 2",
    districtId: "00000000-0000-4001-8000-000000000902",
  },
];

const seedGroups = [
  {
    scoutGroupNumber: 901, name: "Development Scout Group", officialEmail: "group901@example.test",
    branches: ["Lobatos y Lobeznas", "Scouts"], districtId: seedZones[0].districtId,
  },
  {
    scoutGroupNumber: 902, name: "Second Development Scout Group", officialEmail: "group902@example.test",
    branches: ["Scouts", "Caminantes"], districtId: seedZones[1].districtId,
  },
];

const seedTerritory = (pool) => withTransaction(pool, async (db) => {
  for (const zone of seedZones) {
    await db.query("INSERT INTO scout_zones (id, name) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING",
      [zone.id, zone.name]);
    await db.query(
      "INSERT INTO scout_districts (id, scout_zone_id, district_number) VALUES ($1, $2, 1) ON CONFLICT (id) DO NOTHING",
      [zone.districtId, zone.id],
    );
  }
});

const seedObjectId = (value) => new ObjectId(value.toString(16).padStart(24, "0"));

const seedPlanning = async (pool, planning, group, groupIndex) => {
  const branches = await listBranches(pool, group.id);
  for (const [index, branch] of branches.entries()) {
    const number = groupIndex * 100 + index + 1;
    const cycleId = seedObjectId(number);
    const scheduleId = seedObjectId(number + 10000);
    await cyclesCollection(planning).updateOne({ _id: cycleId }, {
      $setOnInsert: {
        scoutGroupNumber: group.scoutGroupNumber,
        branchId: branch.id,
        branchName: branch.name,
        cycleName: "Development cycle - " + branch.name,
        startDate: "2027-01-01",
        endDate: "2027-03-31",
        status: "ACTIVE",
        createdAt: new Date(),
      },
    }, { upsert: true });
    await schedulesCollection(planning).updateOne({ _id: scheduleId }, {
      $setOnInsert: {
        cycleId,
        scoutGroupNumber: group.scoutGroupNumber,
        date: "2027-01-16",
        emphasis: "Development program",
        dayGoals: ["Practice teamwork"],
        activities: [{
          id: "opening", startTime: "09:00", endTime: "09:15", title: "Opening",
          responsible: "Educator", objectives: "", location: "", materials: "",
          development: "", closure: "", resources: "", summary: "",
        }],
        createdAt: new Date(),
      },
    }, { upsert: true });
  }
};

const seedLeader = (pool, email, group) => withTransaction(pool, async (db) => {
  const { rows: [profile] } = await db.query(
    "INSERT INTO users (id, email) VALUES ($1, $2) ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email RETURNING id",
    [randomUUID(), email],
  );
  await db.query(
    "INSERT INTO role_assignments (user_id, role, scout_group_id) VALUES ($1, $2, $3) ON CONFLICT (user_id) DO NOTHING",
    [profile.id, roles.GROUP_LEADER, group.id],
  );
  return profile.id;
});

const seedDevelopment = async (pool, planning, env) => {
  if (env.NODE_ENV === "production") {
    throw new Error("Development fixtures cannot be installed in production.");
  }
  await seedTerritory(pool);
  const groups = [];
  for (const [index, fixture] of seedGroups.entries()) {
    const group = await findGroup(pool, fixture.scoutGroupNumber) ?? await createGroup(pool, fixture);
    groups.push(group);
    await seedPlanning(pool, planning, group, index);
  }

  const leaderEmail = parseInput(emailAddress, env.SEED_GROUP_LEADER_EMAIL ?? "group-leader@example.test");
  const inviteeEmail = parseInput(emailAddress, env.SEED_EDUCATOR_EMAIL ?? "educator@example.test");
  const leaderId = await seedLeader(pool, leaderEmail, groups[0]);
  const [branch] = await listBranches(pool, groups[0].id);
  const invitation = await pool.query(
    "SELECT id FROM invitations WHERE recipient_email = $1 AND branch_id = $2 AND role = $3",
    [inviteeEmail, branch.id, roles.EDUCATOR],
  );
  if (invitation.rowCount === 0) {
    await createInvitation(pool, leaderId, { email: inviteeEmail, role: roles.EDUCATOR, branchId: branch.id });
  }
};

const listen = async ({ port, ...config }) => {
  const server = createApp(config).listen(port);
  await once(server, "listening");
  console.log("Make Program API listening on port " + port + ".");
  return server;
};

export const runServerCommand = async (command, env) => {
  const pool = createSqlPool(requireSetting(env, "DATABASE_URL"));
  pool.on("error", () => console.error("A PostgreSQL connection was closed unexpectedly."));
  let mongo;
  let server;
  const closeDatabases = () => Promise.allSettled([pool.end(), mongo?.close()]);

  try {
    if (command === "migrate") {
      await migrateSql(pool);
      console.log("PostgreSQL schema is current.");
      const { rowCount } = await pool.query("SELECT 1 FROM scout_groups WHERE scout_district_id IS NULL LIMIT 1");
      if (rowCount > 0) {
        console.warn("Existing scout groups still need confirmed districts. See the backend README for the backfill.");
      }
      return;
    }
    await pool.query("SELECT 1 FROM role_assignments LIMIT 0");
    await pool.query("SELECT 1 FROM scout_districts LIMIT 0");
    if (command === "admin") {
      const email = parseInput(emailAddress, requireSetting(env, "INITIAL_ADMIN_EMAIL"));
      await provisionAdministrator(pool, email);
      console.log("Administrator provisioned for Google sign-in.");
      return;
    }

    mongo = createMongoClient(requireSetting(env, "MONGODB_URI"));
    const planning = mongo.db();
    await initializePlanning(planning);

    if (command === "seed") {
      await seedDevelopment(pool, planning, env);
      console.log("Development groups, programs and access fixtures are ready.");
      return;
    }
    server = await listen({ ...readServerConfig(env), pool, planning });
    const shutdown = () => server.close(() => { void closeDatabases(); });
    process.once("SIGINT", shutdown);
    process.once("SIGTERM", shutdown);
  } finally {
    if (!server) {
      await closeDatabases();
    }
  }
};
