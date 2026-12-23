-- ==============================================================================
-- MIGRATION: HM-2 - Kiosko (Costos, Margen/Ganancia y Catálogo de 14 Productos)
-- ==============================================================================
-- Idempotent migration safe to re-run in Supabase SQL Editor.
-- ==============================================================================

-- 1. Agregar columnas de costo en productos y snapshot histórico en consumos_estadia
ALTER TABLE public.productos
  ADD COLUMN IF NOT EXISTS precio_costo NUMERIC(10,2) NOT NULL DEFAULT 0;

ALTER TABLE public.consumos_estadia
  ADD COLUMN IF NOT EXISTS precio_costo_unitario NUMERIC(10,2) NOT NULL DEFAULT 0;

-- 2. Restricciones de integridad (CHECK) idempotentes
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'productos_precio_non_negative'
      AND conrelid = 'public.productos'::regclass
  ) THEN
    ALTER TABLE public.productos
      ADD CONSTRAINT productos_precio_non_negative CHECK (precio >= 0) NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'productos_precio_costo_non_negative'
      AND conrelid = 'public.productos'::regclass
  ) THEN
    ALTER TABLE public.productos
      ADD CONSTRAINT productos_precio_costo_non_negative CHECK (precio_costo >= 0) NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'productos_stock_non_negative'
      AND conrelid = 'public.productos'::regclass
  ) THEN
    ALTER TABLE public.productos
      ADD CONSTRAINT productos_stock_non_negative CHECK (stock >= 0) NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'consumos_estadia_precio_costo_unitario_non_negative'
      AND conrelid = 'public.consumos_estadia'::regclass
  ) THEN
    ALTER TABLE public.consumos_estadia
      ADD CONSTRAINT consumos_estadia_precio_costo_unitario_non_negative CHECK (precio_costo_unitario >= 0) NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'consumos_estadia_cantidad_positive'
      AND conrelid = 'public.consumos_estadia'::regclass
  ) THEN
    ALTER TABLE public.consumos_estadia
      ADD CONSTRAINT consumos_estadia_cantidad_positive CHECK (cantidad > 0) NOT VALID;
  END IF;
END $$;

-- 3. Índice para agregaciones de ventas y ganancia por producto
CREATE INDEX IF NOT EXISTS idx_consumos_estadia_producto_id
  ON public.consumos_estadia (producto_id);

-- 4. Sembrado idempotente de los 14 productos base de Kiosko (HM-2)
--    No sobrescribe precios, costos ni stock de productos ya existentes.
INSERT INTO public.productos (nombre, categoria, precio, precio_costo, stock, activo)
SELECT v.nombre, v.categoria::categoria_producto, v.precio, v.precio_costo, v.stock, true
FROM (
  VALUES
    ('Gaseosa Lata',             'BEBIDA',   2000.00, 0.00, 40),
    ('Gaseosa Botella',          'BEBIDA',   3000.00, 0.00, 30),
    ('Agua Mineral',             'BEBIDA',   1000.00, 0.00, 50),
    ('Agua Saborizada',          'BEBIDA',   1500.00, 0.00, 36),
    ('Rockstar',                 'BEBIDA',   2000.00, 0.00, 24),
    ('Monster',                  'BEBIDA',   3500.00, 0.00, 24),
    ('Soda',                     'BEBIDA',   1000.00, 0.00, 30),
    ('Speed',                    'BEBIDA',   3500.00, 0.00, 24),
    ('Mentoplus',                'KIOSCO',   1500.00, 0.00, 40),
    ('Beldent',                  'KIOSCO',   1500.00, 0.00, 40),
    ('Encendedor',               'KIOSCO',   1000.00, 0.00, 25),
    ('Sándwich',                 'COCINA',   3500.00, 0.00, 20),
    ('Promo Sándwich + Gaseosa', 'COCINA',   5000.00, 0.00, 20),
    ('Preservativos',            'SEX_SHOP', 3000.00, 0.00, 35)
) AS v(nombre, categoria, precio, precio_costo, stock)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.productos p
  WHERE lower(p.nombre) = lower(v.nombre)
);
