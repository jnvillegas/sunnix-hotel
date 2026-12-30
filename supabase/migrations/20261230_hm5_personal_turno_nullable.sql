-- ==============================================================================
-- MIGRATION: 20261230_hm5_personal_turno_nullable.sql
-- HM-5 (Review): Make public.perfiles.turno optional/nullable because staff
-- work rotating or interchangeable shifts.
-- 100% Idempotent - Safe to re-run in Supabase SQL Editor or CLI.
-- ==============================================================================

-- 1. Drop NOT NULL and DEFAULT on public.perfiles.turno
ALTER TABLE public.perfiles
  ALTER COLUMN turno DROP NOT NULL,
  ALTER COLUMN turno DROP DEFAULT;

-- 2. Update check constraint to allow NULL or valid shift names
ALTER TABLE public.perfiles
  DROP CONSTRAINT IF EXISTS perfiles_turno_check;

ALTER TABLE public.perfiles
  ADD CONSTRAINT perfiles_turno_check
  CHECK (turno IS NULL OR turno IN ('Mañana', 'Tarde', 'Noche'));
