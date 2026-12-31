import { readFile } from "node:fs/promises";

test("the hierarchy migration defines district numbers within each zone", async () => {
  const schema = await readFile(new URL("./002_scout_group_hierarchy.sql", import.meta.url), "utf8");
  expect(schema).toMatch(/scout_zone_id uuid NOT NULL REFERENCES scout_zones \(id\)/);
  expect(schema).toMatch(/UNIQUE \(scout_zone_id, district_number\)/);
  expect(schema).toMatch(/FOREIGN KEY \(scout_district_id\) REFERENCES scout_districts \(id\)/);
});

test("the migration preserves unknown foundation dates and stages the district requirement", async () => {
  const schema = await readFile(new URL("./002_scout_group_hierarchy.sql", import.meta.url), "utf8");
  expect(schema).toMatch(/ADD COLUMN IF NOT EXISTS founding_date date;/);
  expect(schema).toMatch(/IF EXISTS \(SELECT 1 FROM scout_groups WHERE scout_district_id IS NULL\) THEN/);
  expect(schema).toMatch(/BEFORE INSERT OR UPDATE OF scout_district_id ON scout_groups/);
  expect(schema).toMatch(/ELSE\s+ALTER TABLE scout_groups ALTER COLUMN scout_district_id SET NOT NULL/);
});
