-- Additive, 100% idempotent migration — Hotel Operational Features
-- Safe to run multiple times in Supabase SQL Editor.

-- 1. Persistent hotel configuration, tariff matrix (L-J / V-D-F), and holiday mode
CREATE TABLE IF NOT EXISTS public.configuracion_hotel (
  clave TEXT PRIMARY KEY,
  valor JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.configuracion_hotel ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Permitir lectura configuracion_hotel" ON public.configuracion_hotel;
CREATE POLICY "Permitir lectura configuracion_hotel"
  ON public.configuracion_hotel
  FOR SELECT
  TO authenticated, anon
  USING (true);

DROP POLICY IF EXISTS "Permitir insercion configuracion_hotel" ON public.configuracion_hotel;
CREATE POLICY "Permitir insercion configuracion_hotel"
  ON public.configuracion_hotel
  FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir actualizacion configuracion_hotel" ON public.configuracion_hotel;
CREATE POLICY "Permitir actualizacion configuracion_hotel"
  ON public.configuracion_hotel
  FOR UPDATE
  TO authenticated, anon
  USING (true)
  WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE ON TABLE public.configuracion_hotel TO authenticated, anon;

-- 2. Stay duration/tariff metadata, external receipt flag, checkout shift reference, and notes
ALTER TABLE public.estadias
  ADD COLUMN IF NOT EXISTS duracion_minutos INTEGER,
  ADD COLUMN IF NOT EXISTS esquema_tarifa TEXT,
  ADD COLUMN IF NOT EXISTS comprobante_emitido BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS checkout_caja_sesion_id UUID REFERENCES public.cajas_sesion(id),
  ADD COLUMN IF NOT EXISTS observaciones TEXT;

-- 3. Shift handoff ("Pase de Posta") snapshot and shift identifier on cash register sessions
ALTER TABLE public.cajas_sesion
  ADD COLUMN IF NOT EXISTS pase_posta JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS turno TEXT;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'cajas_sesion_turno_check'
      AND conrelid = 'public.cajas_sesion'::regclass
  ) THEN
    ALTER TABLE public.cajas_sesion
      ADD CONSTRAINT cajas_sesion_turno_check
      CHECK (turno IS NULL OR turno IN ('MANANA', 'TARDE', 'NOCHE'));
  END IF;
END $$;

-- 4. Non-destructive operational indexes
CREATE INDEX IF NOT EXISTS idx_estadias_checkout_caja_sesion_id
  ON public.estadias (checkout_caja_sesion_id);

CREATE INDEX IF NOT EXISTS idx_estadias_caja_sesion_id
  ON public.estadias (caja_sesion_id);

CREATE INDEX IF NOT EXISTS idx_pagos_estadia_caja_sesion_id
  ON public.pagos_estadia (caja_sesion_id);
