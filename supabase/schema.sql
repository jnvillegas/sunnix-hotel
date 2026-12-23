-- ==============================================================================
-- SCHEMA INICIAL - SUNNIX HOTEL & SUITES PMS
-- ==============================================================================

-- 1. EXTENSIONES
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. ENUMS
DO $$ BEGIN
  CREATE TYPE rol_usuario AS ENUM ('ADMIN', 'RECEPCIONISTA', 'MUCAMA', 'SUPERVISOR');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE estado_habitacion AS ENUM (
    'LIBRE', 'OCUPADA', 'POR_VENCER', 'EN_COBRO', 'LIMPIEZA', 'MANTENIMIENTO', 'BLOQUEADA'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE estado_estadia AS ENUM ('ACTIVA', 'FINALIZADA', 'CANCELADA');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE metodo_pago AS ENUM (
    'EFECTIVO', 'MERCADO_PAGO_QR', 'TARJETA_DEBITO', 'TARJETA_CREDITO', 'TRANSFERENCIA'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE categoria_producto AS ENUM (
    'BEBIDA', 'KIOSCO', 'SEX_SHOP', 'AMENITY', 'COCINA'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE estado_caja AS ENUM ('ABIERTA', 'CERRADA');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE tipo_turno AS ENUM ('TURNO_BASE', 'PERNOCTE', 'FRACCION');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- 3. TABLAS PRINCIPALES

-- Perfiles de usuario (vinculados a auth.users de Supabase)
CREATE TABLE IF NOT EXISTS perfiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre_completo TEXT NOT NULL,
  rol rol_usuario NOT NULL DEFAULT 'RECEPCIONISTA',
  activo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Categorías de Habitación
CREATE TABLE IF NOT EXISTS categorias_habitacion (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre TEXT NOT NULL UNIQUE,
  tarifa_base_bloque NUMERIC(10,2) NOT NULL,
  duracion_bloque_minutos INTEGER NOT NULL DEFAULT 120,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Habitaciones
CREATE TABLE IF NOT EXISTS habitaciones (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  numero TEXT NOT NULL UNIQUE,
  categoria_id UUID NOT NULL REFERENCES categorias_habitacion(id),
  estado estado_habitacion NOT NULL DEFAULT 'LIBRE',
  rele_recorrido_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tarifas Dinámicas
CREATE TABLE IF NOT EXISTS tarifas_config (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  categoria_id UUID NOT NULL REFERENCES categorias_habitacion(id),
  dia_semana INTEGER NOT NULL, -- 0 domingo a 6 sábado
  hora_desde TIME NOT NULL,
  hora_hasta TIME NOT NULL,
  precio_turno_base NUMERIC(10,2) NOT NULL,
  precio_hora_extra NUMERIC(10,2) NOT NULL,
  precio_pernocte NUMERIC(10,2) NOT NULL,
  minutos_tolerancia INTEGER NOT NULL DEFAULT 15,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Cajas y Turnos
CREATE TABLE IF NOT EXISTS cajas_sesion (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  usuario_id UUID NOT NULL REFERENCES perfiles(id),
  fecha_apertura TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  fecha_cierre TIMESTAMPTZ,
  monto_inicial NUMERIC(10,2) NOT NULL,
  monto_declarado_efectivo NUMERIC(10,2),
  total_sistema_efectivo NUMERIC(10,2),
  diferencia_efectivo NUMERIC(10,2),
  estado estado_caja NOT NULL DEFAULT 'ABIERTA',
  observaciones TEXT,
  pase_posta JSONB NOT NULL DEFAULT '[]'::jsonb,
  turno TEXT CONSTRAINT cajas_sesion_turno_check CHECK (turno IS NULL OR turno IN ('MANANA', 'TARDE', 'NOCHE'))
);

-- Estadías (Ocupación)
CREATE TABLE IF NOT EXISTS estadias (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  habitacion_id UUID NOT NULL REFERENCES habitaciones(id),
  caja_sesion_id UUID REFERENCES cajas_sesion(id),
  usuario_id UUID NOT NULL REFERENCES perfiles(id),
  fecha_ingreso TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  fecha_salida TIMESTAMPTZ,
  fecha_vencimiento_estimada TIMESTAMPTZ NOT NULL,
  tipo_turno tipo_turno NOT NULL DEFAULT 'TURNO_BASE',
  patente_vehiculo TEXT,
  monto_tiempo NUMERIC(10,2) NOT NULL DEFAULT 0,
  monto_consumos NUMERIC(10,2) NOT NULL DEFAULT 0,
  monto_total NUMERIC(10,2) NOT NULL DEFAULT 0,
  estado estado_estadia NOT NULL DEFAULT 'ACTIVA',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  duracion_minutos INTEGER,
  esquema_tarifa TEXT,
  comprobante_emitido BOOLEAN NOT NULL DEFAULT false,
  checkout_caja_sesion_id UUID REFERENCES cajas_sesion(id),
  observaciones TEXT
);

-- Productos Bar / Room Service
CREATE TABLE IF NOT EXISTS productos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre TEXT NOT NULL,
  categoria categoria_producto NOT NULL,
  precio NUMERIC(10,2) NOT NULL CONSTRAINT productos_precio_non_negative CHECK (precio >= 0),
  precio_costo NUMERIC(10,2) NOT NULL DEFAULT 0 CONSTRAINT productos_precio_costo_non_negative CHECK (precio_costo >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CONSTRAINT productos_stock_non_negative CHECK (stock >= 0),
  activo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Consumos por Estadía
CREATE TABLE IF NOT EXISTS consumos_estadia (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  estadia_id UUID NOT NULL REFERENCES estadias(id) ON DELETE CASCADE,
  producto_id UUID NOT NULL REFERENCES productos(id),
  cantidad INTEGER NOT NULL DEFAULT 1 CONSTRAINT consumos_estadia_cantidad_positive CHECK (cantidad > 0),
  precio_unitario NUMERIC(10,2) NOT NULL,
  precio_costo_unitario NUMERIC(10,2) NOT NULL DEFAULT 0 CONSTRAINT consumos_estadia_precio_costo_unitario_non_negative CHECK (precio_costo_unitario >= 0),
  subtotal NUMERIC(10,2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Pagos de Estadía
CREATE TABLE IF NOT EXISTS pagos_estadia (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  estadia_id UUID NOT NULL REFERENCES estadias(id) ON DELETE CASCADE,
  caja_sesion_id UUID REFERENCES cajas_sesion(id),
  metodo metodo_pago NOT NULL,
  monto NUMERIC(10,2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Logs de Auditoría Inmutables
CREATE TABLE IF NOT EXISTS logs_auditoria (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  usuario_id UUID REFERENCES perfiles(id),
  accion TEXT NOT NULL,
  tabla_afectada TEXT NOT NULL,
  registro_id UUID,
  detalles JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Configuración Operativa del Hotel
CREATE TABLE IF NOT EXISTS configuracion_hotel (
  clave TEXT PRIMARY KEY,
  valor JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices Operativos
CREATE INDEX IF NOT EXISTS idx_estadias_checkout_caja_sesion_id
  ON estadias (checkout_caja_sesion_id);

CREATE INDEX IF NOT EXISTS idx_estadias_caja_sesion_id
  ON estadias (caja_sesion_id);

CREATE INDEX IF NOT EXISTS idx_pagos_estadia_caja_sesion_id
  ON pagos_estadia (caja_sesion_id);

CREATE INDEX IF NOT EXISTS idx_consumos_estadia_producto_id
  ON consumos_estadia (producto_id);

-- 4. REALTIME REPLICATION (Habilitar para Rack)
ALTER PUBLICATION supabase_realtime ADD TABLE habitaciones;
ALTER PUBLICATION supabase_realtime ADD TABLE estadias;

-- 5. SEMBRADO DE DATOS BASE (Categorías, 26 Habitaciones Reales HM-3 y Kiosco)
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
    ('12', 'Estándar', 'LIBRE'),
    ('14', 'Swinger', 'LIBRE'),
    ('15', 'Estándar', 'LIBRE'),
    ('16', 'Estándar', 'LIBRE'),
    ('18', 'Superior', 'LIBRE'),
    ('19', 'Zen', 'LIBRE'),
    ('20', 'Premium', 'LIBRE'),
    ('21', 'Temática', 'LIBRE'),
    ('22', 'Temática', 'LIBRE'),
    ('23', 'Temática', 'LIBRE'),
    ('24', 'Premium', 'LIBRE'),
    ('26', 'Zen', 'LIBRE'),
    ('27', 'Temática', 'LIBRE'),
    ('28', 'Temática', 'LIBRE'),
    ('29', 'Zen', 'LIBRE')
) AS v(numero, categoria, estado)
JOIN public.categorias_habitacion c ON c.nombre = v.categoria
ON CONFLICT (numero) DO NOTHING;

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

-- 6. POLÍTICAS ROW LEVEL SECURITY (RLS)
ALTER TABLE categorias_habitacion ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir lectura categorias" ON categorias_habitacion;
CREATE POLICY "Permitir lectura categorias" ON categorias_habitacion FOR SELECT USING (true);

ALTER TABLE habitaciones ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir lectura habitaciones" ON habitaciones;
CREATE POLICY "Permitir lectura habitaciones" ON habitaciones FOR SELECT USING (true);
DROP POLICY IF EXISTS "Permitir actualizacion habitaciones" ON habitaciones;
CREATE POLICY "Permitir actualizacion habitaciones" ON habitaciones FOR ALL USING (true);

ALTER TABLE tarifas_config ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir lectura tarifas" ON tarifas_config;
CREATE POLICY "Permitir lectura tarifas" ON tarifas_config FOR SELECT USING (true);

ALTER TABLE estadias ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir operacion estadias" ON estadias;
CREATE POLICY "Permitir operacion estadias" ON estadias FOR ALL USING (true);

ALTER TABLE cajas_sesion ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir operacion cajas" ON cajas_sesion;
CREATE POLICY "Permitir operacion cajas" ON cajas_sesion FOR ALL USING (true);

ALTER TABLE productos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir operacion productos" ON productos;
CREATE POLICY "Permitir operacion productos" ON productos FOR ALL USING (true);

ALTER TABLE consumos_estadia ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir operacion consumos" ON consumos_estadia;
CREATE POLICY "Permitir operacion consumos" ON consumos_estadia FOR ALL USING (true);

ALTER TABLE pagos_estadia ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir operacion pagos" ON pagos_estadia;
CREATE POLICY "Permitir operacion pagos" ON pagos_estadia FOR ALL USING (true);

ALTER TABLE perfiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir operacion perfiles" ON perfiles;
CREATE POLICY "Permitir operacion perfiles" ON perfiles FOR ALL USING (true);

ALTER TABLE logs_auditoria ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir operacion logs" ON logs_auditoria;
CREATE POLICY "Permitir operacion logs" ON logs_auditoria FOR ALL USING (true);

ALTER TABLE configuracion_hotel ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir lectura configuracion_hotel" ON configuracion_hotel;
CREATE POLICY "Permitir lectura configuracion_hotel"
  ON configuracion_hotel
  FOR SELECT
  TO authenticated, anon
  USING (true);
DROP POLICY IF EXISTS "Permitir insercion configuracion_hotel" ON configuracion_hotel;
CREATE POLICY "Permitir insercion configuracion_hotel"
  ON configuracion_hotel
  FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);
DROP POLICY IF EXISTS "Permitir actualizacion configuracion_hotel" ON configuracion_hotel;
CREATE POLICY "Permitir actualizacion configuracion_hotel"
  ON configuracion_hotel
  FOR UPDATE
  TO authenticated, anon
  USING (true)
  WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON TABLE configuracion_hotel TO authenticated, anon;
