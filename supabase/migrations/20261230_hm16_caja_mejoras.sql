-- ==============================================================================
-- MIGRATION: 20261230_hm16_caja_mejoras.sql
-- HM-16: Cash Register Enhancements
--   - Carryover balance (saldo_proximo_turno) & card vouchers total on cajas_sesion
--   - Updated atomic rpc_cerrar_caja_ciega (6-arg) with carryover & blind-mode guard
--   - Read-only rpc_verificar_arqueo_caja respecting blind-mode configuration
--   - Safe rpc_actualizar_observaciones_caja for open shift notes
--   - Updated rpc_get_ultimo_pase_posta returning saldo_proximo_turno
-- 100% Idempotent — Safe to re-run in Supabase SQL Editor or CLI.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. ADD COLUMNS & NON-NEGATIVE CHECK CONSTRAINTS ON public.cajas_sesion
-- ------------------------------------------------------------------------------
ALTER TABLE public.cajas_sesion
  ADD COLUMN IF NOT EXISTS saldo_proximo_turno NUMERIC(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_vouchers_tarjetas NUMERIC(10,2) NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'cajas_sesion_saldo_proximo_turno_non_negative'
      AND conrelid = 'public.cajas_sesion'::regclass
  ) THEN
    ALTER TABLE public.cajas_sesion
      ADD CONSTRAINT cajas_sesion_saldo_proximo_turno_non_negative
      CHECK (saldo_proximo_turno >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'cajas_sesion_total_vouchers_non_negative'
      AND conrelid = 'public.cajas_sesion'::regclass
  ) THEN
    ALTER TABLE public.cajas_sesion
      ADD CONSTRAINT cajas_sesion_total_vouchers_non_negative
      CHECK (total_vouchers_tarjetas >= 0);
  END IF;
END $$;

-- ------------------------------------------------------------------------------
-- 2. RECREATE public.rpc_cerrar_caja_ciega (DROP OLD 4-ARG & 6-ARG OVERLOADS)
-- ------------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.rpc_cerrar_caja_ciega(UUID, JSONB, TEXT, JSONB);
DROP FUNCTION IF EXISTS public.rpc_cerrar_caja_ciega(UUID, JSONB, TEXT, JSONB, NUMERIC, NUMERIC);

CREATE OR REPLACE FUNCTION public.rpc_cerrar_caja_ciega(
  p_caja_sesion_id UUID,
  p_billetes JSONB,
  p_observaciones TEXT DEFAULT NULL,
  p_pase_posta JSONB DEFAULT '[]'::jsonb,
  p_saldo_proximo_turno NUMERIC DEFAULT 0,
  p_total_vouchers_tarjetas NUMERIC DEFAULT 0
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
  v_saldo_proximo_turno NUMERIC(10,2) := COALESCE(p_saldo_proximo_turno, 0);
  v_total_vouchers_tarjetas NUMERIC(10,2) := COALESCE(p_total_vouchers_tarjetas, 0);
  v_efectivo_retiro NUMERIC(10,2) := 0;
  v_cobros_efectivo NUMERIC(10,2) := 0;
  v_ingresos_efectivo NUMERIC(10,2) := 0;
  v_egresos_efectivo NUMERIC(10,2) := 0;
  v_total_sistema_efectivo NUMERIC(10,2) := 0;
  v_diferencia_efectivo NUMERIC(10,2) := 0;
  v_modo_ciego BOOLEAN := true;
  v_fecha_cierre TIMESTAMPTZ := NOW();
BEGIN
  IF v_user_id IS NULL OR v_role IS NULL OR v_role NOT IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA') THEN
    RAISE EXCEPTION 'Acceso denegado para cerrar caja';
  END IF;

  IF p_billetes IS NULL OR jsonb_typeof(p_billetes) <> 'array' THEN
    RAISE EXCEPTION 'El desglose de billetes es obligatorio';
  END IF;

  IF v_saldo_proximo_turno < 0 THEN
    RAISE EXCEPTION 'El saldo para el próximo turno no puede ser negativo';
  END IF;

  IF v_total_vouchers_tarjetas < 0 THEN
    RAISE EXCEPTION 'El total de vouchers/tarjetas no puede ser negativo';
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

  IF v_saldo_proximo_turno > v_monto_declarado THEN
    RAISE EXCEPTION 'El saldo para el próximo turno (%) no puede superar el efectivo físico declarado (%)',
      v_saldo_proximo_turno, v_monto_declarado;
  END IF;

  v_efectivo_retiro := v_monto_declarado - v_saldo_proximo_turno;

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

  -- Check blind close setting (supports main 'operacion_hotel' config and standalone 'seguridad' key)
  SELECT COALESCE(
    (
      SELECT (valor->'seguridad'->>'modoArqueoCiego')::boolean
      FROM public.configuracion_hotel
      WHERE clave = 'operacion_hotel'
      LIMIT 1
    ),
    (
      SELECT (valor->>'modoArqueoCiego')::boolean
      FROM public.configuracion_hotel
      WHERE clave = 'seguridad'
      LIMIT 1
    ),
    true
  ) INTO v_modo_ciego;

  UPDATE public.cajas_sesion
  SET estado = 'CERRADA',
      fecha_cierre = v_fecha_cierre,
      monto_declarado_efectivo = v_monto_declarado,
      total_sistema_efectivo = v_total_sistema_efectivo,
      diferencia_efectivo = v_diferencia_efectivo,
      saldo_proximo_turno = v_saldo_proximo_turno,
      total_vouchers_tarjetas = v_total_vouchers_tarjetas,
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
      'saldo_proximo_turno', v_saldo_proximo_turno,
      'efectivo_retiro', v_efectivo_retiro,
      'total_vouchers_tarjetas', v_total_vouchers_tarjetas,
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
        'total_sistema_efectivo', v_total_sistema_efectivo,
        'saldo_proximo_turno', v_saldo_proximo_turno,
        'efectivo_retiro', v_efectivo_retiro
      )
    );
  END IF;

  -- Blind cash close enforcement: system totals & variance exposed only to ADMIN or when blind mode is explicitly disabled
  IF v_role = 'ADMIN' OR NOT v_modo_ciego THEN
    RETURN jsonb_build_object(
      'caja_sesion_id', p_caja_sesion_id,
      'fecha_cierre', v_fecha_cierre,
      'monto_declarado_efectivo', v_monto_declarado,
      'saldo_proximo_turno', v_saldo_proximo_turno,
      'efectivo_retiro', v_efectivo_retiro,
      'total_vouchers_tarjetas', v_total_vouchers_tarjetas,
      'tiene_diferencia', (v_diferencia_efectivo <> 0),
      'modo_ciego', false,
      'total_sistema_efectivo', v_total_sistema_efectivo,
      'diferencia_efectivo', v_diferencia_efectivo,
      'monto_inicial', v_caja.monto_inicial,
      'cobros_efectivo', v_cobros_efectivo,
      'ingresos_efectivo', v_ingresos_efectivo,
      'egresos_efectivo', v_egresos_efectivo
    );
  END IF;

  RETURN jsonb_build_object(
    'caja_sesion_id', p_caja_sesion_id,
    'fecha_cierre', v_fecha_cierre,
    'monto_declarado_efectivo', v_monto_declarado,
    'saldo_proximo_turno', v_saldo_proximo_turno,
    'efectivo_retiro', v_efectivo_retiro,
    'total_vouchers_tarjetas', v_total_vouchers_tarjetas,
    'tiene_diferencia', (v_diferencia_efectivo <> 0),
    'modo_ciego', true
  );
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_cerrar_caja_ciega(UUID, JSONB, TEXT, JSONB, NUMERIC, NUMERIC) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_cerrar_caja_ciega(UUID, JSONB, TEXT, JSONB, NUMERIC, NUMERIC) TO authenticated;

-- ------------------------------------------------------------------------------
-- 3. RPC public.rpc_verificar_arqueo_caja (rate-limited & audited in blind mode)
-- ------------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.rpc_verificar_arqueo_caja(UUID, NUMERIC);

CREATE OR REPLACE FUNCTION public.rpc_verificar_arqueo_caja(
  p_caja_sesion_id UUID,
  p_monto_declarado NUMERIC
)
RETURNS JSONB
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_role public.rol_usuario := private.current_user_role();
  v_caja RECORD;
  v_cobros_efectivo NUMERIC(10,2) := 0;
  v_ingresos_efectivo NUMERIC(10,2) := 0;
  v_egresos_efectivo NUMERIC(10,2) := 0;
  v_total_sistema_efectivo NUMERIC(10,2) := 0;
  v_diferencia NUMERIC(10,2) := 0;
  v_modo_ciego BOOLEAN := true;
  v_intentos_previos INTEGER := 0;
  v_max_intentos CONSTANT INTEGER := 2;
BEGIN
  IF v_user_id IS NULL OR v_role IS NULL OR v_role NOT IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA') THEN
    RAISE EXCEPTION 'Acceso denegado para verificar el arqueo de caja';
  END IF;

  IF p_monto_declarado IS NULL OR p_monto_declarado < 0 THEN
    RAISE EXCEPTION 'El monto declarado debe ser mayor o igual a 0';
  END IF;

  -- Lock open session row to serialize blind-mode verification attempts
  SELECT id, monto_inicial INTO v_caja
  FROM public.cajas_sesion
  WHERE id = p_caja_sesion_id
    AND usuario_id = v_user_id
    AND estado = 'ABIERTA'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No se encontró una sesión de caja abierta perteneciente al operador actual';
  END IF;

  SELECT COALESCE(
    (
      SELECT (valor->'seguridad'->>'modoArqueoCiego')::boolean
      FROM public.configuracion_hotel
      WHERE clave = 'operacion_hotel'
      LIMIT 1
    ),
    (
      SELECT (valor->>'modoArqueoCiego')::boolean
      FROM public.configuracion_hotel
      WHERE clave = 'seguridad'
      LIMIT 1
    ),
    true
  ) INTO v_modo_ciego;

  -- Prevent blind-mode oracle probing: limit to 2 pre-close checks per open shift & audit each attempt
  IF v_role <> 'ADMIN' AND v_modo_ciego THEN
    SELECT COUNT(*)::INTEGER INTO v_intentos_previos
    FROM public.logs_auditoria
    WHERE tabla_afectada = 'cajas_sesion'
      AND registro_id = p_caja_sesion_id
      AND accion = 'VERIFICACION_ARQUEO_CIEGO';

    IF v_intentos_previos >= v_max_intentos THEN
      RETURN jsonb_build_object(
        'coincide', false,
        'modo_ciego', true,
        'limite_alcanzado', true,
        'intentos_restantes', 0
      );
    END IF;
  END IF;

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
  v_diferencia := p_monto_declarado - v_total_sistema_efectivo;

  IF v_role = 'ADMIN' OR NOT v_modo_ciego THEN
    RETURN jsonb_build_object(
      'coincide', (v_diferencia = 0),
      'modo_ciego', false,
      'limite_alcanzado', false,
      'monto_inicial', v_caja.monto_inicial,
      'cobros_efectivo', v_cobros_efectivo,
      'ingresos_efectivo', v_ingresos_efectivo,
      'egresos_efectivo', v_egresos_efectivo,
      'total_sistema_efectivo', v_total_sistema_efectivo,
      'diferencia_efectivo', v_diferencia
    );
  END IF;

  -- Record blind verification attempt in immutable audit log
  INSERT INTO public.logs_auditoria (
    usuario_id,
    accion,
    tabla_afectada,
    registro_id,
    detalles
  ) VALUES (
    v_user_id,
    'VERIFICACION_ARQUEO_CIEGO',
    'cajas_sesion',
    p_caja_sesion_id,
    jsonb_build_object(
      'caja_sesion_id', p_caja_sesion_id,
      'intento', v_intentos_previos + 1,
      'monto_declarado_efectivo', p_monto_declarado,
      'coincide', (v_diferencia = 0)
    )
  );

  -- Blind mode active for non-ADMIN: never leak system totals or exact variance
  RETURN jsonb_build_object(
    'coincide', (v_diferencia = 0),
    'modo_ciego', true,
    'limite_alcanzado', false,
    'intentos_restantes', GREATEST(0, v_max_intentos - (v_intentos_previos + 1))
  );
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_verificar_arqueo_caja(UUID, NUMERIC) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_verificar_arqueo_caja(UUID, NUMERIC) TO authenticated;

-- ------------------------------------------------------------------------------
-- 4. SAFE RPC public.rpc_actualizar_observaciones_caja
-- ------------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.rpc_actualizar_observaciones_caja(UUID, TEXT);

CREATE OR REPLACE FUNCTION public.rpc_actualizar_observaciones_caja(
  p_caja_sesion_id UUID,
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
  v_updated_id UUID;
  v_clean_obs TEXT := NULLIF(left(trim(COALESCE(p_observaciones, '')), 500), '');
BEGIN
  IF v_user_id IS NULL OR v_role IS NULL OR v_role NOT IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA') THEN
    RAISE EXCEPTION 'Acceso denegado para actualizar observaciones de caja';
  END IF;

  UPDATE public.cajas_sesion
  SET observaciones = v_clean_obs
  WHERE id = p_caja_sesion_id
    AND estado = 'ABIERTA'
    AND (v_role = 'ADMIN' OR usuario_id = v_user_id)
  RETURNING id INTO v_updated_id;

  IF v_updated_id IS NULL THEN
    RAISE EXCEPTION 'No se encontró una sesión de caja abierta autorizada para actualizar';
  END IF;

  RETURN jsonb_build_object(
    'caja_sesion_id', v_updated_id,
    'observaciones', COALESCE(v_clean_obs, '')
  );
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_actualizar_observaciones_caja(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_actualizar_observaciones_caja(UUID, TEXT) TO authenticated;

-- ------------------------------------------------------------------------------
-- 5. RECREATE public.rpc_get_ultimo_pase_posta WITH saldo_proximo_turno
-- ------------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.rpc_get_ultimo_pase_posta();

CREATE OR REPLACE FUNCTION public.rpc_get_ultimo_pase_posta()
RETURNS TABLE (
  caja_sesion_id UUID,
  fecha_cierre TIMESTAMPTZ,
  cajero_nombre TEXT,
  pase_posta JSONB,
  saldo_proximo_turno NUMERIC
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
    COALESCE(c.pase_posta, '[]'::jsonb) AS pase_posta,
    COALESCE(c.saldo_proximo_turno, 0)::NUMERIC AS saldo_proximo_turno
  FROM public.cajas_sesion c
  LEFT JOIN public.perfiles p ON p.id = c.usuario_id
  WHERE c.estado = 'CERRADA'
  ORDER BY c.fecha_cierre DESC NULLS LAST
  LIMIT 1;
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_get_ultimo_pase_posta() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_get_ultimo_pase_posta() TO authenticated;
