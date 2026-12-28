import { readFile } from "node:fs/promises";

test("the migration makes the account ID the primary key for active roles", async () => {
  const schema = await readFile(new URL("./001_identity.sql", import.meta.url), "utf8");
  expect(schema).toMatch(/CREATE TABLE IF NOT EXISTS role_assignments\s*\(\s*user_id uuid PRIMARY KEY/);
  expect(schema).toMatch(/FOREIGN KEY \(branch_id, scout_group_id\) REFERENCES scout_branches/);
});
