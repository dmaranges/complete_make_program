CREATE TABLE IF NOT EXISTS scout_zones (
  id uuid PRIMARY KEY,
  name text NOT NULL CHECK (btrim(name) <> '')
);

CREATE TABLE IF NOT EXISTS scout_districts (
  id uuid PRIMARY KEY,
  scout_zone_id uuid NOT NULL REFERENCES scout_zones (id),
  district_number integer NOT NULL CHECK (district_number > 0),
  UNIQUE (scout_zone_id, district_number)
);

ALTER TABLE scout_groups
  ADD COLUMN IF NOT EXISTS scout_district_id uuid,
  ADD COLUMN IF NOT EXISTS founding_date date;

CREATE INDEX IF NOT EXISTS scout_groups_district ON scout_groups (scout_district_id);

CREATE OR REPLACE FUNCTION require_scout_group_district()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.scout_district_id IS NULL THEN
    RAISE not_null_violation USING
      MESSAGE = 'A scout group district is required.',
      TABLE = 'scout_groups',
      COLUMN = 'scout_district_id';
  END IF;
  RETURN NEW;
END;
$$;

-- Allow legacy records to receive other updates while awaiting confirmed district data.
DROP TRIGGER IF EXISTS scout_groups_require_district ON scout_groups;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'scout_groups'::regclass AND conname = 'scout_groups_district_fk'
  ) THEN
    ALTER TABLE scout_groups ADD CONSTRAINT scout_groups_district_fk
      FOREIGN KEY (scout_district_id) REFERENCES scout_districts (id);
  END IF;

  IF EXISTS (SELECT 1 FROM scout_groups WHERE scout_district_id IS NULL) THEN
    CREATE TRIGGER scout_groups_require_district
      BEFORE INSERT OR UPDATE OF scout_district_id ON scout_groups
      FOR EACH ROW EXECUTE FUNCTION require_scout_group_district();
  ELSE
    ALTER TABLE scout_groups ALTER COLUMN scout_district_id SET NOT NULL;
  END IF;
END;
$$;
