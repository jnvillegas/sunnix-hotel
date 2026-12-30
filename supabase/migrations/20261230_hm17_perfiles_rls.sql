-- ==============================================================================
-- MIGRATION: 20261230_hm17_perfiles_rls.sql
-- HM-17: Role Permissions & RLS Alignment (PERFILES)
--   - Allow SUPERVISOR & RECEPCIONISTA to UPDATE their own manual shift movements
--     (es_extraordinario = false) on their own OPEN cajas_sesion, while keeping
--     DELETE strictly ADMIN-only.
--   - Enforce es_extraordinario = false on INSERT for non-ADMIN roles.
--   - Reaffirm public.perfiles SELECT for active staff (including RECEPCIONISTA)
--     with INSERT/UPDATE/DELETE strictly ADMIN-only.
-- 100% Idempotent — Safe to re-run in Supabase SQL Editor or CLI.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. public.movimientos_caja: scoped manual movement UPDATE & INSERT policies
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "movimientos_caja_insert_ops" ON public.movimientos_caja;

CREATE POLICY "movimientos_caja_insert_ops"
  ON public.movimientos_caja FOR INSERT TO authenticated
  WITH CHECK (
    (
      (SELECT private.current_user_role()) = 'ADMIN'
      AND usuario_id = (SELECT auth.uid())
    )
    OR (
      (SELECT private.current_user_role()) IN ('SUPERVISOR', 'RECEPCIONISTA')
      AND usuario_id = (SELECT auth.uid())
      AND es_extraordinario = false
      AND tipo IN ('INGRESO', 'EGRESO')
      AND EXISTS (
        SELECT 1
        FROM public.cajas_sesion cs
        WHERE cs.id = movimientos_caja.caja_sesion_id
          AND cs.estado = 'ABIERTA'
          AND cs.usuario_id = (SELECT auth.uid())
      )
    )
  );

DROP POLICY IF EXISTS "movimientos_caja_update_admin" ON public.movimientos_caja;
DROP POLICY IF EXISTS "movimientos_caja_update_ops" ON public.movimientos_caja;

CREATE POLICY "movimientos_caja_update_ops"
  ON public.movimientos_caja FOR UPDATE TO authenticated
  USING (
    (SELECT private.current_user_role()) = 'ADMIN'
    OR (
      (SELECT private.current_user_role()) IN ('SUPERVISOR', 'RECEPCIONISTA')
      AND usuario_id = (SELECT auth.uid())
      AND es_extraordinario = false
      AND tipo IN ('INGRESO', 'EGRESO')
      AND EXISTS (
        SELECT 1
        FROM public.cajas_sesion cs
        WHERE cs.id = movimientos_caja.caja_sesion_id
          AND cs.estado = 'ABIERTA'
          AND cs.usuario_id = (SELECT auth.uid())
      )
    )
  )
  WITH CHECK (
    (SELECT private.current_user_role()) = 'ADMIN'
    OR (
      (SELECT private.current_user_role()) IN ('SUPERVISOR', 'RECEPCIONISTA')
      AND usuario_id = (SELECT auth.uid())
      AND es_extraordinario = false
      AND tipo IN ('INGRESO', 'EGRESO')
      AND EXISTS (
        SELECT 1
        FROM public.cajas_sesion cs
        WHERE cs.id = movimientos_caja.caja_sesion_id
          AND cs.estado = 'ABIERTA'
          AND cs.usuario_id = (SELECT auth.uid())
      )
    )
  );

-- Keep DELETE strictly ADMIN-only
DROP POLICY IF EXISTS "movimientos_caja_delete_admin" ON public.movimientos_caja;

CREATE POLICY "movimientos_caja_delete_admin"
  ON public.movimientos_caja FOR DELETE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN');

-- ------------------------------------------------------------------------------
-- 2. public.perfiles: read-only SELECT for active staff (incl. RECEPCIONISTA),
--    mutations strictly ADMIN-only
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "perfiles_select_active_staff" ON public.perfiles;

CREATE POLICY "perfiles_select_active_staff"
  ON public.perfiles FOR SELECT TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR (SELECT private.current_user_role()) IN ('ADMIN', 'SUPERVISOR', 'RECEPCIONISTA', 'MUCAMA')
  );

DROP POLICY IF EXISTS "perfiles_insert_admin" ON public.perfiles;

CREATE POLICY "perfiles_insert_admin"
  ON public.perfiles FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.current_user_role()) = 'ADMIN');

DROP POLICY IF EXISTS "perfiles_update_admin" ON public.perfiles;

CREATE POLICY "perfiles_update_admin"
  ON public.perfiles FOR UPDATE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN')
  WITH CHECK ((SELECT private.current_user_role()) = 'ADMIN');

DROP POLICY IF EXISTS "perfiles_delete_admin" ON public.perfiles;

CREATE POLICY "perfiles_delete_admin"
  ON public.perfiles FOR DELETE TO authenticated
  USING ((SELECT private.current_user_role()) = 'ADMIN');
