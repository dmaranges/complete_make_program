import { readFile } from "node:fs/promises";
import pg from "pg";

export const createSqlPool = (connectionString) => new pg.Pool({ connectionString });

export const withTransaction = async (pool, work) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const lockTransactionKey = (db, key) =>
  db.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [key]);

const migrationFiles = ["001_identity.sql", "002_scout_group_hierarchy.sql"];

export const migrateSql = async (pool) => {
  const migrations = await Promise.all(migrationFiles.map((file) =>
    readFile(new URL("../../../db/" + file, import.meta.url), "utf8")));
  await withTransaction(pool, async (db) => {
    await lockTransactionKey(db, "make-program:migrations");
    for (const migration of migrations) {
      await db.query(migration);
    }
  });
};
