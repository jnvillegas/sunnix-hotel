-- ==============================================================================
-- MIGRATION: 20261227_security_hardening_rls_and_rpcs.sql
-- Phase P1: Least-Privilege RLS, Immutable Audit Logs, Dedicated Tables,
--           Data Integrity Constraints, Performance Indexes & Atomic RPCs
-- 100% Idempotent — Safe to re-run in Supabase SQL Editor or CLI.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. REVOKE ALL ACCESS FROM ANON ROLE
-- ------------------------------------------------------------------------------
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon;

ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon;

-- ------------------------------------------------------------------------------
-- 2. PRIVATE SCHEMA & SECURITY DEFINER HELPERS
-- ------------------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated;

-- Resolves the active role of the currently authenticated user.
-- Returns NULL if unauthenticated, missing profile, or inactive profile (fail closed).
CREATE OR REPLACE FUNCTION private.current_user_role()
RETURNS public.rol_usuario
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.rol
  FROM public.perfiles p
  WHERE p.id = (SELECT auth.uid())
    AND p.activo = true
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION private.current_user_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.current_user_role() TO authenticated;

-- Provisioning trigger for new auth.users with least privilege (MUCAMA, activo = false).
-- An ADMIN must explicitly activate and assign the operational role.
CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.perfiles (id, nombre_completo, rol, activo)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(trim(NEW.raw_user_meta_data->>'nombre_completo'), ''),
      NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
      'Operador'
    ),
    'MUCAMA'::public.rol_usuario,
    false
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION private.handle_new_user();

-- Immutability guard for public.logs_auditoria
CREATE OR REPLACE FUNCTION private.prevent_audit_log_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'logs_auditoria is immutable: UPDATE and DELETE are prohibited';
END;
$$;

REVOKE ALL ON FUNCTION private.prevent_audit_log_mutation() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_logs_auditoria_immutable ON public.logs_auditoria;
CREATE TRIGGER trg_logs_auditoria_immutable
  BEFORE UPDATE OR DELETE ON public.logs_auditoria
  FOR EACH ROW
  EXECUTE FUNCTION private.prevent_audit_log_mutation();

-- ------------------------------------------------------------------------------
-- 3. DEDICATED TABLES: movimientos_caja & reservas_turno
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.movimientos_caja (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  caja_sesion_id UUID NOT NULL REFERENCES public.cajas_sesion(id),
  usuario_id UUID NOT NULL REFERENCES public.perfiles(id),
  tipo TEXT NOT NULL CHECK (tipo IN ('INGRESO', 'EGRESO')),
  categoria TEXT NOT NULL,
  concepto TEXT NOT NULL,
  metodo_pago public.metodo_pago NOT NULL DEFAULT 'EFECTIVO',
  monto NUMERIC(10,2) NOT NULL CHECK (monto > 0),
  comprobante_numero TEXT,
  es_extraordinario BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.reservas_turno (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  habitacion_id UUID REFERENCES public.habitaciones(id),
  usuario_id UUID NOT NULL REFERENCES public.perfiles(id),
  tipo_turno public.tipo_turno NOT NULL DEFAULT 'TURNO_BASE',
  fecha_inicio TIMESTAMPTZ NOT NULL,
  duracion_minutos INTEGER NOT NULL CHECK (duracion_minutos > 0),
  estado TEXT NOT NULL DEFAULT 'CONFIRMADA' CHECK (estado IN ('PENDIENTE', 'CONFIRMADA', 'CANCELADA', 'COMPLETADA')),
  monto_sena NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (monto_sena >= 0),
  observaciones TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

REVOKE ALL ON public.movimientos_caja FROM anon;
REVOKE ALL ON public.reservas_turno FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.movimientos_caja TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reservas_turno TO authenticated;

-- Strictly append-only privileges on logs_auditoria
REVOKE UPDATE, DELETE ON public.logs_auditoria FROM anon, authenticated;
GRANT SELECT, INSERT ON public.logs_auditoria TO authenticated;

-- Column-level blind cash close protection: non-ADMIN cannot read theoretical cash or variance directly via PostgREST
REVOKE SELECT (total_sistema_efectivo, diferencia_efectivo) ON public.cajas_sesion FROM authenticated;

-- ------------------------------------------------------------------------------
-- 4. DROP ALL PERMISSIVE / LEGACY POLICIES & APPLY STRICT RBAC RLS (13 TABLES)
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'perfiles',
        'configuracion_hotel',
        'tarifas_config',
        'categorias_habitacion',
        'productos',
        'habitaciones',
        'cajas_sesion',
        'estadias',
        'consumos_estadia',
        'pagos_estadia',
        'logs_auditoria',
        'movimientos_caja',
        'reservas_turno'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', pol.policyname, pol.schemaname, pol.tablename);
  END LOOP;
END $$;

-- Enable RLS on all 13 tables
ALTER TABLE public.perfiles              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.configuracion_hotel   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tarifas_config        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categorias_habitacion ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.productos             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habitaciones          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cajas_sesion          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.estadias              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consumos_estadia      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pagos_estadia         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.logs_auditoria        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movimientos_caja      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservas_turno        ENABLE ROW LEVEL SECURITY;

-- 4.1 perfiles
CREATE POLICY "perfiles_select_active_staff"
  ON public.perfiles FOR SELECT TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR (SELECT private.current_user_role()) IS NOT NULL
  );

CREATE POLICY "perfiles_insert_admin"
  ON public.perfiles FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.current_user_role()) = 'ADMIN');

CREATE POLICY "perfiles_update_admin"
  ON public.perfiles FOR UPDATE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN')
  WITH CHECK ((SELECT private.current_user_role()) = 'ADMIN');

CREATE POLICY "perfiles_delete_admin"
  ON public.perfiles FOR DELETE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN');

-- 4.2 configuracion_hotel
CREATE POLICY "configuracion_hotel_select_staff"
  ON public.configuracion_hotel FOR SELECT TO authenticated
  USING ((SELECT private.current_user_role()) IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'));

CREATE POLICY "configuracion_hotel_insert_admin"
  ON public.configuracion_hotel FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.current_user_role()) = 'ADMIN');

CREATE POLICY "configuracion_hotel_update_admin"
  ON public.configuracion_hotel FOR UPDATE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN')
  WITH CHECK ((SELECT private.current_user_role()) = 'ADMIN');

CREATE POLICY "configuracion_hotel_delete_admin"
  ON public.configuracion_hotel FOR DELETE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN');

-- 4.3 tarifas_config
CREATE POLICY "tarifas_config_select_staff"
  ON public.tarifas_config FOR SELECT TO authenticated
  USING ((SELECT private.current_user_role()) IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'));

CREATE POLICY "tarifas_config_insert_admin"
  ON public.tarifas_config FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.current_user_role()) = 'ADMIN');

CREATE POLICY "tarifas_config_update_admin"
  ON public.tarifas_config FOR UPDATE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN')
  WITH CHECK ((SELECT private.current_user_role()) = 'ADMIN');

CREATE POLICY "tarifas_config_delete_admin"
  ON public.tarifas_config FOR DELETE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN');

-- 4.4 categorias_habitacion (MUCAMA needs SELECT for room display in Limpieza)
CREATE POLICY "categorias_habitacion_select_staff"
  ON public.categorias_habitacion FOR SELECT TO authenticated
  USING ((SELECT private.current_user_role()) IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA', 'MUCAMA'));

CREATE POLICY "categorias_habitacion_insert_admin"
  ON public.categorias_habitacion FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.current_user_role()) = 'ADMIN');

CREATE POLICY "categorias_habitacion_update_admin"
  ON public.categorias_habitacion FOR UPDATE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN')
  WITH CHECK ((SELECT private.current_user_role()) = 'ADMIN');

CREATE POLICY "categorias_habitacion_delete_admin"
  ON public.categorias_habitacion FOR DELETE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN');

-- 4.5 productos
CREATE POLICY "productos_select_staff"
  ON public.productos FOR SELECT TO authenticated
  USING ((SELECT private.current_user_role()) IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'));

CREATE POLICY "productos_insert_admin"
  ON public.productos FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.current_user_role()) = 'ADMIN');

CREATE POLICY "productos_update_admin"
  ON public.productos FOR UPDATE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN')
  WITH CHECK ((SELECT private.current_user_role()) = 'ADMIN');

CREATE POLICY "productos_delete_admin"
  ON public.productos FOR DELETE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN');

-- 4.6 habitaciones (all staff SELECT; direct mutations restricted strictly to ADMIN; operational staff use RPCs)
CREATE POLICY "habitaciones_select_staff"
  ON public.habitaciones FOR SELECT TO authenticated
  USING ((SELECT private.current_user_role()) IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA', 'MUCAMA'));

CREATE POLICY "habitaciones_insert_admin"
  ON public.habitaciones FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.current_user_role()) = 'ADMIN');

CREATE POLICY "habitaciones_update_admin"
  ON public.habitaciones FOR UPDATE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN')
  WITH CHECK ((SELECT private.current_user_role()) = 'ADMIN');

CREATE POLICY "habitaciones_delete_admin"
  ON public.habitaciones FOR DELETE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN');

-- 4.7 cajas_sesion (ADMIN & SUPERVISOR select all; RECEPCIONISTA selects own; non-ADMIN opens only ABIERTA with null audit totals; closes exclusively via rpc_cerrar_caja_ciega)
CREATE POLICY "cajas_sesion_select_scoped"
  ON public.cajas_sesion FOR SELECT TO authenticated
  USING (
    (SELECT private.current_user_role()) IN ('ADMIN', 'SUPERVISOR')
    OR (
      (SELECT private.current_user_role()) = 'RECEPCIONISTA'
      AND usuario_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "cajas_sesion_insert_scoped"
  ON public.cajas_sesion FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.current_user_role()) = 'ADMIN'
    OR (
      (SELECT private.current_user_role()) IN ('SUPERVISOR', 'RECEPCIONISTA')
      AND usuario_id = (SELECT auth.uid())
      AND estado = 'ABIERTA'
      AND total_sistema_efectivo IS NULL
      AND diferencia_efectivo IS NULL
      AND monto_declarado_efectivo IS NULL
    )
  );

CREATE POLICY "cajas_sesion_update_admin"
  ON public.cajas_sesion FOR UPDATE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN')
  WITH CHECK ((SELECT private.current_user_role()) = 'ADMIN');

CREATE POLICY "cajas_sesion_delete_admin"
  ON public.cajas_sesion FOR DELETE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN');

-- 4.8 estadias (MUCAMA excluded; direct mutations restricted strictly to ADMIN; operational staff use RPCs)
CREATE POLICY "estadias_select_ops"
  ON public.estadias FOR SELECT TO authenticated
  USING ((SELECT private.current_user_role()) IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'));

CREATE POLICY "estadias_insert_admin"
  ON public.estadias FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.current_user_role()) = 'ADMIN');

CREATE POLICY "estadias_update_admin"
  ON public.estadias FOR UPDATE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN')
  WITH CHECK ((SELECT private.current_user_role()) = 'ADMIN');

CREATE POLICY "estadias_delete_admin"
  ON public.estadias FOR DELETE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN');

-- 4.9 consumos_estadia (MUCAMA excluded; direct mutations restricted strictly to ADMIN; operational staff use RPCs)
CREATE POLICY "consumos_estadia_select_ops"
  ON public.consumos_estadia FOR SELECT TO authenticated
  USING ((SELECT private.current_user_role()) IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'));

CREATE POLICY "consumos_estadia_insert_admin"
  ON public.consumos_estadia FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.current_user_role()) = 'ADMIN');

CREATE POLICY "consumos_estadia_update_admin"
  ON public.consumos_estadia FOR UPDATE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN')
  WITH CHECK ((SELECT private.current_user_role()) = 'ADMIN');

CREATE POLICY "consumos_estadia_delete_admin"
  ON public.consumos_estadia FOR DELETE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN');

-- 4.10 pagos_estadia (MUCAMA excluded; direct mutations restricted strictly to ADMIN; operational staff use RPCs)
CREATE POLICY "pagos_estadia_select_ops"
  ON public.pagos_estadia FOR SELECT TO authenticated
  USING ((SELECT private.current_user_role()) IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'));

CREATE POLICY "pagos_estadia_insert_admin"
  ON public.pagos_estadia FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.current_user_role()) = 'ADMIN');

CREATE POLICY "pagos_estadia_update_admin"
  ON public.pagos_estadia FOR UPDATE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN')
  WITH CHECK ((SELECT private.current_user_role()) = 'ADMIN');

CREATE POLICY "pagos_estadia_delete_admin"
  ON public.pagos_estadia FOR DELETE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN');

-- 4.11 movimientos_caja (MUCAMA excluded)
CREATE POLICY "movimientos_caja_select_ops"
  ON public.movimientos_caja FOR SELECT TO authenticated
  USING (
    (SELECT private.current_user_role()) IN ('ADMIN', 'SUPERVISOR')
    OR (
      (SELECT private.current_user_role()) = 'RECEPCIONISTA'
      AND usuario_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "movimientos_caja_insert_ops"
  ON public.movimientos_caja FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.current_user_role()) IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA')
    AND usuario_id = (SELECT auth.uid())
  );

CREATE POLICY "movimientos_caja_update_admin"
  ON public.movimientos_caja FOR UPDATE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN')
  WITH CHECK ((SELECT private.current_user_role()) = 'ADMIN');

CREATE POLICY "movimientos_caja_delete_admin"
  ON public.movimientos_caja FOR DELETE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN');

-- 4.12 reservas_turno (MUCAMA excluded)
CREATE POLICY "reservas_turno_select_ops"
  ON public.reservas_turno FOR SELECT TO authenticated
  USING ((SELECT private.current_user_role()) IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'));

CREATE POLICY "reservas_turno_insert_ops"
  ON public.reservas_turno FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.current_user_role()) IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA')
    AND usuario_id = (SELECT auth.uid())
  );

CREATE POLICY "reservas_turno_update_ops"
  ON public.reservas_turno FOR UPDATE TO authenticated
  USING ((SELECT private.current_user_role()) IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'))
  WITH CHECK ((SELECT private.current_user_role()) IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA'));

CREATE POLICY "reservas_turno_delete_admin"
  ON public.reservas_turno FOR DELETE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN');

-- 4.13 logs_auditoria (append-only, ADMIN reads)
CREATE POLICY "logs_auditoria_select_admin"
  ON public.logs_auditoria FOR SELECT TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN');

CREATE POLICY "logs_auditoria_insert_authenticated"
  ON public.logs_auditoria FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.current_user_role()) IS NOT NULL
    AND usuario_id = (SELECT auth.uid())
  );

-- ------------------------------------------------------------------------------
-- 5. MONETARY & DURATION CHECK CONSTRAINTS (IDEMPOTENT, NOT VALID)
-- ------------------------------------------------------------------------------
DO $$
BEGIN
  -- cajas_sesion
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'cajas_sesion_monto_inicial_non_negative'
      AND conrelid = 'public.cajas_sesion'::regclass
  ) THEN
    ALTER TABLE public.cajas_sesion
      ADD CONSTRAINT cajas_sesion_monto_inicial_non_negative
      CHECK (monto_inicial >= 0) NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'cajas_sesion_monto_declarado_non_negative'
      AND conrelid = 'public.cajas_sesion'::regclass
  ) THEN
    ALTER TABLE public.cajas_sesion
      ADD CONSTRAINT cajas_sesion_monto_declarado_non_negative
      CHECK (monto_declarado_efectivo IS NULL OR monto_declarado_efectivo >= 0) NOT VALID;
  END IF;

  -- Note: total_sistema_efectivo may legitimately be negative when cash outflows exceed float + inflows
  ALTER TABLE public.cajas_sesion
    DROP CONSTRAINT IF EXISTS cajas_sesion_total_sistema_non_negative;

  -- estadias
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'estadias_monto_tiempo_non_negative'
      AND conrelid = 'public.estadias'::regclass
  ) THEN
    ALTER TABLE public.estadias
      ADD CONSTRAINT estadias_monto_tiempo_non_negative
      CHECK (monto_tiempo >= 0) NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'estadias_monto_consumos_non_negative'
      AND conrelid = 'public.estadias'::regclass
  ) THEN
    ALTER TABLE public.estadias
      ADD CONSTRAINT estadias_monto_consumos_non_negative
      CHECK (monto_consumos >= 0) NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'estadias_monto_total_non_negative'
      AND conrelid = 'public.estadias'::regclass
  ) THEN
    ALTER TABLE public.estadias
      ADD CONSTRAINT estadias_monto_total_non_negative
      CHECK (monto_total >= 0) NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'estadias_duracion_minutos_positive'
      AND conrelid = 'public.estadias'::regclass
  ) THEN
    ALTER TABLE public.estadias
      ADD CONSTRAINT estadias_duracion_minutos_positive
      CHECK (duracion_minutos IS NULL OR duracion_minutos > 0) NOT VALID;
  END IF;

  -- consumos_estadia
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'consumos_estadia_precio_unitario_non_negative'
      AND conrelid = 'public.consumos_estadia'::regclass
  ) THEN
    ALTER TABLE public.consumos_estadia
      ADD CONSTRAINT consumos_estadia_precio_unitario_non_negative
      CHECK (precio_unitario >= 0) NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'consumos_estadia_subtotal_non_negative'
      AND conrelid = 'public.consumos_estadia'::regclass
  ) THEN
    ALTER TABLE public.consumos_estadia
      ADD CONSTRAINT consumos_estadia_subtotal_non_negative
      CHECK (subtotal >= 0) NOT VALID;
  END IF;

  -- pagos_estadia
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'pagos_estadia_monto_positive'
      AND conrelid = 'public.pagos_estadia'::regclass
  ) THEN
    ALTER TABLE public.pagos_estadia
      ADD CONSTRAINT pagos_estadia_monto_positive
      CHECK (monto > 0) NOT VALID;
  END IF;
END $$;

-- ------------------------------------------------------------------------------
-- 6. PARTIAL UNIQUE INDEXES & MISSING FK / FILTER B-TREE INDEXES
-- ------------------------------------------------------------------------------
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_caja_abierta_usuario
  ON public.cajas_sesion (usuario_id)
  WHERE estado = 'ABIERTA';

CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_estadia_activa_hab
  ON public.estadias (habitacion_id)
  WHERE estado = 'ACTIVA';

CREATE INDEX IF NOT EXISTS idx_estadias_habitacion_estado
  ON public.estadias (habitacion_id, estado);

CREATE INDEX IF NOT EXISTS idx_estadias_usuario_id
  ON public.estadias (usuario_id);

CREATE INDEX IF NOT EXISTS idx_cajas_sesion_usuario_estado
  ON public.cajas_sesion (usuario_id, estado);

CREATE INDEX IF NOT EXISTS idx_consumos_estadia_estadia_id
  ON public.consumos_estadia (estadia_id);

CREATE INDEX IF NOT EXISTS idx_pagos_estadia_estadia_id
  ON public.pagos_estadia (estadia_id);

CREATE INDEX IF NOT EXISTS idx_habitaciones_categoria_id
  ON public.habitaciones (categoria_id);

CREATE INDEX IF NOT EXISTS idx_tarifas_config_categoria_id
  ON public.tarifas_config (categoria_id);

CREATE INDEX IF NOT EXISTS idx_logs_auditoria_created_at_desc
  ON public.logs_auditoria (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_movimientos_caja_caja_sesion_id
  ON public.movimientos_caja (caja_sesion_id);

CREATE INDEX IF NOT EXISTS idx_reservas_turno_estado_fecha_inicio
  ON public.reservas_turno (estado, fecha_inicio);

-- ------------------------------------------------------------------------------
-- 7. ATOMIC POSTGRES RPCs (SECURITY DEFINER, SET search_path = '')
-- ------------------------------------------------------------------------------

-- 7.1 rpc_checkin_habitacion
CREATE OR REPLACE FUNCTION public.rpc_checkin_habitacion(
  p_habitacion_id UUID,
  p_tipo_turno public.tipo_turno,
  p_duracion_minutos INTEGER,
  p_personas_adicionales INTEGER DEFAULT 0,
  p_patente_vehiculo TEXT DEFAULT NULL,
  p_observaciones TEXT DEFAULT NULL,
  p_esquema_tarifa TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_role public.rol_usuario := private.current_user_role();
  v_caja_id UUID;
  v_hab RECORD;
  v_cat RECORD;
  v_config JSONB;
  v_precio_base NUMERIC(10,2);
  v_recargo_persona NUMERIC(10,2) := 4000;
  v_monto_tiempo NUMERIC(10,2);
  v_fecha_ingreso TIMESTAMPTZ := NOW();
  v_fecha_vencimiento TIMESTAMPTZ;
  v_estadia_id UUID;
  v_patente TEXT;
  v_dow INTEGER;
  v_es_feriado BOOLEAN := false;
  v_esquema_efectivo TEXT;
  v_has_matriz BOOLEAN := false;
BEGIN
  IF v_user_id IS NULL OR v_role IS NULL OR v_role NOT IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA') THEN
    RAISE EXCEPTION 'Acceso denegado para realizar check-in';
  END IF;

  IF p_duracion_minutos IS NULL OR p_duracion_minutos <= 0 THEN
    RAISE EXCEPTION 'La duración en minutos debe ser mayor a 0';
  END IF;

  IF p_personas_adicionales IS NULL OR p_personas_adicionales < 0 THEN
    RAISE EXCEPTION 'La cantidad de personas adicionales no puede ser negativa';
  END IF;

  -- Verify caller has an open cash register session
  SELECT id INTO v_caja_id
  FROM public.cajas_sesion
  WHERE usuario_id = v_user_id
    AND estado = 'ABIERTA'
  ORDER BY fecha_apertura DESC
  LIMIT 1
  FOR UPDATE;

  IF v_caja_id IS NULL THEN
    RAISE EXCEPTION 'Debe tener una caja abierta para realizar un check-in';
  END IF;

  -- Lock target room row and verify availability
  SELECT id, numero, categoria_id, estado INTO v_hab
  FROM public.habitaciones
  WHERE id = p_habitacion_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Habitación no encontrada';
  END IF;

  IF v_hab.estado IS DISTINCT FROM 'LIBRE' THEN
    RAISE EXCEPTION 'La habitación % no está disponible (estado actual: %)', v_hab.numero, v_hab.estado;
  END IF;

  -- Load room category and optional hotel tariff matrix config
  SELECT id, nombre, tarifa_base_bloque INTO v_cat
  FROM public.categorias_habitacion
  WHERE id = v_hab.categoria_id;

  SELECT valor INTO v_config
  FROM public.configuracion_hotel
  WHERE clave = 'operacion_hotel';

  -- Resolve extra person surcharge from config if present
  IF v_config IS NOT NULL AND (v_config->'operacion'->>'recargoPersonaAdicional') IS NOT NULL THEN
    v_recargo_persona := GREATEST(0, (v_config->'operacion'->>'recargoPersonaAdicional')::numeric);
  END IF;

  -- Determine server-authoritative tariff schedule (never trust client weekday vs weekend/holiday claim)
  v_dow := EXTRACT(DOW FROM (v_fecha_ingreso AT TIME ZONE 'America/Argentina/Buenos_Aires'))::integer;
  v_es_feriado := COALESCE(
    (v_config->>'esFeriadoHoy')::boolean,
    (v_config->'tarifas'->>'esFeriadoHoy')::boolean,
    false
  );

  IF UPPER(COALESCE(v_cat.nombre, '')) LIKE '%SWINGER%' THEN
    IF p_esquema_tarifa IS NOT NULL AND p_esquema_tarifa IN ('SWINGER_2P', 'SWINGER_3P', 'SWINGER_4P', 'SWINGER_5_6P') THEN
      v_esquema_efectivo := p_esquema_tarifa;
    ELSE
      v_esquema_efectivo := 'SWINGER_2P';
    END IF;
  ELSE
    IF p_esquema_tarifa IS NOT NULL AND p_esquema_tarifa LIKE 'SWINGER_%' THEN
      RAISE EXCEPTION 'El esquema Swinger solo está permitido para habitaciones de categoría Swinger';
    END IF;
    IF v_es_feriado OR v_dow IN (0, 5, 6) THEN
      v_esquema_efectivo := 'V_D_F';
    ELSE
      v_esquema_efectivo := 'L_J';
    END IF;
  END IF;

  -- Resolve base tariff server-side from configuracion_hotel
  IF v_config IS NOT NULL THEN
    IF v_esquema_efectivo LIKE 'SWINGER_%' THEN
      v_has_matriz := jsonb_typeof(v_config->'matrizSwinger') = 'array'
        AND jsonb_array_length(v_config->'matrizSwinger') > 0;
      SELECT (elem->'precios'->>(p_duracion_minutos::text))::numeric INTO v_precio_base
      FROM jsonb_array_elements(COALESCE(v_config->'matrizSwinger', '[]'::jsonb)) AS elem
      WHERE elem->>'esquema' = v_esquema_efectivo
      LIMIT 1;
      IF v_has_matriz AND v_precio_base IS NULL THEN
        RAISE EXCEPTION 'Duración de % minutos no válida para el esquema %', p_duracion_minutos, v_esquema_efectivo;
      END IF;
    ELSIF p_tipo_turno = 'PERNOCTE' THEN
      SELECT (elem->>'pernocte')::numeric INTO v_precio_base
      FROM jsonb_array_elements(COALESCE(v_config->'tarifas', '[]'::jsonb)) AS elem
      WHERE lower(elem->>'categoria') = lower(v_cat.nombre)
      LIMIT 1;
    ELSE
      v_has_matriz := jsonb_typeof(v_config->'matrizTarifas') = 'array'
        AND jsonb_array_length(v_config->'matrizTarifas') > 0;
      SELECT (
        CASE
          WHEN v_esquema_efectivo = 'V_D_F' THEN elem->'preciosVDF'->>(p_duracion_minutos::text)
          ELSE elem->'preciosLJ'->>(p_duracion_minutos::text)
        END
      )::numeric INTO v_precio_base
      FROM jsonb_array_elements(COALESCE(v_config->'matrizTarifas', '[]'::jsonb)) AS elem
      WHERE lower(elem->>'categoria') = lower(v_cat.nombre)
      LIMIT 1;
      IF v_has_matriz AND v_precio_base IS NULL THEN
        RAISE EXCEPTION 'Duración de % minutos no configurada en matriz de tarifas (%) para categoría %',
          p_duracion_minutos, v_esquema_efectivo, v_cat.nombre;
      END IF;
    END IF;
  END IF;

  IF v_precio_base IS NULL OR v_precio_base < 0 THEN
    v_precio_base := GREATEST(0, COALESCE(v_cat.tarifa_base_bloque, 0));
  END IF;

  v_monto_tiempo := v_precio_base + (p_personas_adicionales * v_recargo_persona);

  IF p_tipo_turno = 'PERNOCTE' THEN
    v_fecha_vencimiento := (
      ((v_fecha_ingreso AT TIME ZONE 'America/Argentina/Buenos_Aires')::date + INTERVAL '1 day' + TIME '12:00:00')
      AT TIME ZONE 'America/Argentina/Buenos_Aires'
    );
  ELSE
    v_fecha_vencimiento := v_fecha_ingreso + make_interval(mins => p_duracion_minutos);
  END IF;

  v_patente := NULLIF(upper(trim(COALESCE(p_patente_vehiculo, ''))), '');

  INSERT INTO public.estadias (
    habitacion_id,
    caja_sesion_id,
    usuario_id,
    fecha_ingreso,
    fecha_vencimiento_estimada,
    tipo_turno,
    patente_vehiculo,
    monto_tiempo,
    monto_consumos,
    monto_total,
    estado,
    duracion_minutos,
    esquema_tarifa,
    observaciones
  ) VALUES (
    p_habitacion_id,
    v_caja_id,
    v_user_id,
    v_fecha_ingreso,
    v_fecha_vencimiento,
    p_tipo_turno,
    v_patente,
    v_monto_tiempo,
    0,
    v_monto_tiempo,
    'ACTIVA',
    CASE WHEN p_tipo_turno = 'PERNOCTE' THEN NULL ELSE p_duracion_minutos END,
    v_esquema_efectivo,
    p_observaciones
  )
  RETURNING id INTO v_estadia_id;

  UPDATE public.habitaciones
  SET estado = 'OCUPADA',
      updated_at = NOW()
  WHERE id = p_habitacion_id;

  INSERT INTO public.logs_auditoria (
    usuario_id,
    accion,
    tabla_afectada,
    registro_id,
    detalles
  ) VALUES (
    v_user_id,
    'CHECKIN_HABITACION',
    'estadias',
    v_estadia_id,
    jsonb_build_object(
      'habitacion_id', p_habitacion_id,
      'habitacion_numero', v_hab.numero,
      'caja_sesion_id', v_caja_id,
      'tipo_turno', p_tipo_turno,
      'duracion_minutos', p_duracion_minutos,
      'personas_adicionales', p_personas_adicionales,
      'esquema_tarifa', v_esquema_efectivo,
      'monto_tiempo', v_monto_tiempo
    )
  );

  RETURN jsonb_build_object(
    'estadia_id', v_estadia_id,
    'monto_tiempo', v_monto_tiempo,
    'monto_total', v_monto_tiempo,
    'fecha_vencimiento_estimada', v_fecha_vencimiento
  );
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_checkin_habitacion(UUID, public.tipo_turno, INTEGER, INTEGER, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_checkin_habitacion(UUID, public.tipo_turno, INTEGER, INTEGER, TEXT, TEXT, TEXT) TO authenticated;

-- 7.2 rpc_cargar_comanda
CREATE OR REPLACE FUNCTION public.rpc_cargar_comanda(
  p_estadia_id UUID,
  p_items JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_role public.rol_usuario := private.current_user_role();
  v_caja_id UUID;
  v_estadia RECORD;
  v_hab_estado public.estado_habitacion;
  v_item RECORD;
  v_prod RECORD;
  v_subtotal NUMERIC(10,2);
  v_total_cargado NUMERIC(10,2) := 0;
  v_nuevo_monto_consumos NUMERIC(10,2);
  v_nuevo_monto_total NUMERIC(10,2);
BEGIN
  IF v_user_id IS NULL OR v_role IS NULL OR v_role NOT IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA') THEN
    RAISE EXCEPTION 'Acceso denegado para cargar comandas';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Debe especificar al menos un producto en la comanda';
  END IF;

  SELECT id INTO v_caja_id
  FROM public.cajas_sesion
  WHERE usuario_id = v_user_id
    AND estado = 'ABIERTA'
  ORDER BY fecha_apertura DESC
  LIMIT 1;

  IF v_caja_id IS NULL THEN
    RAISE EXCEPTION 'Debe tener una caja abierta para imputar consumos';
  END IF;

  SELECT id, habitacion_id, monto_tiempo, estado INTO v_estadia
  FROM public.estadias
  WHERE id = p_estadia_id
    AND estado = 'ACTIVA'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Estadía activa no encontrada';
  END IF;

  SELECT estado INTO v_hab_estado
  FROM public.habitaciones
  WHERE id = v_estadia.habitacion_id;

  IF v_hab_estado NOT IN ('OCUPADA', 'POR_VENCER') THEN
    RAISE EXCEPTION 'Solo se pueden cargar consumos a habitaciones en estadía activa';
  END IF;

  -- Process items sorted by producto_id to prevent deadlocks
  FOR v_item IN
    SELECT
      (elem->>'producto_id')::uuid AS producto_id,
      (elem->>'cantidad')::integer AS cantidad
    FROM jsonb_array_elements(p_items) AS elem
    ORDER BY (elem->>'producto_id')::uuid
  LOOP
    IF v_item.cantidad IS NULL OR v_item.cantidad <= 0 THEN
      RAISE EXCEPTION 'La cantidad solicitada debe ser mayor a 0';
    END IF;

    SELECT id, nombre, precio, precio_costo, stock, activo INTO v_prod
    FROM public.productos
    WHERE id = v_item.producto_id
    FOR UPDATE;

    IF NOT FOUND OR NOT v_prod.activo THEN
      RAISE EXCEPTION 'Producto no disponible en el catálogo';
    END IF;

    IF v_prod.stock < v_item.cantidad THEN
      RAISE EXCEPTION 'Stock insuficiente para "%" (disponible: %, solicitado: %)',
        v_prod.nombre, v_prod.stock, v_item.cantidad;
    END IF;

    v_subtotal := v_prod.precio * v_item.cantidad;
    v_total_cargado := v_total_cargado + v_subtotal;

    UPDATE public.productos
    SET stock = stock - v_item.cantidad
    WHERE id = v_prod.id;

    INSERT INTO public.consumos_estadia (
      estadia_id,
      producto_id,
      cantidad,
      precio_unitario,
      precio_costo_unitario,
      subtotal
    ) VALUES (
      p_estadia_id,
      v_prod.id,
      v_item.cantidad,
      v_prod.precio,
      v_prod.precio_costo,
      v_subtotal
    );
  END LOOP;

  SELECT COALESCE(SUM(subtotal), 0) INTO v_nuevo_monto_consumos
  FROM public.consumos_estadia
  WHERE estadia_id = p_estadia_id;

  v_nuevo_monto_total := v_estadia.monto_tiempo + v_nuevo_monto_consumos;

  UPDATE public.estadias
  SET monto_consumos = v_nuevo_monto_consumos,
      monto_total = v_nuevo_monto_total
  WHERE id = p_estadia_id;

  INSERT INTO public.logs_auditoria (
    usuario_id,
    accion,
    tabla_afectada,
    registro_id,
    detalles
  ) VALUES (
    v_user_id,
    'CARGA_COMANDA_BAR',
    'consumos_estadia',
    p_estadia_id,
    jsonb_build_object(
      'estadia_id', p_estadia_id,
      'caja_sesion_id', v_caja_id,
      'items', p_items,
      'total_cargado', v_total_cargado
    )
  );

  RETURN jsonb_build_object(
    'estadia_id', p_estadia_id,
    'total_cargado', v_total_cargado,
    'monto_consumos', v_nuevo_monto_consumos,
    'monto_total', v_nuevo_monto_total
  );
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_cargar_comanda(UUID, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_cargar_comanda(UUID, JSONB) TO authenticated;

-- 7.3 rpc_anular_consumo
CREATE OR REPLACE FUNCTION public.rpc_anular_consumo(
  p_consumo_id UUID,
  p_motivo TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_role public.rol_usuario := private.current_user_role();
  v_caja_id UUID;
  v_consumo RECORD;
  v_estadia RECORD;
  v_nuevo_monto_consumos NUMERIC(10,2);
  v_nuevo_monto_total NUMERIC(10,2);
BEGIN
  IF v_user_id IS NULL OR v_role IS NULL OR v_role NOT IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA') THEN
    RAISE EXCEPTION 'Acceso denegado para anular consumos';
  END IF;

  IF length(trim(COALESCE(p_motivo, ''))) < 5 THEN
    RAISE EXCEPTION 'El motivo de anulación es obligatorio (mínimo 5 caracteres)';
  END IF;

  SELECT id INTO v_caja_id
  FROM public.cajas_sesion
  WHERE usuario_id = v_user_id
    AND estado = 'ABIERTA'
  ORDER BY fecha_apertura DESC
  LIMIT 1;

  IF v_caja_id IS NULL THEN
    RAISE EXCEPTION 'Debe tener una caja abierta para anular consumos';
  END IF;

  SELECT id, estadia_id, producto_id, cantidad, subtotal INTO v_consumo
  FROM public.consumos_estadia
  WHERE id = p_consumo_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Consumo no encontrado';
  END IF;

  SELECT id, monto_tiempo, estado INTO v_estadia
  FROM public.estadias
  WHERE id = v_consumo.estadia_id
    AND estado = 'ACTIVA'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Solo se pueden anular consumos de una estadía activa';
  END IF;

  -- Lock product and restore stock
  UPDATE public.productos
  SET stock = stock + v_consumo.cantidad
  WHERE id = v_consumo.producto_id;

  DELETE FROM public.consumos_estadia
  WHERE id = p_consumo_id;

  SELECT COALESCE(SUM(subtotal), 0) INTO v_nuevo_monto_consumos
  FROM public.consumos_estadia
  WHERE estadia_id = v_estadia.id;

  v_nuevo_monto_total := v_estadia.monto_tiempo + v_nuevo_monto_consumos;

  UPDATE public.estadias
  SET monto_consumos = v_nuevo_monto_consumos,
      monto_total = v_nuevo_monto_total
  WHERE id = v_estadia.id;

  INSERT INTO public.logs_auditoria (
    usuario_id,
    accion,
    tabla_afectada,
    registro_id,
    detalles
  ) VALUES (
    v_user_id,
    'ANULACION_CONSUMO_BAR',
    'consumos_estadia',
    p_consumo_id,
    jsonb_build_object(
      'consumo_id', p_consumo_id,
      'estadia_id', v_estadia.id,
      'producto_id', v_consumo.producto_id,
      'cantidad', v_consumo.cantidad,
      'subtotal_anulado', v_consumo.subtotal,
      'motivo', trim(p_motivo)
    )
  );

  RETURN jsonb_build_object(
    'consumo_id', p_consumo_id,
    'estadia_id', v_estadia.id,
    'monto_consumos', v_nuevo_monto_consumos,
    'monto_total', v_nuevo_monto_total
  );
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_anular_consumo(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_anular_consumo(UUID, TEXT) TO authenticated;

-- 7.4 rpc_checkout_estadia
CREATE OR REPLACE FUNCTION public.rpc_checkout_estadia(
  p_estadia_id UUID,
  p_pagos JSONB,
  p_observaciones TEXT DEFAULT NULL,
  p_comprobante_emitido BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_role public.rol_usuario := private.current_user_role();
  v_caja_id UUID;
  v_estadia RECORD;
  v_monto_consumos NUMERIC(10,2);
  v_monto_total NUMERIC(10,2);
  v_total_pagado NUMERIC(10,2) := 0;
  v_pago RECORD;
  v_metodo public.metodo_pago;
  v_monto_pago NUMERIC(10,2);
BEGIN
  IF v_user_id IS NULL OR v_role IS NULL OR v_role NOT IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA') THEN
    RAISE EXCEPTION 'Acceso denegado para realizar check-out';
  END IF;

  IF p_pagos IS NULL OR jsonb_typeof(p_pagos) <> 'array' OR jsonb_array_length(p_pagos) = 0 THEN
    RAISE EXCEPTION 'Debe registrar al menos un medio de pago';
  END IF;

  SELECT id INTO v_caja_id
  FROM public.cajas_sesion
  WHERE usuario_id = v_user_id
    AND estado = 'ABIERTA'
  ORDER BY fecha_apertura DESC
  LIMIT 1
  FOR UPDATE;

  IF v_caja_id IS NULL THEN
    RAISE EXCEPTION 'Debe tener una caja abierta para realizar el check-out';
  END IF;

  SELECT id, habitacion_id, monto_tiempo, estado INTO v_estadia
  FROM public.estadias
  WHERE id = p_estadia_id
    AND estado = 'ACTIVA'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Estadía activa no encontrada';
  END IF;

  SELECT COALESCE(SUM(subtotal), 0) INTO v_monto_consumos
  FROM public.consumos_estadia
  WHERE estadia_id = p_estadia_id;

  v_monto_total := v_estadia.monto_tiempo + v_monto_consumos;

  -- Validate every payment item and compute total paid
  FOR v_pago IN SELECT elem FROM jsonb_array_elements(p_pagos) AS t(elem)
  LOOP
    BEGIN
      v_metodo := (v_pago.elem->>'metodo')::public.metodo_pago;
    EXCEPTION WHEN invalid_text_representation THEN
      RAISE EXCEPTION 'Método de pago inválido: %', COALESCE(v_pago.elem->>'metodo', 'NULL');
    END;

    v_monto_pago := (v_pago.elem->>'monto')::numeric;
    IF v_monto_pago IS NULL OR v_monto_pago <= 0 THEN
      RAISE EXCEPTION 'Cada pago debe tener un monto mayor a 0';
    END IF;

    v_total_pagado := v_total_pagado + v_monto_pago;
  END LOOP;

  IF v_total_pagado < v_monto_total THEN
    RAISE EXCEPTION 'Cobro incompleto: total requerido %, pagado %', v_monto_total, v_total_pagado;
  END IF;

  -- Insert payments linked to caller's open cash session
  FOR v_pago IN SELECT elem FROM jsonb_array_elements(p_pagos) AS t(elem)
  LOOP
    INSERT INTO public.pagos_estadia (
      estadia_id,
      caja_sesion_id,
      metodo,
      monto
    ) VALUES (
      p_estadia_id,
      v_caja_id,
      (v_pago.elem->>'metodo')::public.metodo_pago,
      (v_pago.elem->>'monto')::numeric
    );
  END LOOP;

  UPDATE public.estadias
  SET estado = 'FINALIZADA',
      fecha_salida = NOW(),
      monto_consumos = v_monto_consumos,
      monto_total = v_monto_total,
      checkout_caja_sesion_id = v_caja_id,
      comprobante_emitido = COALESCE(p_comprobante_emitido, false),
      observaciones = COALESCE(p_observaciones, observaciones)
  WHERE id = p_estadia_id;

  -- Anti-fraud invariant: checked-out rooms always transition to LIMPIEZA
  UPDATE public.habitaciones
  SET estado = 'LIMPIEZA',
      updated_at = NOW()
  WHERE id = v_estadia.habitacion_id;

  INSERT INTO public.logs_auditoria (
    usuario_id,
    accion,
    tabla_afectada,
    registro_id,
    detalles
  ) VALUES (
    v_user_id,
    'CHECKOUT_LIQUIDACION',
    'estadias',
    p_estadia_id,
    jsonb_build_object(
      'estadia_id', p_estadia_id,
      'habitacion_id', v_estadia.habitacion_id,
      'checkout_caja_sesion_id', v_caja_id,
      'monto_tiempo', v_estadia.monto_tiempo,
      'monto_consumos', v_monto_consumos,
      'monto_total', v_monto_total,
      'total_pagado', v_total_pagado,
      'comprobante_emitido', COALESCE(p_comprobante_emitido, false)
    )
  );

  RETURN jsonb_build_object(
    'estadia_id', p_estadia_id,
    'monto_tiempo', v_estadia.monto_tiempo,
    'monto_consumos', v_monto_consumos,
    'monto_total', v_monto_total,
    'total_pagado', v_total_pagado
  );
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_checkout_estadia(UUID, JSONB, TEXT, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_checkout_estadia(UUID, JSONB, TEXT, BOOLEAN) TO authenticated;

-- 7.5 rpc_cerrar_caja_ciega
CREATE OR REPLACE FUNCTION public.rpc_cerrar_caja_ciega(
  p_caja_sesion_id UUID,
  p_billetes JSONB,
  p_observaciones TEXT DEFAULT NULL,
  p_pase_posta JSONB DEFAULT '[]'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_role public.rol_usuario := private.current_user_role();
  v_caja RECORD;
  v_item RECORD;
  v_denom INTEGER;
  v_cant INTEGER;
  v_monto_declarado NUMERIC(10,2) := 0;
  v_cobros_efectivo NUMERIC(10,2) := 0;
  v_ingresos_efectivo NUMERIC(10,2) := 0;
  v_egresos_efectivo NUMERIC(10,2) := 0;
  v_total_sistema_efectivo NUMERIC(10,2) := 0;
  v_diferencia_efectivo NUMERIC(10,2) := 0;
  v_fecha_cierre TIMESTAMPTZ := NOW();
BEGIN
  IF v_user_id IS NULL OR v_role IS NULL OR v_role NOT IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA') THEN
    RAISE EXCEPTION 'Acceso denegado para cerrar caja';
  END IF;

  IF p_billetes IS NULL OR jsonb_typeof(p_billetes) <> 'array' THEN
    RAISE EXCEPTION 'El desglose de billetes es obligatorio';
  END IF;

  SELECT * INTO v_caja
  FROM public.cajas_sesion
  WHERE id = p_caja_sesion_id
    AND usuario_id = v_user_id
    AND estado = 'ABIERTA'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No se encontró una sesión de caja abierta perteneciente al operador actual';
  END IF;

  -- Strict ARS denomination allowlist validation
  FOR v_item IN SELECT elem FROM jsonb_array_elements(p_billetes) AS t(elem)
  LOOP
    v_denom := (v_item.elem->>'denominacion')::integer;
    v_cant := (v_item.elem->>'cantidad')::integer;

    IF v_denom IS NULL OR v_denom NOT IN (10, 20, 50, 100, 200, 500, 1000, 2000, 10000, 20000) THEN
      RAISE EXCEPTION 'Denominación de billete no permitida: %', COALESCE(v_denom::text, 'NULL');
    END IF;

    IF v_cant IS NULL OR v_cant < 0 OR v_cant > 100000 THEN
      RAISE EXCEPTION 'Cantidad inválida para denominación %', v_denom;
    END IF;

    v_monto_declarado := v_monto_declarado + (v_denom::numeric * v_cant::numeric);
  END LOOP;

  SELECT COALESCE(SUM(monto), 0) INTO v_cobros_efectivo
  FROM public.pagos_estadia
  WHERE caja_sesion_id = p_caja_sesion_id
    AND metodo = 'EFECTIVO';

  SELECT COALESCE(SUM(monto), 0) INTO v_ingresos_efectivo
  FROM public.movimientos_caja
  WHERE caja_sesion_id = p_caja_sesion_id
    AND tipo = 'INGRESO'
    AND metodo_pago = 'EFECTIVO';

  SELECT COALESCE(SUM(monto), 0) INTO v_egresos_efectivo
  FROM public.movimientos_caja
  WHERE caja_sesion_id = p_caja_sesion_id
    AND tipo = 'EGRESO'
    AND metodo_pago = 'EFECTIVO';

  v_total_sistema_efectivo :=
    v_caja.monto_inicial + v_cobros_efectivo + v_ingresos_efectivo - v_egresos_efectivo;
  v_diferencia_efectivo := v_monto_declarado - v_total_sistema_efectivo;

  UPDATE public.cajas_sesion
  SET estado = 'CERRADA',
      fecha_cierre = v_fecha_cierre,
      monto_declarado_efectivo = v_monto_declarado,
      total_sistema_efectivo = v_total_sistema_efectivo,
      diferencia_efectivo = v_diferencia_efectivo,
      observaciones = NULLIF(trim(COALESCE(p_observaciones, '')), ''),
      pase_posta = COALESCE(p_pase_posta, '[]'::jsonb)
  WHERE id = p_caja_sesion_id;

  INSERT INTO public.logs_auditoria (
    usuario_id,
    accion,
    tabla_afectada,
    registro_id,
    detalles
  ) VALUES (
    v_user_id,
    'CIERRE_CAJA_ARQUEO_CIEGO',
    'cajas_sesion',
    p_caja_sesion_id,
    jsonb_build_object(
      'caja_sesion_id', p_caja_sesion_id,
      'billetes_desglose', p_billetes,
      'monto_declarado_efectivo', v_monto_declarado,
      'total_sistema_efectivo', v_total_sistema_efectivo,
      'diferencia_efectivo', v_diferencia_efectivo,
      'observaciones', p_observaciones,
      'pase_posta', COALESCE(p_pase_posta, '[]'::jsonb)
    )
  );

  IF v_diferencia_efectivo <> 0 THEN
    INSERT INTO public.logs_auditoria (
      usuario_id,
      accion,
      tabla_afectada,
      registro_id,
      detalles
    ) VALUES (
      v_user_id,
      'DISCREPANCIA_ARQUEO_CAJA',
      'cajas_sesion',
      p_caja_sesion_id,
      jsonb_build_object(
        'caja_sesion_id', p_caja_sesion_id,
        'diferencia_efectivo', v_diferencia_efectivo,
        'tipo', CASE WHEN v_diferencia_efectivo < 0 THEN 'FALTANTE' ELSE 'SOBRANTE' END,
        'monto_declarado_efectivo', v_monto_declarado,
        'total_sistema_efectivo', v_total_sistema_efectivo
      )
    );
  END IF;

  -- Blind cash close: only ADMIN receives system totals and variance
  IF v_role = 'ADMIN' THEN
    RETURN jsonb_build_object(
      'caja_sesion_id', p_caja_sesion_id,
      'fecha_cierre', v_fecha_cierre,
      'monto_declarado_efectivo', v_monto_declarado,
      'total_sistema_efectivo', v_total_sistema_efectivo,
      'diferencia_efectivo', v_diferencia_efectivo
    );
  END IF;

  RETURN jsonb_build_object(
    'caja_sesion_id', p_caja_sesion_id,
    'fecha_cierre', v_fecha_cierre,
    'monto_declarado_efectivo', v_monto_declarado
  );
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_cerrar_caja_ciega(UUID, JSONB, TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_cerrar_caja_ciega(UUID, JSONB, TEXT, JSONB) TO authenticated;

-- 7.6 rpc_resumen_ventas_kiosko (ADMIN only — NULL-safe role check)
CREATE OR REPLACE FUNCTION public.rpc_resumen_ventas_kiosko()
RETURNS TABLE (
  producto_id UUID,
  unidades_vendidas BIGINT,
  ingresos_totales NUMERIC,
  costo_total NUMERIC,
  ganancia_neta NUMERIC
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF private.current_user_role() IS DISTINCT FROM 'ADMIN' THEN
    RAISE EXCEPTION 'Acceso denegado: solo el rol ADMIN puede consultar el resumen de ventas de kiosco';
  END IF;

  RETURN QUERY
  SELECT
    c.producto_id,
    COALESCE(SUM(c.cantidad), 0)::BIGINT AS unidades_vendidas,
    COALESCE(SUM(c.subtotal), 0)::NUMERIC AS ingresos_totales,
    COALESCE(SUM(c.precio_costo_unitario * c.cantidad), 0)::NUMERIC AS costo_total,
    COALESCE(SUM((c.precio_unitario - c.precio_costo_unitario) * c.cantidad), 0)::NUMERIC AS ganancia_neta
  FROM public.consumos_estadia c
  GROUP BY c.producto_id;
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_resumen_ventas_kiosko() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_resumen_ventas_kiosko() TO authenticated;

-- 7.7 rpc_limpieza_cambiar_estado
CREATE OR REPLACE FUNCTION public.rpc_limpieza_cambiar_estado(
  p_habitacion_id UUID,
  p_nuevo_estado public.estado_habitacion,
  p_observaciones TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_role public.rol_usuario := private.current_user_role();
  v_hab RECORD;
  v_accion TEXT;
BEGIN
  IF v_user_id IS NULL OR v_role IS NULL OR v_role NOT IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA', 'MUCAMA') THEN
    RAISE EXCEPTION 'Acceso denegado para gestionar limpieza';
  END IF;

  IF p_nuevo_estado NOT IN ('LIBRE', 'LIMPIEZA') THEN
    RAISE EXCEPTION 'Transición de limpieza inválida: solo se permite LIBRE o LIMPIEZA';
  END IF;

  SELECT id, numero, estado INTO v_hab
  FROM public.habitaciones
  WHERE id = p_habitacion_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Habitación no encontrada';
  END IF;

  IF v_role = 'MUCAMA' THEN
    IF NOT (v_hab.estado = 'LIMPIEZA' AND p_nuevo_estado = 'LIBRE') THEN
      RAISE EXCEPTION 'El rol MUCAMA solo puede finalizar limpieza (LIMPIEZA -> LIBRE)';
    END IF;
  ELSE
    IF v_hab.estado IN ('OCUPADA', 'POR_VENCER', 'EN_COBRO') THEN
      RAISE EXCEPTION 'No se puede cambiar el estado de limpieza de una habitación ocupada sin check-out';
    END IF;
  END IF;

  UPDATE public.habitaciones
  SET estado = p_nuevo_estado,
      updated_at = NOW()
  WHERE id = p_habitacion_id;

  v_accion := CASE
    WHEN p_nuevo_estado = 'LIBRE' THEN 'FINALIZACION_LIMPIEZA'
    ELSE 'INICIO_LIMPIEZA'
  END;

  INSERT INTO public.logs_auditoria (
    usuario_id,
    accion,
    tabla_afectada,
    registro_id,
    detalles
  ) VALUES (
    v_user_id,
    v_accion,
    'habitaciones',
    p_habitacion_id,
    jsonb_build_object(
      'habitacion_id', p_habitacion_id,
      'habitacion_numero', v_hab.numero,
      'estado_anterior', v_hab.estado,
      'estado_nuevo', p_nuevo_estado,
      'observaciones', p_observaciones
    )
  );

  RETURN jsonb_build_object(
    'habitacion_id', p_habitacion_id,
    'estado_anterior', v_hab.estado,
    'estado_nuevo', p_nuevo_estado
  );
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_limpieza_cambiar_estado(UUID, public.estado_habitacion, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_limpieza_cambiar_estado(UUID, public.estado_habitacion, TEXT) TO authenticated;

-- 7.8 rpc_get_ultimo_pase_posta (returns only non-sensitive handover fields for active reception staff)
CREATE OR REPLACE FUNCTION public.rpc_get_ultimo_pase_posta()
RETURNS TABLE (
  caja_sesion_id UUID,
  fecha_cierre TIMESTAMPTZ,
  cajero_nombre TEXT,
  pase_posta JSONB
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_role public.rol_usuario := private.current_user_role();
BEGIN
  IF v_role IS NULL OR v_role NOT IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA') THEN
    RAISE EXCEPTION 'Acceso denegado para consultar el pase de posta';
  END IF;

  RETURN QUERY
  SELECT
    c.id AS caja_sesion_id,
    c.fecha_cierre,
    COALESCE(p.nombre_completo, 'Turno anterior') AS cajero_nombre,
    COALESCE(c.pase_posta, '[]'::jsonb) AS pase_posta
  FROM public.cajas_sesion c
  LEFT JOIN public.perfiles p ON p.id = c.usuario_id
  WHERE c.estado = 'CERRADA'
  ORDER BY c.fecha_cierre DESC NULLS LAST
  LIMIT 1;
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_get_ultimo_pase_posta() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_get_ultimo_pase_posta() TO authenticated;

-- 7.9 rpc_get_historial_cajas (ADMIN only — exposes theoretical cash and variance)
CREATE OR REPLACE FUNCTION public.rpc_get_historial_cajas(
  p_limit INTEGER DEFAULT 50
)
RETURNS TABLE (
  id UUID,
  usuario_id UUID,
  cajero_nombre TEXT,
  monto_inicial NUMERIC,
  monto_declarado_efectivo NUMERIC,
  total_sistema_efectivo NUMERIC,
  diferencia_efectivo NUMERIC,
  estado public.estado_caja,
  fecha_apertura TIMESTAMPTZ,
  fecha_cierre TIMESTAMPTZ,
  observaciones TEXT,
  pase_posta JSONB
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_limit INTEGER := LEAST(GREATEST(COALESCE(p_limit, 50), 1), 200);
BEGIN
  IF private.current_user_role() IS DISTINCT FROM 'ADMIN' THEN
    RAISE EXCEPTION 'Acceso denegado: solo el rol ADMIN puede consultar el historial de arqueos de caja';
  END IF;

  RETURN QUERY
  SELECT
    c.id,
    c.usuario_id,
    COALESCE(p.nombre_completo, 'Operador') AS cajero_nombre,
    c.monto_inicial,
    c.monto_declarado_efectivo,
    c.total_sistema_efectivo,
    c.diferencia_efectivo,
    c.estado,
    c.fecha_apertura,
    c.fecha_cierre,
    c.observaciones,
    COALESCE(c.pase_posta, '[]'::jsonb) AS pase_posta
  FROM public.cajas_sesion c
  LEFT JOIN public.perfiles p ON p.id = c.usuario_id
  ORDER BY c.fecha_apertura DESC
  LIMIT v_limit;
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_get_historial_cajas(INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_get_historial_cajas(INTEGER) TO authenticated;
