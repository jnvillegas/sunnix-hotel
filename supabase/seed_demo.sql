-- ==============================================================================
-- SEED DATA PARA DEMO REALISTA - SUNNIX HOTEL & SUITES PMS
-- ==============================================================================

-- 1. USUARIO Y PERFIL DE ADMINISTRACIÓN
-- Usuario creado en Supabase Auth: admin@sunnix.com
INSERT INTO perfiles (id, nombre_completo, rol, activo)
VALUES (
  '2ec300eb-4811-4e7d-832f-186eaed9f56a',
  'Javier Nicolas (Tech Lead / Admin)',
  'ADMIN',
  true
)
ON CONFLICT (id) DO UPDATE SET
  nombre_completo = EXCLUDED.nombre_completo,
  rol = EXCLUDED.rol;

-- 2. CATEGORÍAS BASE Y 26 HABITACIONES REALES (HM-3: 1-29 excluyendo 13, 17, 25)
INSERT INTO public.categorias_habitacion (id, nombre, tarifa_base_bloque, duracion_bloque_minutos)
VALUES
  ('c0000000-0000-0000-0000-000000000001', 'Estándar', 13500, 90),
  ('c0000000-0000-0000-0000-000000000002', 'Temática', 14500, 90),
  ('c0000000-0000-0000-0000-000000000003', 'Superior', 16500, 90),
  ('c0000000-0000-0000-0000-000000000004', 'Zen', 19000, 90),
  ('c0000000-0000-0000-0000-000000000005', 'Premium', 20500, 90),
  ('c0000000-0000-0000-0000-000000000006', 'Swinger', 33000, 90)
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO public.habitaciones (numero, categoria_id, estado)
SELECT v.numero, c.id, v.estado::estado_habitacion
FROM (
  VALUES
    ('1', 'Superior', 'LIBRE'),
    ('2', 'Superior', 'LIBRE'),
    ('3', 'Premium', 'LIBRE'),
    ('4', 'Estándar', 'LIBRE'),
    ('5', 'Estándar', 'LIBRE'),
    ('6', 'Estándar', 'LIBRE'),
    ('7', 'Estándar', 'LIBRE'),
    ('8', 'Estándar', 'LIBRE'),
    ('9', 'Premium', 'LIBRE'),
    ('10', 'Estándar', 'LIBRE'),
    ('11', 'Premium', 'LIBRE'),
    ('12', 'Estándar', 'OCUPADA'),
    ('14', 'Swinger', 'POR_VENCER'),
    ('15', 'Estándar', 'LIBRE'),
    ('16', 'Estándar', 'LIMPIEZA'),
    ('18', 'Superior', 'EN_COBRO'),
    ('19', 'Zen', 'LIBRE'),
    ('20', 'Premium', 'LIBRE'),
    ('21', 'Temática', 'OCUPADA'),
    ('22', 'Temática', 'MANTENIMIENTO'),
    ('23', 'Temática', 'LIBRE'),
    ('24', 'Premium', 'LIBRE'),
    ('26', 'Zen', 'OCUPADA'),
    ('27', 'Temática', 'LIMPIEZA'),
    ('28', 'Temática', 'LIBRE'),
    ('29', 'Zen', 'LIBRE')
) AS v(numero, categoria, estado)
JOIN public.categorias_habitacion c ON c.nombre = v.categoria
ON CONFLICT (numero) DO NOTHING;

-- 3. SESIÓN DE CAJA OPERATIVA ACTIVA (TURNO ABIERTO)
INSERT INTO public.cajas_sesion (id, usuario_id, monto_inicial, estado, fecha_apertura, observaciones, turno)
VALUES (
  'ca1a0000-0000-0000-0000-000000000001',
  '2ec300eb-4811-4e7d-832f-186eaed9f56a',
  50000.00,
  'ABIERTA',
  NOW() - INTERVAL '4 hours',
  'Turno tarde operativo - Fondo de cambio verificado en cajón',
  'TARDE'
)
ON CONFLICT (id) DO NOTHING;

-- 4. CATÁLOGO OFICIAL DE 14 PRODUCTOS DE KIOSCO
INSERT INTO public.productos (nombre, categoria, precio, precio_costo, stock, activo)
SELECT v.nombre, v.categoria::categoria_producto, v.precio, v.precio_costo, v.stock, true
FROM (
  VALUES
    ('Gaseosa Lata', 'BEBIDA', 2000.00, 0.00, 40),
    ('Gaseosa Botella', 'BEBIDA', 3000.00, 0.00, 30),
    ('Agua Mineral', 'BEBIDA', 1000.00, 0.00, 50),
    ('Agua Saborizada', 'BEBIDA', 1500.00, 0.00, 36),
    ('Rockstar', 'BEBIDA', 2000.00, 0.00, 24),
    ('Monster', 'BEBIDA', 3500.00, 0.00, 24),
    ('Soda', 'BEBIDA', 1000.00, 0.00, 30),
    ('Speed', 'BEBIDA', 3500.00, 0.00, 24),
    ('Mentoplus', 'KIOSCO', 1500.00, 0.00, 40),
    ('Beldent', 'KIOSCO', 1500.00, 0.00, 40),
    ('Encendedor', 'KIOSCO', 1000.00, 0.00, 25),
    ('Sándwich', 'COCINA', 3500.00, 0.00, 20),
    ('Promo Sándwich + Gaseosa', 'COCINA', 5000.00, 0.00, 20),
    ('Preservativos', 'SEX_SHOP', 3000.00, 0.00, 35)
) AS v(nombre, categoria, precio, precio_costo, stock)
WHERE NOT EXISTS (
  SELECT 1 FROM public.productos p WHERE lower(p.nombre) = lower(v.nombre)
);

-- 5. MATRIZ DE TARIFAS VIGENTES (6 CATEGORÍAS HM-1 / HM-3)
INSERT INTO public.tarifas_config (categoria_id, dia_semana, hora_desde, hora_hasta, precio_turno_base, precio_hora_extra, precio_pernocte, minutos_tolerancia)
SELECT c.id, 1, '00:00:00'::time, '23:59:59'::time, v.precio_turno_base, v.precio_hora_extra, v.precio_pernocte, 15
FROM (
  VALUES
    ('Estándar', 13500.00, 5000.00, 42075.00),
    ('Temática', 14500.00, 5500.00, 44625.00),
    ('Superior', 16500.00, 6000.00, 51000.00),
    ('Zen', 19000.00, 6500.00, 56100.00),
    ('Premium', 20500.00, 7500.00, 62475.00),
    ('Swinger', 33000.00, 9000.00, 42000.00)
) AS v(categoria, precio_turno_base, precio_hora_extra, precio_pernocte)
JOIN public.categorias_habitacion c ON c.nombre = v.categoria
WHERE NOT EXISTS (
  SELECT 1 FROM public.tarifas_config t WHERE t.categoria_id = c.id AND t.dia_semana = 1
);

-- 6. ESTADÍAS ACTIVAS CON ESTADOS REALISTAS DE RACK
-- Habitación 12 (Estándar - OCUPADA, tramo 90 min)
INSERT INTO public.estadias (id, habitacion_id, caja_sesion_id, usuario_id, fecha_ingreso, fecha_vencimiento_estimada, tipo_turno, patente_vehiculo, monto_tiempo, monto_consumos, monto_total, estado, duracion_minutos, esquema_tarifa)
SELECT
  'e0000000-0000-0000-0000-000000000001',
  id,
  'ca1a0000-0000-0000-0000-000000000001',
  '2ec300eb-4811-4e7d-832f-186eaed9f56a',
  NOW() - INTERVAL '45 minutes',
  NOW() + INTERVAL '45 minutes',
  'TURNO_BASE',
  'AF-892-PL',
  13500.00,
  3000.00,
  16500.00,
  'ACTIVA',
  90,
  'L_J'
FROM public.habitaciones WHERE numero = '12'
ON CONFLICT (id) DO NOTHING;

-- Habitación 14 (Swinger - POR_VENCER, restan 12 minutos, 2 personas)
INSERT INTO public.estadias (id, habitacion_id, caja_sesion_id, usuario_id, fecha_ingreso, fecha_vencimiento_estimada, tipo_turno, patente_vehiculo, monto_tiempo, monto_consumos, monto_total, estado, duracion_minutos, esquema_tarifa)
SELECT
  'e0000000-0000-0000-0000-000000000002',
  id,
  'ca1a0000-0000-0000-0000-000000000001',
  '2ec300eb-4811-4e7d-832f-186eaed9f56a',
  NOW() - INTERVAL '78 minutes',
  NOW() + INTERVAL '12 minutes',
  'TURNO_BASE',
  'AB-123-CD',
  33000.00,
  5000.00,
  38000.00,
  'ACTIVA',
  90,
  'SWINGER_2P'
FROM public.habitaciones WHERE numero = '14'
ON CONFLICT (id) DO NOTHING;

-- Habitación 18 (Superior - EN_COBRO, vencida hace 2 minutos)
INSERT INTO public.estadias (id, habitacion_id, caja_sesion_id, usuario_id, fecha_ingreso, fecha_vencimiento_estimada, tipo_turno, patente_vehiculo, monto_tiempo, monto_consumos, monto_total, estado, duracion_minutos, esquema_tarifa)
SELECT
  'e0000000-0000-0000-0000-000000000003',
  id,
  'ca1a0000-0000-0000-0000-000000000001',
  '2ec300eb-4811-4e7d-832f-186eaed9f56a',
  NOW() - INTERVAL '182 minutes',
  NOW() - INTERVAL '2 minutes',
  'TURNO_BASE',
  'AD-456-EF',
  26000.00,
  3500.00,
  29500.00,
  'ACTIVA',
  180,
  'L_J'
FROM public.habitaciones WHERE numero = '18'
ON CONFLICT (id) DO NOTHING;

-- Habitación 21 (Temática - OCUPADA, tramo 180 min)
INSERT INTO public.estadias (id, habitacion_id, caja_sesion_id, usuario_id, fecha_ingreso, fecha_vencimiento_estimada, tipo_turno, patente_vehiculo, monto_tiempo, monto_consumos, monto_total, estado, duracion_minutos, esquema_tarifa)
SELECT
  'e0000000-0000-0000-0000-000000000004',
  id,
  'ca1a0000-0000-0000-0000-000000000001',
  '2ec300eb-4811-4e7d-832f-186eaed9f56a',
  NOW() - INTERVAL '60 minutes',
  NOW() + INTERVAL '120 minutes',
  'TURNO_BASE',
  'AG-901-ZW',
  23000.00,
  0.00,
  23000.00,
  'ACTIVA',
  180,
  'L_J'
FROM public.habitaciones WHERE numero = '21'
ON CONFLICT (id) DO NOTHING;

-- Habitación 26 (Zen - OCUPADA, tramo 90 min)
INSERT INTO public.estadias (id, habitacion_id, caja_sesion_id, usuario_id, fecha_ingreso, fecha_vencimiento_estimada, tipo_turno, patente_vehiculo, monto_tiempo, monto_consumos, monto_total, estado, duracion_minutos, esquema_tarifa)
SELECT
  'e0000000-0000-0000-0000-000000000005',
  id,
  'ca1a0000-0000-0000-0000-000000000001',
  '2ec300eb-4811-4e7d-832f-186eaed9f56a',
  NOW() - INTERVAL '35 minutes',
  NOW() + INTERVAL '55 minutes',
  'TURNO_BASE',
  NULL,
  19000.00,
  3500.00,
  22500.00,
  'ACTIVA',
  90,
  'L_J'
FROM public.habitaciones WHERE numero = '26'
ON CONFLICT (id) DO NOTHING;

-- 7. CONSUMOS ASOCIADOS A ESTADÍAS ACTIVAS (IDEMPOTENTES)
INSERT INTO public.consumos_estadia (estadia_id, producto_id, cantidad, precio_unitario, precio_costo_unitario, subtotal)
SELECT v.estadia_id::uuid, p.id, v.cantidad, p.precio, p.precio_costo, p.precio * v.cantidad
FROM (
  VALUES
    ('e0000000-0000-0000-0000-000000000001', 'Gaseosa Botella', 1),
    ('e0000000-0000-0000-0000-000000000002', 'Promo Sándwich + Gaseosa', 1),
    ('e0000000-0000-0000-0000-000000000003', 'Monster', 1),
    ('e0000000-0000-0000-0000-000000000005', 'Speed', 1)
) AS v(estadia_id, producto_nombre, cantidad)
JOIN public.productos p ON p.nombre = v.producto_nombre
WHERE EXISTS (
  SELECT 1 FROM public.estadias e WHERE e.id = v.estadia_id::uuid
)
AND NOT EXISTS (
  SELECT 1 FROM public.consumos_estadia ce
  WHERE ce.estadia_id = v.estadia_id::uuid AND ce.producto_id = p.id
);
