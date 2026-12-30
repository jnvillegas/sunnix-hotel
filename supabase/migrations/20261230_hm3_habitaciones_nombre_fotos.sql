-- ==============================================================================
-- HM-3: Room custom name (nombre), custom photo gallery (fotos), and Storage bucket
-- Idempotent migration — safe to run multiple times.
-- ==============================================================================

-- 1. Add nombre and fotos columns to public.habitaciones
ALTER TABLE public.habitaciones
  ADD COLUMN IF NOT EXISTS nombre TEXT,
  ADD COLUMN IF NOT EXISTS fotos JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 2. Create or update public Supabase Storage bucket for room photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('habitaciones-fotos', 'habitaciones-fotos', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 3. Idempotent RLS policies on storage.objects for bucket 'habitaciones-fotos'
DROP POLICY IF EXISTS "habitaciones_fotos_public_select" ON storage.objects;
CREATE POLICY "habitaciones_fotos_public_select"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'habitaciones-fotos');

DROP POLICY IF EXISTS "habitaciones_fotos_insert" ON storage.objects;
CREATE POLICY "habitaciones_fotos_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated, anon
  WITH CHECK (bucket_id = 'habitaciones-fotos');

DROP POLICY IF EXISTS "habitaciones_fotos_update" ON storage.objects;
CREATE POLICY "habitaciones_fotos_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated, anon
  USING (bucket_id = 'habitaciones-fotos')
  WITH CHECK (bucket_id = 'habitaciones-fotos');

DROP POLICY IF EXISTS "habitaciones_fotos_delete" ON storage.objects;
CREATE POLICY "habitaciones_fotos_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated, anon
  USING (bucket_id = 'habitaciones-fotos');
