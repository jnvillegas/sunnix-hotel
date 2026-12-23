-- ==============================================================================
-- MIGRATION: HM-3 - Real Hotel Room Catalog (26 Rooms, 6 Categories)
-- ==============================================================================
-- Rooms 1-29 excluding non-existent rooms 13, 17, and 25:
--   Estándar (9): 4, 5, 6, 7, 8, 10, 12, 15, 16
--   Temática (5): 21, 22, 23, 27, 28
--   Superior (3): 1, 2, 18
--   Zen (3):      19, 26, 29
--   Premium (5):  3, 9, 11, 20, 24
--   Swinger (1):  14
-- ==============================================================================

-- 1. Migrate legacy demo category names in place (if still present) and ensure all 6 real categories exist
--    Without forcing hardcoded UUIDs on INSERT, avoiding pkey collisions on existing databases.
DO $$
DECLARE
  rec RECORD;
BEGIN
  FOR rec IN
    SELECT * FROM (
      VALUES
        ('c0000000-0000-0000-0000-000000000001'::uuid, 'Standard',           'Estándar', 11000::numeric, 90),
        ('c0000000-0000-0000-0000-000000000002'::uuid, 'Suite Especial',     'Temática', 12000::numeric, 90),
        ('c0000000-0000-0000-0000-000000000003'::uuid, 'Suite Jacuzzi VIP',  'Superior', 13500::numeric, 90),
        ('c0000000-0000-0000-0000-000000000004'::uuid, 'Presidencial Suite', 'Zen',      16000::numeric, 90)
    ) AS m(legacy_id, legacy_name, target_name, base_price, block_min)
  LOOP
    IF EXISTS (
      SELECT 1 FROM public.categorias_habitacion
      WHERE id = rec.legacy_id AND nombre = rec.legacy_name
    ) AND NOT EXISTS (
      SELECT 1 FROM public.categorias_habitacion
      WHERE nombre = rec.target_name
    ) THEN
      UPDATE public.categorias_habitacion
      SET nombre = rec.target_name,
          tarifa_base_bloque = rec.base_price,
          duracion_bloque_minutos = rec.block_min
      WHERE id = rec.legacy_id;
    END IF;
  END LOOP;
END $$;

INSERT INTO public.categorias_habitacion (nombre, tarifa_base_bloque, duracion_bloque_minutos)
VALUES
  ('Estándar', 11000, 90),
  ('Temática', 12000, 90),
  ('Superior', 13500, 90),
  ('Zen',      16000, 90),
  ('Premium',  17500, 90),
  ('Swinger',  33000, 90)
ON CONFLICT (nombre) DO NOTHING;

-- 2. Upsert all 26 real rooms with their exact HM-3 category, preserving current estado and FKs
INSERT INTO public.habitaciones (numero, categoria_id, estado)
SELECT v.numero, c.id, 'LIBRE'::estado_habitacion
FROM (
  VALUES
    ('1', 'Superior'),
    ('2', 'Superior'),
    ('3', 'Premium'),
    ('4', 'Estándar'),
    ('5', 'Estándar'),
    ('6', 'Estándar'),
    ('7', 'Estándar'),
    ('8', 'Estándar'),
    ('9', 'Premium'),
    ('10', 'Estándar'),
    ('11', 'Premium'),
    ('12', 'Estándar'),
    ('14', 'Swinger'),
    ('15', 'Estándar'),
    ('16', 'Estándar'),
    ('18', 'Superior'),
    ('19', 'Zen'),
    ('20', 'Premium'),
    ('21', 'Temática'),
    ('22', 'Temática'),
    ('23', 'Temática'),
    ('24', 'Premium'),
    ('26', 'Zen'),
    ('27', 'Temática'),
    ('28', 'Temática'),
    ('29', 'Zen')
) AS v(numero, categoria)
JOIN public.categorias_habitacion c ON c.nombre = v.categoria
ON CONFLICT (numero) DO UPDATE SET
  categoria_id = EXCLUDED.categoria_id,
  updated_at = NOW();

-- 3. Safely remove non-existent rooms (13, 17, 25) and legacy demo rooms (101-204) if unreferenced by estadias
DELETE FROM public.habitaciones h
WHERE h.numero NOT IN (
    '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
    '11', '12', '14', '15', '16', '18', '19', '20',
    '21', '22', '23', '24', '26', '27', '28', '29'
  )
  AND NOT EXISTS (
    SELECT 1
    FROM public.estadias e
    WHERE e.habitacion_id = h.id
  );

-- 4. Add Swinger tariff configuration row idempotently
INSERT INTO public.tarifas_config (
  categoria_id,
  dia_semana,
  hora_desde,
  hora_hasta,
  precio_turno_base,
  precio_hora_extra,
  precio_pernocte,
  minutos_tolerancia
)
SELECT
  c.id,
  1,
  '00:00:00'::time,
  '23:59:59'::time,
  33000.00,
  9000.00,
  42000.00,
  15
FROM public.categorias_habitacion c
WHERE c.nombre = 'Swinger'
  AND NOT EXISTS (
    SELECT 1
    FROM public.tarifas_config t
    WHERE t.categoria_id = c.id
      AND t.dia_semana = 1
  );
