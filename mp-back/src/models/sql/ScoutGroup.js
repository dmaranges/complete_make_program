import { randomUUID } from "node:crypto";
import { HttpError } from "../../middlewares/generalValidation.js";
import { withTransaction } from "../../server/config/sqlDb.js";

export const findGroup = async (db, number) => {
  const { rows } = await db.query(
    'SELECT id, group_number AS "scoutGroupNumber", group_name AS name, official_email AS "officialEmail" FROM scout_groups WHERE group_number = $1',
    [number],
  );
  return rows[0];
};

export const findBranch = async (db, id) => {
  const { rows } = await db.query(
    `SELECT b.id, b.name, b.scout_group_id AS "groupId", g.group_number AS "scoutGroupNumber"
       FROM scout_branches AS b JOIN scout_groups AS g ON g.id = b.scout_group_id
       WHERE b.id = $1`,
    [id],
  );
  return rows[0];
};

export const listGroups = async (db) => {
  const { rows } = await db.query(
    'SELECT id, group_number AS "scoutGroupNumber", group_name AS name, official_email AS "officialEmail" FROM scout_groups ORDER BY group_number',
  );
  return rows;
};

export const listBranches = async (db, groupId, branchId = null) => {
  const { rows } = await db.query(
    "SELECT id, name FROM scout_branches WHERE scout_group_id = $1 AND ($2::uuid IS NULL OR id = $2) ORDER BY name",
    [groupId, branchId],
  );
  return rows;
};

export const createGroup = (pool, { scoutGroupNumber, name, officialEmail, branches }) =>
  withTransaction(pool, async (db) => {
    const id = randomUUID();
    const result = await db.query(
      "INSERT INTO scout_groups (id, group_number, group_name, official_email) VALUES ($1, $2, $3, $4) ON CONFLICT (group_number) DO NOTHING",
      [id, scoutGroupNumber, name, officialEmail],
    );
    if (result.rowCount === 0) {
      throw new HttpError(409, "GROUP_EXISTS", "The scout group already exists.");
    }
    for (const branch of branches) {
      await db.query(
        "INSERT INTO scout_branches (id, scout_group_id, name) VALUES ($1, $2, $3)",
        [randomUUID(), id, branch],
      );
    }
    return { id, scoutGroupNumber, name, officialEmail, branches: await listBranches(db, id) };
  });
