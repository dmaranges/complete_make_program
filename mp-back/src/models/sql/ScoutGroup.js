import { randomUUID } from "node:crypto";
import { HttpError } from "../../middlewares/generalValidation.js";
import { withTransaction } from "../../server/config/sqlDb.js";

const territoryFields = `d.id AS "districtId", d.district_number AS "districtNumber",
    z.id AS "zoneId", z.name AS "zoneName"`;

const groupDetailsSelect = `SELECT g.id, g.group_number AS "scoutGroupNumber", g.group_name AS name,
    g.official_email AS "officialEmail", to_char(g.founding_date, 'YYYY-MM-DD') AS "foundingDate",
    ${territoryFields}
  FROM scout_groups AS g
  LEFT JOIN scout_districts AS d ON d.id = g.scout_district_id
  LEFT JOIN scout_zones AS z ON z.id = d.scout_zone_id`;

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
  const { rows } = await db.query(groupDetailsSelect + " ORDER BY g.group_number");
  return rows;
};

export const getGroupDetails = async (db, groupId) => {
  const { rows: [group] } = await db.query(groupDetailsSelect + " WHERE g.id = $1", [groupId]);
  if (!group) {
    throw new HttpError(404, "GROUP_NOT_FOUND", "The scout group does not exist.");
  }
  return group;
};

export const listDistricts = async (db) => {
  const { rows } = await db.query(
    `SELECT ${territoryFields}
       FROM scout_districts AS d JOIN scout_zones AS z ON z.id = d.scout_zone_id
       ORDER BY z.name, d.district_number, d.id`,
  );
  return rows;
};

export const updateGroupFoundingDate = async (db, groupId, foundingDate) => {
  await db.query("UPDATE scout_groups SET founding_date = $2::date WHERE id = $1", [groupId, foundingDate]);
  return getGroupDetails(db, groupId);
};

export const updateGroupOfficialEmail = (pool, groupId, officialEmail) =>
  withTransaction(pool, async (db) => {
    await db.query("UPDATE scout_groups SET official_email = $2 WHERE id = $1", [groupId, officialEmail]);
    return getGroupDetails(db, groupId);
  });

export const listBranches = async (db, groupId, branchId = null) => {
  const { rows } = await db.query(
    "SELECT id, name FROM scout_branches WHERE scout_group_id = $1 AND ($2::uuid IS NULL OR id = $2) ORDER BY name",
    [groupId, branchId],
  );
  return rows;
};

export const createGroup = (pool, { scoutGroupNumber, name, officialEmail, branches, districtId }) =>
  withTransaction(pool, async (db) => {
    const district = await db.query("SELECT id FROM scout_districts WHERE id = $1 FOR KEY SHARE", [districtId]);
    if (district.rowCount === 0) {
      throw new HttpError(404, "DISTRICT_NOT_FOUND", "The scout district does not exist.");
    }
    const id = randomUUID();
    const result = await db.query(
      `INSERT INTO scout_groups (id, group_number, group_name, official_email, scout_district_id)
       VALUES ($1, $2, $3, $4, $5) ON CONFLICT (group_number) DO NOTHING`,
      [id, scoutGroupNumber, name, officialEmail, districtId],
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
    const group = await getGroupDetails(db, id);
    return { ...group, branches: await listBranches(db, id) };
  });
