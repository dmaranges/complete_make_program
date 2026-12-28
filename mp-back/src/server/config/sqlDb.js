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

export const migrateSql = async (pool) => {
  const schema = await readFile(new URL("../../../db/001_identity.sql", import.meta.url), "utf8");
  await withTransaction(pool, async (db) => {
    await lockTransactionKey(db, "make-program:migrations");
    await db.query(schema);
  });
};
