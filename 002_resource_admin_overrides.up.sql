BEGIN;

ALTER TABLE resources
  ADD COLUMN IF NOT EXISTS admin_visibility_override VARCHAR(20) NOT NULL DEFAULT 'inherit',
  ADD COLUMN IF NOT EXISTS admin_runtime_override VARCHAR(20) NOT NULL DEFAULT 'inherit';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_resources_admin_visibility_override'
  ) THEN
    ALTER TABLE resources
      ADD CONSTRAINT chk_resources_admin_visibility_override
      CHECK (admin_visibility_override IN ('inherit', 'show', 'hide'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_resources_admin_runtime_override'
  ) THEN
    ALTER TABLE resources
      ADD CONSTRAINT chk_resources_admin_runtime_override
      CHECK (admin_runtime_override IN ('inherit', 'enable', 'disable'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_resources_admin_visibility_override
  ON resources(admin_visibility_override);

CREATE INDEX IF NOT EXISTS idx_resources_admin_runtime_override
  ON resources(admin_runtime_override);

COMMIT;
