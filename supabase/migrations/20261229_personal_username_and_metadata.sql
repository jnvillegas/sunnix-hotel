-- ==============================================================================
-- MIGRATION: 20261229_personal_username_and_metadata.sql
-- HM-12: Staff username login support and real metadata columns on public.perfiles
-- 100% Idempotent - Safe to re-run in Supabase SQL Editor or CLI.
-- ==============================================================================

-- 1. Add staff metadata and username columns to public.perfiles
ALTER TABLE public.perfiles
  ADD COLUMN IF NOT EXISTS username TEXT,
  ADD COLUMN IF NOT EXISTS dni TEXT,
  ADD COLUMN IF NOT EXISTS telefono TEXT,
  ADD COLUMN IF NOT EXISTS turno TEXT NOT NULL DEFAULT 'Mañana';

-- 2. Add data integrity check constraints (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'perfiles_turno_check'
      AND conrelid = 'public.perfiles'::regclass
  ) THEN
    ALTER TABLE public.perfiles
      ADD CONSTRAINT perfiles_turno_check
      CHECK (turno IN ('Mañana', 'Tarde', 'Noche'));
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'perfiles_username_format_check'
      AND conrelid = 'public.perfiles'::regclass
  ) THEN
    ALTER TABLE public.perfiles
      ADD CONSTRAINT perfiles_username_format_check
      CHECK (username IS NULL OR username ~ '^[a-z0-9._-]{3,32}$');
  END IF;
END $$;

-- 3. Partial unique index for case-insensitive username uniqueness
CREATE UNIQUE INDEX IF NOT EXISTS idx_perfiles_username_unique
  ON public.perfiles (lower(username))
  WHERE username IS NOT NULL;
