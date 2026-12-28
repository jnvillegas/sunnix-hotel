-- Performance optimization migration: B-tree indexes & server-side SQL aggregation RPCs.
-- Note: apply to database via Supabase CLI or dashboard (do NOT push blindly without review).

-- ============================================================================
-- 1. Missing B-tree Indexes for hot operational and reporting queries
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_estadias_estado_created_at
  ON public.estadias (estado, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_pagos_estadia_created_at
  ON public.pagos_estadia (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_consumos_estadia_created_at
  ON public.consumos_estadia (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_movimientos_caja_usuario_created_at
  ON public.movimientos_caja (usuario_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_movimientos_caja_created_at
  ON public.movimientos_caja (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_cajas_sesion_estado_fecha_cierre
  ON public.cajas_sesion (estado, fecha_cierre DESC);

CREATE INDEX IF NOT EXISTS idx_cajas_sesion_fecha_apertura
  ON public.cajas_sesion (fecha_apertura DESC);

CREATE INDEX IF NOT EXISTS idx_reservas_turno_fecha_inicio
  ON public.reservas_turno (fecha_inicio DESC);

CREATE INDEX IF NOT EXISTS idx_reservas_turno_habitacion_id
  ON public.reservas_turno (habitacion_id);

CREATE INDEX IF NOT EXISTS idx_reservas_turno_usuario_id
  ON public.reservas_turno (usuario_id);

CREATE INDEX IF NOT EXISTS idx_logs_auditoria_usuario_id
  ON public.logs_auditoria (usuario_id);

-- ============================================================================
-- 2. Bounded kiosk sales summary RPC (ADMIN only)
-- ============================================================================

DROP FUNCTION IF EXISTS public.rpc_resumen_ventas_kiosko();

CREATE OR REPLACE FUNCTION public.rpc_resumen_ventas_kiosko(
  p_desde TIMESTAMPTZ DEFAULT NULL,
  p_hasta TIMESTAMPTZ DEFAULT NULL
)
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
DECLARE
  v_desde TIMESTAMPTZ := COALESCE(p_desde, NOW() - INTERVAL '90 days');
  v_hasta TIMESTAMPTZ := COALESCE(p_hasta, NOW());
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
  WHERE c.created_at >= v_desde
    AND c.created_at <= v_hasta
  GROUP BY c.producto_id;
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_resumen_ventas_kiosko(TIMESTAMPTZ, TIMESTAMPTZ) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_resumen_ventas_kiosko(TIMESTAMPTZ, TIMESTAMPTZ) TO authenticated;

-- ============================================================================
-- 3. Executive report SQL aggregation RPC (ADMIN only, matches src/actions/reportes.ts)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.rpc_reporte_resumen(
  p_desde TIMESTAMPTZ,
  p_hasta TIMESTAMPTZ,
  p_turno TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_turno TEXT := NULLIF(UPPER(BTRIM(COALESCE(p_turno, ''))), '');
  v_total_estadias BIGINT := 0;
  v_total_facturado_estadias NUMERIC := 0;
  v_monto_estadias NUMERIC := 0;
  v_monto_consumos_estadias NUMERIC := 0;
  v_comprobantes_emitidos BIGINT := 0;
  v_turno_manana NUMERIC := 0;
  v_turno_tarde NUMERIC := 0;
  v_turno_noche NUMERIC := 0;
  v_total_pagos NUMERIC := 0;
  v_monto_efectivo NUMERIC := 0;
  v_monto_consumos_tabla NUMERIC := 0;
  v_personal_activo BIGINT := 0;
BEGIN
  IF private.current_user_role() IS DISTINCT FROM 'ADMIN' THEN
    RAISE EXCEPTION 'Acceso denegado: solo el rol ADMIN puede consultar reportes gerenciales';
  END IF;

  IF v_turno IS NOT NULL AND v_turno NOT IN ('MANANA', 'TARDE', 'NOCHE', 'TODOS') THEN
    RAISE EXCEPTION 'Filtro de turno inválido: %', v_turno;
  END IF;

  IF v_turno = 'TODOS' THEN
    v_turno := NULL;
  END IF;

  -- Aggregate finalized stays in the range, classified by Argentina local shift hour
  WITH estadias_clasificadas AS (
    SELECT
      COALESCE(e.monto_total, 0)::NUMERIC AS monto_total,
      COALESCE(e.monto_tiempo, 0)::NUMERIC AS monto_tiempo,
      COALESCE(e.monto_consumos, 0)::NUMERIC AS monto_consumos,
      COALESCE(e.comprobante_emitido, false) AS comprobante_emitido,
      CASE
        WHEN EXTRACT(HOUR FROM (COALESCE(e.fecha_salida, e.created_at) AT TIME ZONE 'America/Argentina/Buenos_Aires')) >= 7
         AND EXTRACT(HOUR FROM (COALESCE(e.fecha_salida, e.created_at) AT TIME ZONE 'America/Argentina/Buenos_Aires')) < 15
          THEN 'MANANA'
        WHEN EXTRACT(HOUR FROM (COALESCE(e.fecha_salida, e.created_at) AT TIME ZONE 'America/Argentina/Buenos_Aires')) >= 15
         AND EXTRACT(HOUR FROM (COALESCE(e.fecha_salida, e.created_at) AT TIME ZONE 'America/Argentina/Buenos_Aires')) < 23
          THEN 'TARDE'
        ELSE 'NOCHE'
      END AS shift_id
    FROM public.estadias e
    WHERE e.estado = 'FINALIZADA'
      AND e.created_at >= p_desde
      AND e.created_at <= p_hasta
  )
  SELECT
    COUNT(*)::BIGINT,
    COALESCE(SUM(monto_total), 0)::NUMERIC,
    COALESCE(SUM(monto_tiempo), 0)::NUMERIC,
    COALESCE(SUM(monto_consumos), 0)::NUMERIC,
    COUNT(*) FILTER (WHERE comprobante_emitido)::BIGINT,
    COALESCE(SUM(monto_total) FILTER (WHERE shift_id = 'MANANA'), 0)::NUMERIC,
    COALESCE(SUM(monto_total) FILTER (WHERE shift_id = 'TARDE'), 0)::NUMERIC,
    COALESCE(SUM(monto_total) FILTER (WHERE shift_id = 'NOCHE'), 0)::NUMERIC
  INTO
    v_total_estadias,
    v_total_facturado_estadias,
    v_monto_estadias,
    v_monto_consumos_estadias,
    v_comprobantes_emitidos,
    v_turno_manana,
    v_turno_tarde,
    v_turno_noche
  FROM estadias_clasificadas
  WHERE v_turno IS NULL OR shift_id = v_turno;

  -- Aggregate payments in the range
  WITH pagos_clasificados AS (
    SELECT
      p.metodo,
      COALESCE(p.monto, 0)::NUMERIC AS monto,
      CASE
        WHEN EXTRACT(HOUR FROM (p.created_at AT TIME ZONE 'America/Argentina/Buenos_Aires')) >= 7
         AND EXTRACT(HOUR FROM (p.created_at AT TIME ZONE 'America/Argentina/Buenos_Aires')) < 15
          THEN 'MANANA'
        WHEN EXTRACT(HOUR FROM (p.created_at AT TIME ZONE 'America/Argentina/Buenos_Aires')) >= 15
         AND EXTRACT(HOUR FROM (p.created_at AT TIME ZONE 'America/Argentina/Buenos_Aires')) < 23
          THEN 'TARDE'
        ELSE 'NOCHE'
      END AS shift_id
    FROM public.pagos_estadia p
    WHERE p.created_at >= p_desde
      AND p.created_at <= p_hasta
  )
  SELECT
    COALESCE(SUM(monto), 0)::NUMERIC,
    COALESCE(SUM(monto) FILTER (WHERE metodo = 'EFECTIVO'), 0)::NUMERIC
  INTO
    v_total_pagos,
    v_monto_efectivo
  FROM pagos_clasificados
  WHERE v_turno IS NULL OR shift_id = v_turno;

  -- Aggregate consumptions in the range
  WITH consumos_clasificados AS (
    SELECT
      COALESCE(c.subtotal, 0)::NUMERIC AS subtotal,
      CASE
        WHEN EXTRACT(HOUR FROM (c.created_at AT TIME ZONE 'America/Argentina/Buenos_Aires')) >= 7
         AND EXTRACT(HOUR FROM (c.created_at AT TIME ZONE 'America/Argentina/Buenos_Aires')) < 15
          THEN 'MANANA'
        WHEN EXTRACT(HOUR FROM (c.created_at AT TIME ZONE 'America/Argentina/Buenos_Aires')) >= 15
         AND EXTRACT(HOUR FROM (c.created_at AT TIME ZONE 'America/Argentina/Buenos_Aires')) < 23
          THEN 'TARDE'
        ELSE 'NOCHE'
      END AS shift_id
    FROM public.consumos_estadia c
    WHERE c.created_at >= p_desde
      AND c.created_at <= p_hasta
  )
  SELECT COALESCE(SUM(subtotal), 0)::NUMERIC
  INTO v_monto_consumos_tabla
  FROM consumos_clasificados
  WHERE v_turno IS NULL OR shift_id = v_turno;

  -- Active staff count
  SELECT COUNT(*)::BIGINT
  INTO v_personal_activo
  FROM public.perfiles
  WHERE activo = true;

  RETURN jsonb_build_object(
    'total_estadias', v_total_estadias,
    'total_facturado_estadias', v_total_facturado_estadias,
    'monto_estadias', v_monto_estadias,
    'monto_consumos_estadias', v_monto_consumos_estadias,
    'comprobantes_emitidos', v_comprobantes_emitidos,
    'turno_manana', v_turno_manana,
    'turno_tarde', v_turno_tarde,
    'turno_noche', v_turno_noche,
    'total_pagos', v_total_pagos,
    'monto_efectivo', v_monto_efectivo,
    'monto_consumos_tabla', v_monto_consumos_tabla,
    'personal_activo', v_personal_activo
  );
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_reporte_resumen(TIMESTAMPTZ, TIMESTAMPTZ, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_reporte_resumen(TIMESTAMPTZ, TIMESTAMPTZ, TEXT) TO authenticated;
