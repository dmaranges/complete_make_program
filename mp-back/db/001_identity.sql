CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY,
  google_id text UNIQUE,
  email text NOT NULL UNIQUE CHECK (email = lower(email)),
  full_name text NOT NULL DEFAULT '',
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS scout_groups (
  id uuid PRIMARY KEY,
  group_number integer NOT NULL UNIQUE CHECK (group_number > 0),
  group_name text NOT NULL,
  official_email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS scout_branches (
  id uuid PRIMARY KEY,
  scout_group_id uuid NOT NULL REFERENCES scout_groups (id),
  name text NOT NULL,
  UNIQUE (id, scout_group_id),
  UNIQUE (scout_group_id, name)
);

CREATE TABLE IF NOT EXISTS role_assignments (
  user_id uuid PRIMARY KEY REFERENCES users (id),
  role text NOT NULL,
  scout_group_id uuid REFERENCES scout_groups (id),
  branch_id uuid,
  FOREIGN KEY (branch_id, scout_group_id) REFERENCES scout_branches (id, scout_group_id),
  CHECK (
    (role = 'ADMIN' AND scout_group_id IS NULL AND branch_id IS NULL) OR
    (role = 'GROUP_LEADER' AND scout_group_id IS NOT NULL AND branch_id IS NULL) OR
    (role IN ('BRANCH_LEADER', 'EDUCATOR', 'PROTAGONIST')
      AND scout_group_id IS NOT NULL AND branch_id IS NOT NULL)
  )
);

CREATE TABLE IF NOT EXISTS group_leader_designations (
  email text PRIMARY KEY CHECK (email = lower(email)),
  scout_group_id uuid NOT NULL REFERENCES scout_groups (id)
);

CREATE TABLE IF NOT EXISTS invitations (
  id uuid PRIMARY KEY,
  issuer_id uuid NOT NULL REFERENCES users (id),
  recipient_user_id uuid REFERENCES users (id),
  recipient_email text CHECK (recipient_email = lower(recipient_email)),
  role text NOT NULL CHECK (role IN ('EDUCATOR', 'PROTAGONIST')),
  scout_group_id uuid NOT NULL REFERENCES scout_groups (id),
  branch_id uuid NOT NULL,
  accepted_by uuid REFERENCES users (id),
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (branch_id, scout_group_id) REFERENCES scout_branches (id, scout_group_id),
  CHECK ((recipient_user_id IS NOT NULL) <> (recipient_email IS NOT NULL)),
  CHECK ((accepted_by IS NOT NULL) = (accepted_at IS NOT NULL))
);

CREATE UNIQUE INDEX IF NOT EXISTS invitations_pending_email
  ON invitations (recipient_email, branch_id, role)
  WHERE accepted_at IS NULL AND recipient_email IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS invitations_pending_user
  ON invitations (recipient_user_id, branch_id, role)
  WHERE accepted_at IS NULL AND recipient_user_id IS NOT NULL;
