-- ==============================================================================
-- MIGRATION HM-1: Updated Tariff Matrix & Swinger Lunes-a-Lunes Pricing
-- Idempotent migration aligned with HM-1 tariff spreadsheet.
-- ==============================================================================

-- 1. Update base block prices on categorias_habitacion
UPDATE public.categorias_habitacion
SET tarifa_base_bloque = CASE nombre
  WHEN 'Estándar' THEN 13500
  WHEN 'Temática' THEN 14500
  WHEN 'Superior' THEN 16500
  WHEN 'Zen'      THEN 19000
  WHEN 'Premium'  THEN 20500
  WHEN 'Swinger'  THEN 33000
  ELSE tarifa_base_bloque
END
WHERE nombre IN ('Estándar', 'Temática', 'Superior', 'Zen', 'Premium', 'Swinger');

-- 2. Update base & overnight prices on tarifas_config
UPDATE public.tarifas_config t
SET
  precio_turno_base = v.precio_turno_base,
  precio_pernocte   = v.precio_pernocte
FROM (
  VALUES
    ('Estándar', 13500.00, 42075.00),
    ('Temática', 14500.00, 44625.00),
    ('Superior', 16500.00, 51000.00),
    ('Zen',      19000.00, 56100.00),
    ('Premium',  20500.00, 62475.00),
    ('Swinger',  33000.00, 42000.00)
) AS v(categoria, precio_turno_base, precio_pernocte)
JOIN public.categorias_habitacion c ON c.nombre = v.categoria
WHERE t.categoria_id = c.id;

-- 3. Update persisted configuracion_hotel ('operacion_hotel') ONLY if still on pre-HM-1 default (Estándar 90min = 11000),
--    or backfill matrizSwinger if missing without overwriting custom user edits.
DO $$
DECLARE
  v_valor JSONB;
  v_estandar_90 NUMERIC;
  v_new_matriz_tarifas JSONB := '[
    {
      "id": "cat-estandar",
      "categoria": "Estándar",
      "preciosLJ":  {"90": 13500, "180": 21500, "270": 29000, "360": 35000, "450": 39500, "540": 42075},
      "preciosVDF": {"60": 13500, "90": 16500, "120": 21500, "180": 29000, "240": 35000, "300": 39500, "360": 42000}
    },
    {
      "id": "cat-tematica",
      "categoria": "Temática",
      "preciosLJ":  {"90": 14500, "180": 23000, "270": 31000, "360": 39000, "450": 42000, "540": 44625},
      "preciosVDF": {"60": 14500, "90": 18000, "120": 23000, "180": 31000, "240": 39000, "300": 42000, "360": 48000}
    },
    {
      "id": "cat-superior",
      "categoria": "Superior",
      "preciosLJ":  {"90": 16500, "180": 26000, "270": 34000, "360": 47000, "450": 50000, "540": 51000},
      "preciosVDF": {"60": 16500, "90": 21500, "120": 26000, "180": 34000, "240": 47000, "300": 50000, "360": 51000}
    },
    {
      "id": "cat-zen",
      "categoria": "Zen",
      "preciosLJ":  {"90": 19000, "180": 28000, "270": 37000, "360": 50000, "450": 53000, "540": 56100},
      "preciosVDF": {"60": 19000, "90": 25000, "120": 28000, "180": 37000, "240": 50000, "300": 53000, "360": 56000}
    },
    {
      "id": "cat-premium",
      "categoria": "Premium",
      "preciosLJ":  {"90": 20500, "180": 30000, "270": 40000, "360": 55000, "450": 58000, "540": 62475},
      "preciosVDF": {"60": 20500, "90": 27000, "120": 30000, "180": 40000, "240": 55000, "300": 58000, "360": 62500}
    }
  ]'::jsonb;
  v_new_matriz_swinger JSONB := '[
    {
      "id": "swinger-2p",
      "esquema": "SWINGER_2P",
      "personasLabel": "2 Personas",
      "personasMin": 2,
      "personasMax": 2,
      "precios": {"90": 33000, "120": 35000, "180": 42000}
    },
    {
      "id": "swinger-3p",
      "esquema": "SWINGER_3P",
      "personasLabel": "3 Personas",
      "personasMin": 3,
      "personasMax": 3,
      "precios": {"90": 38000, "120": 44000, "180": 53000}
    },
    {
      "id": "swinger-4p",
      "esquema": "SWINGER_4P",
      "personasLabel": "4 Personas",
      "personasMin": 4,
      "personasMax": 4,
      "precios": {"90": 52000, "120": 50000, "180": 60000}
    },
    {
      "id": "swinger-5-6p",
      "esquema": "SWINGER_5_6P",
      "personasLabel": "5 a 6 Personas",
      "personasMin": 5,
      "personasMax": 6,
      "precios": {"90": 58000, "120": 60000, "180": 70000}
    }
  ]'::jsonb;
BEGIN
  SELECT valor INTO v_valor
  FROM public.configuracion_hotel
  WHERE clave = 'operacion_hotel';

  IF v_valor IS NOT NULL THEN
    SELECT (elem->'preciosLJ'->>'90')::numeric INTO v_estandar_90
    FROM jsonb_array_elements(COALESCE(v_valor->'matrizTarifas', '[]'::jsonb)) AS elem
    WHERE elem->>'id' = 'cat-estandar' OR lower(elem->>'categoria') IN ('estándar', 'estandar')
    LIMIT 1;

    IF v_estandar_90 = 11000 THEN
      v_valor := jsonb_set(v_valor, '{matrizTarifas}', v_new_matriz_tarifas, true);
      v_valor := jsonb_set(v_valor, '{matrizSwinger}', v_new_matriz_swinger, true);
      UPDATE public.configuracion_hotel
      SET valor = v_valor, updated_at = NOW()
      WHERE clave = 'operacion_hotel';
    ELSIF NOT (v_valor ? 'matrizSwinger') THEN
      v_valor := jsonb_set(v_valor, '{matrizSwinger}', v_new_matriz_swinger, true);
      UPDATE public.configuracion_hotel
      SET valor = v_valor, updated_at = NOW()
      WHERE clave = 'operacion_hotel';
    END IF;
  END IF;
END $$;
