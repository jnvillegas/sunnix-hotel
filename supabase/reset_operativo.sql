-- ==============================================================================
-- OPERATIONAL DATA RESET - SUNNIX HOTEL & SUITES PMS (HM-15)
-- ==============================================================================
-- Idempotent, transactional script for clearing operational/transactional data
-- before production launch or between staging/QA test cycles.
--
-- CLEARS (transactional / operational tables):
--   - public.consumos_estadia   (room service / kiosk charges per stay)
--   - public.pagos_estadia      (stay payment records)
--   - public.estadias           (active and historical stays)
--   - public.movimientos_caja   (manual and extraordinary cash movements)
--   - public.cajas_sesion       (open and closed shift cash register sessions)
--   - public.reservas_turno     (shift reservations)
--   - public.logs_auditoria     (immutable audit trail; TRUNCATE clears without
--                                triggering row-level DELETE immutability guard
--                                while preserving the trigger itself)
--
-- RESETS:
--   - public.habitaciones.estado -> 'LIBRE' (preserves all room rows, numbers,
--     custom names, photo galleries, categories, and relay IDs)
--
-- PRESERVES (catalog, configuration, and authentication tables):
--   - auth.users & public.perfiles
--   - public.categorias_habitacion
--   - public.habitaciones (structure, names, photos, category assignments)
--   - public.tarifas_config
--   - public.productos
--   - public.configuracion_hotel
--
-- Usage: Run in Supabase SQL Editor as postgres/service role.
-- ==============================================================================

BEGIN;

-- Clear all transactional tables atomically (satisfies FK dependencies together
-- and avoids dead-tuple bloat).
TRUNCATE TABLE
  public.consumos_estadia,
  public.pagos_estadia,
  public.estadias,
  public.movimientos_caja,
  public.cajas_sesion,
  public.reservas_turno,
  public.logs_auditoria;

-- Reset every room back to available ('LIBRE') without touching catalog metadata.
UPDATE public.habitaciones
SET estado = 'LIBRE',
    updated_at = NOW()
WHERE estado IS DISTINCT FROM 'LIBRE';

COMMIT;
