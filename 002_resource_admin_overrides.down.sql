BEGIN;

DROP INDEX IF EXISTS idx_resources_admin_runtime_override;
DROP INDEX IF EXISTS idx_resources_admin_visibility_override;

ALTER TABLE resources
  DROP CONSTRAINT IF EXISTS chk_resources_admin_runtime_override,
  DROP CONSTRAINT IF EXISTS chk_resources_admin_visibility_override;

ALTER TABLE resources
  DROP COLUMN IF EXISTS admin_runtime_override,
  DROP COLUMN IF EXISTS admin_visibility_override;

COMMIT;
