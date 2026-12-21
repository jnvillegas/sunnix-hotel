-- Migración aditiva (100% no destructiva) — Nuevas Funcionalidades Operativas del Hotel
-- Ejecutar en el SQL Editor de Supabase producción.

-- 1. Persistencia de configuración operativa, matriz de tarifas (L-J / V-D-F) y modo Feriado
CREATE TABLE IF NOT EXISTS configuracion_hotel (
  clave TEXT PRIMARY KEY,
  valor JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Metadatos de tramo/esquema y marca de comprobante externo en estadías
ALTER TABLE estadias
  ADD COLUMN IF NOT EXISTS duracion_minutos INTEGER,
  ADD COLUMN IF NOT EXISTS esquema_tarifa TEXT,
  ADD COLUMN IF NOT EXISTS comprobante_emitido BOOLEAN NOT NULL DEFAULT false;

-- 3. Snapshot de "Pase de Posta" (habitaciones ocupadas traspasadas al siguiente turno)
ALTER TABLE cajas_sesion
  ADD COLUMN IF NOT EXISTS pase_posta JSONB NOT NULL DEFAULT '[]'::jsonb;
