import type { Database } from './database';

export * from './database';

// Enums del Sistema
export type RolUsuario = Database['public']['Enums']['rol_usuario'];
export type EstadoHabitacion = Database['public']['Enums']['estado_habitacion'];
export type EstadoEstadia = Database['public']['Enums']['estado_estadia'];
export type MetodoPago = Database['public']['Enums']['metodo_pago'];
export type CategoriaProducto = Database['public']['Enums']['categoria_producto'];
export type EstadoCaja = Database['public']['Enums']['estado_caja'];

// Entidades Fuertemente Tipadas (Row)
export type Perfil = Database['public']['Tables']['perfiles']['Row'];
export type CajaSesion = Database['public']['Tables']['cajas_sesion']['Row'];
export type CategoriaHabitacion = Database['public']['Tables']['categorias_habitacion']['Row'];
export type Habitacion = Database['public']['Tables']['habitaciones']['Row'];
export type TarifaConfig = Database['public']['Tables']['tarifas_config']['Row'];
export type Estadia = Database['public']['Tables']['estadias']['Row'];
export type Producto = Database['public']['Tables']['productos']['Row'];
export type ConsumoEstadia = Database['public']['Tables']['consumos_estadia']['Row'];
export type PagoEstadia = Database['public']['Tables']['pagos_estadia']['Row'];
export type LogAuditoria = Database['public']['Tables']['logs_auditoria']['Row'];
export type LogAuditoriaConUsuario = LogAuditoria & {
  usuario_nombre: string | null;
};

// Tipos de Inserción (Insert)
export type InsertPerfil = Database['public']['Tables']['perfiles']['Insert'];
export type InsertCajaSesion = Database['public']['Tables']['cajas_sesion']['Insert'];
export type InsertCategoriaHabitacion = Database['public']['Tables']['categorias_habitacion']['Insert'];
export type InsertHabitacion = Database['public']['Tables']['habitaciones']['Insert'];
export type InsertTarifaConfig = Database['public']['Tables']['tarifas_config']['Insert'];
export type InsertEstadia = Database['public']['Tables']['estadias']['Insert'];
export type InsertProducto = Database['public']['Tables']['productos']['Insert'];
export type InsertConsumoEstadia = Database['public']['Tables']['consumos_estadia']['Insert'];
export type InsertPagoEstadia = Database['public']['Tables']['pagos_estadia']['Insert'];
export type InsertLogAuditoria = Database['public']['Tables']['logs_auditoria']['Insert'];

// Tipos de Actualización (Update)
export type UpdatePerfil = Database['public']['Tables']['perfiles']['Update'];
export type UpdateCajaSesion = Database['public']['Tables']['cajas_sesion']['Update'];
export type UpdateCategoriaHabitacion = Database['public']['Tables']['categorias_habitacion']['Update'];
export type UpdateHabitacion = Database['public']['Tables']['habitaciones']['Update'];
export type UpdateTarifaConfig = Database['public']['Tables']['tarifas_config']['Update'];
export type UpdateEstadia = Database['public']['Tables']['estadias']['Update'];
export type UpdateProducto = Database['public']['Tables']['productos']['Update'];
export type UpdateConsumoEstadia = Database['public']['Tables']['consumos_estadia']['Update'];
export type UpdatePagoEstadia = Database['public']['Tables']['pagos_estadia']['Update'];
export type UpdateLogAuditoria = Database['public']['Tables']['logs_auditoria']['Update'];

// Tipos Compuestos para la UI del Rack
export type HabitacionConCategoria = Habitacion & {
  categoria: CategoriaHabitacion;
  estadia_activa?: Estadia | null;
};

// DTOs de Autenticación y Caja (Fase 2)
export interface AbrirCajaInput {
  monto_inicial: number;
  observaciones?: string;
}

export interface EstadoSesionOperativa {
  usuario: Perfil;
  usuario_email?: string | null;
  caja_activa: CajaSesion | null;
  bloqueado_por_caja: boolean;
}

// DTOs de Rack en Tiempo Real (Fase 3 - SPEC-003)
export interface HabitacionCardData {
  id: string;
  numero: string;
  nombre?: string | null;
  fotos?: string[];
  estado_actual: EstadoHabitacion;
  updated_at?: string | null;
  categoria: {
    id: string;
    nombre: string;
    tarifa_base_bloque?: number | null;
    duracion_bloque_minutos?: number | null;
  };
  estadia_activa: {
    id: string;
    fecha_ingreso: string;
    fecha_vencimiento_estimada: string;
    es_pernocte: boolean;
    patente_vehiculo: string | null;
    monto_tiempo?: number;
    monto_consumos?: number;
    duracion_minutos?: number | null;
    esquema_tarifa?: EsquemaTarifa | null;
    comprobante_emitido?: boolean;
  } | null;
}

export interface RackKPIs {
  total: number;
  libres: number;
  ocupadas: number;
  por_vencer: number;
  limpieza: number;
  mantenimiento: number;
  porcentaje_ocupacion: number;
}

// DTOs de Bar y Room Service (Fase 5 - SPEC-005)
export interface ItemComandaInput {
  productoId: string;
  cantidad: number;
}

export interface CargarComandaInput {
  estadiaId: string;
  habitacionId: string;
  items: ItemComandaInput[];
}

export interface AnularConsumoInput {
  consumoId: string;
  estadiaId: string;
  productoId: string;
  cantidad: number;
  subtotal: number;
  motivo: string;
}

export interface ConsumoDetallado {
  id: string;
  estadia_id: string;
  producto_id: string;
  nombre_producto: string;
  categoria: CategoriaProducto;
  cantidad: number;
  precio_unitario: number;
  precio_costo_unitario?: number;
  subtotal: number;
  created_at: string;
}

export interface ProductoKioskoResumen extends Producto {
  cantidad_vendida: number;
  ganancia_acumulada: number;
  ganancia_unitaria: number;
}

// DTOs de Arqueo Ciego y Auditoría (Fase 6 - SPEC-006)
export interface ConteoDenominacion {
  denominacion: number; // Ej: 20000, 10000, 2000, 1000, 500, 200, 100
  cantidad: number;
}

export interface CierreCajaInput {
  cajaSesionId: string;
  billetes: ConteoDenominacion[];
  totalVouchersTarjetas: number;
  totalVouchersQR?: number;
  saldoProximoTurno?: number;
  observaciones?: string;
}

export interface VerificacionArqueoCaja {
  coincide: boolean;
  modoCiego: boolean;
  limiteAlcanzado?: boolean;
  intentosRestantes?: number;
  montoInicial?: number;
  cobrosEfectivo?: number;
  ingresosEfectivo?: number;
  egresosEfectivo?: number;
  totalSistemaEfectivo?: number;
  diferenciaEfectivo?: number;
  error?: string;
}

export interface ComprobanteMovimientoItem {
  horaStr: string;
  tipo: 'INGRESO' | 'EGRESO';
  concepto: string;
  habitacionNumero?: string;
  medioPago: string;
  importe: number | null;
  importeOculto?: boolean;
}

export interface ComprobanteCierreCaja {
  hotelNombre: string;
  cajaSesionId: string;
  cajeroNombre: string;
  turnoNombre: string;
  fechaApertura: string;
  fechaCierre: string;
  billetes: ConteoDenominacion[];
  montoDeclaradoEfectivo: number;
  saldoProximoTurno: number;
  efectivoRetiroSobre: number;
  totalVouchersTarjetas: number;
  observaciones?: string;
  movimientos: ComprobanteMovimientoItem[];
  pasePosta: PasePostaItem[];
  modoCiego: boolean;
  tieneDiferencia: boolean;
  montoSistemaEfectivo?: number;
  diferenciaEfectivo?: number;
  montoInicial?: number;
  saldoInicial: number;
  totalIngresosEfectivo: number;
  totalEgresosEfectivo: number;
  totalIngresosTarjeta: number;
  totalEgresosTarjeta: number;
  totalIngresos: number;
  totalEgresos: number;
}

export interface ResultadoCierreCaja {
  success?: boolean;
  cajaSesionId?: string;
  montoDeclaradoEfectivo?: number;
  saldoProximoTurno?: number;
  efectivoRetiroSobre?: number;
  totalVouchersTarjetas?: number;
  tieneDiferencia?: boolean;
  montoSistemaEfectivo?: number;
  diferenciaEfectivo?: number;
  totalSistemaTarjetas?: number;
  diferenciaTarjetas?: number;
  comprobante?: ComprobanteCierreCaja;
  error?: string;
}

export interface PasePostaItem {
  habitacion_id: string;
  habitacion_numero: string;
  categoria: string;
  estadia_id: string;
  fecha_ingreso: string;
  fecha_vencimiento_estimada: string;
  monto_tiempo: number;
  monto_consumos: number;
  saldo_pendiente: number;
  patente_vehiculo?: string | null;
}

export interface CierreCajaAuditoriaRow {
  id: string;
  usuario_id: string;
  cajero_nombre: string;
  monto_inicial: number;
  monto_declarado_efectivo: number | null;
  total_sistema_efectivo: number | null;
  diferencia_efectivo: number | null;
  estado: EstadoCaja;
  fecha_apertura: string;
  fecha_cierre: string | null;
  observaciones: string | null;
  pase_posta?: PasePostaItem[];
}

// DTOs de Reportes Gerenciales y BI (Fase 8 - SPEC-007)
export interface ReporteFiltroInput {
  fechaDesde: string;
  fechaHasta: string;
  turno?: 'TODOS' | 'MANANA' | 'TARDE' | 'NOCHE';
}

export interface MetricaVariacion {
  valor: number;
  variacionPorcentaje: number;
  esPositiva: boolean;
}

export interface ReporteKPIs {
  ingresos: MetricaVariacion;
  egresos: MetricaVariacion;
  ocupacionPromedio: MetricaVariacion;
  personalActivo: number;
}

export interface PuntoOcupacionDiaria {
  dia: string;
  porcentaje: number;
}

export interface IngresoPorTurno {
  turnoNombre: string;
  horario: string;
  monto: number;
  color: string;
}

export interface IngresoPorConceptoItem {
  concepto: string;
  monto: number;
  porcentaje: number;
  color: string;
}

export interface TiempoLimpiezaCategoria {
  categoria: string;
  minutos: number;
}

export interface MetodoPagoItem {
  metodo: string;
  monto: number;
  porcentaje: number;
}

export interface DetalleHabitacionItem {
  habitacionId: string;
  numero: string;
  categoria: string;
  cantidadEstadias: number;
  tiempoPromedioStr: string;
  ingresoTotal: number;
  porcentajeOcupacion: number;
}

export interface ResumenPeriodoItem {
  indicador: string;
  actualStr: string;
  mesAnteriorStr: string;
  variacionStr: string;
  esAumento: boolean;
}

export interface ReportesGerencialesResponse {
  kpis: ReporteKPIs;
  ocupacionDiaria: PuntoOcupacionDiaria[];
  ingresosPorTurno: IngresoPorTurno[];
  ingresosPorConcepto: IngresoPorConceptoItem[];
  tiempoPromedioLimpieza: {
    promedioMinutos: number;
    variacionPorcentaje: number;
    porCategoria: TiempoLimpiezaCategoria[];
  };
  metodosPago: MetodoPagoItem[];
  detalleHabitaciones: DetalleHabitacionItem[];
  resumenComparativo: ResumenPeriodoItem[];
  comprobantesEmitidos?: {
    emitidos: number;
    totalEstadias: number;
    porcentaje: number;
  };
}

// DTOs de Housekeeping y Control de Limpieza (Fase 9 - SPEC-008)
export interface LimpiezaKPIData {
  total: number;
  disponibles: number;
  ocupadas: number;
  enLimpieza: number;
  mantenimiento: number;
}

export interface HabitacionLimpiezaCardData {
  id: string;
  numero: string;
  categoria: string;
  estado: 'DISPONIBLE' | 'OCUPADA' | 'LIMPIEZA' | 'MANTENIMIENTO';
  fotoUrl: string;
  tarifaStr: string;
  salidaHuesped?: string;
  inicioLimpieza?: string;
  personalNombre?: string;
  personalId?: string;
  porcentajeAvance?: number;
  tiempoEstimadoMinutos?: number;
  tiempoTranscurridoMinutos?: number;
  observaciones?: string;
}

export interface TareaLimpiezaItem {
  id: string;
  habitacionId: string;
  numero: string;
  categoria: string;
  estado: 'PENDIENTE' | 'EN_PROCESO' | 'FINALIZADA';
  horaSalidaHuesped: string;
  horaInicioLimpieza?: string;
  tiempoEstimadoMinutos: number;
  tiempoTranscurridoMinutos: number;
  personalAsignadoId?: string;
  personalAsignadoNombre?: string;
  porcentajeAvance: number;
  observaciones?: string;
}

export interface PersonalMucamaItem {
  id: string;
  nombre: string;
  puesto: string;
  disponible: boolean;
  habitacionesAsignadas: number;
}

export interface ControlLimpiezaData {
  kpis: LimpiezaKPIData;
  habitaciones: HabitacionLimpiezaCardData[];
  tareas: TareaLimpiezaItem[];
  personalMucamas: PersonalMucamaItem[];
}

export interface IniciarLimpiezaInput {
  habitacionId: string;
  personalId: string;
  tiempoEstimadoMinutos?: number;
  observaciones?: string;
}

export interface FinalizarLimpiezaInput {
  habitacionId: string;
  observaciones?: string;
}

export interface ReasignarLimpiezaInput {
  habitacionId: string;
  personalId: string;
  motivo?: string;
}

// DTOs de Información del Personal (Fase 10 - SPEC-009)
export type RolColaborador = 'Encargada' | 'Recepcionista' | 'Mucama';

export type TurnoLaboral = 'Mañana' | 'Tarde' | 'Noche';

export interface PersonalKPIData {
  total: number;
  encargadas: number;
  recepcionistas: number;
  mucamas: number;
}

export interface PersonalInfoItem {
  id: string;
  nombreCompleto: string;
  avatarUrl: string;
  username: string | null;
  dni: string;
  telefono: string;
  cargo: RolColaborador;
  rol: RolUsuario;
  activo: boolean;
  tieneAcceso: boolean;
}

export interface PersonalPorCargoItem {
  cargo: string;
  cantidad: number;
  porcentaje: number;
  color: string;
}

export interface PersonalInfoData {
  kpis: PersonalKPIData;
  empleados: PersonalInfoItem[];
  personalPorCargo: PersonalPorCargoItem[];
}

// DTOs de Caja por Turno y Movimientos (Fase 11 - SPEC-010)
export interface TurnoInfo {
  id: 'MANANA' | 'TARDE' | 'NOCHE';
  nombre: string;
  horario: string;
  estado: 'CERRADO' | 'ABIERTO' | 'PENDIENTE';
  responsable: string;
}

export interface MovimientoCajaItem {
  id: string;
  horaStr: string;
  tipo: 'INGRESO' | 'EGRESO';
  concepto: string;
  habitacionNumero?: string;
  medioPago: 'Efectivo' | 'Tarjeta';
  importe: number;
  usuarioNombre: string;
  esManual?: boolean;
  observaciones?: string;
}

export interface MedioPagoResumenItem {
  medio: string;
  porcentaje: number;
  monto: number;
  color: string;
}

export interface ConceptoResumenItem {
  concepto: string;
  porcentaje: number;
  monto: number;
  color: string;
}

export interface ConciliacionTurnoResumen {
  habitacionesCobradas: number;
  habitacionesEnCurso: PasePostaItem[];
  esTurnoCerrado: boolean;
}

export interface CierreCajaPdfResumen {
  hotelNombre: string;
  cajaSesionId: string;
  cajeroNombre: string;
  turnoNombre: string;
  fechaAperturaIso: string;
  fechaCierreIso: string;
  saldoInicial: number;
  montoDeclaradoEfectivo?: number;
  saldoProximoTurno?: number;
  efectivoRetiroSobre?: number;
  totalVouchersTarjetas?: number;
  totalIngresosEfectivo: number;
  totalEgresosEfectivo: number;
  totalIngresosTarjeta: number;
  totalEgresosTarjeta: number;
  totalIngresos: number;
  totalEgresos: number;
  mostrarConciliacionSistema: boolean;
  montoSistemaEfectivo?: number;
  diferenciaEfectivo?: number;
  observaciones?: string;
  movimientos: ComprobanteMovimientoItem[];
  pasePosta: PasePostaItem[];
}

export interface CajaPorTurnoData {
  cajaSesionId: string | null;
  esCajaAbierta: boolean;
  esCajaCerrada: boolean;
  esAdmin: boolean;
  puedeEditarMovimientos?: boolean;
  puedeEditarObservaciones: boolean;
  turnos: TurnoInfo[];
  turnoActivoId: string;
  aperturaHora: string;
  responsableNombre: string;
  observaciones: string;
  saldoInicial: number;
  totalIngresos: number;
  totalEgresos: number;
  saldoActual: number;
  habitacionesStats: {
    ingresos: number;
    extensiones: number;
    salidas: number;
  };
  movimientos: MovimientoCajaItem[];
  resumenMediosPago: MedioPagoResumenItem[];
  resumenConceptos: ConceptoResumenItem[];
  comprobantesResumen?: {
    emitidos: number;
    totalEstadias: number;
    porcentaje: number;
  };
  conciliacionTurno?: ConciliacionTurnoResumen;
  modoArqueoCiegoOculto?: boolean;
  cierrePdfResumen?: CierreCajaPdfResumen;
}

export interface RegistrarMovimientoManualInput {
  tipo: 'INGRESO' | 'EGRESO';
  concepto: string;
  habitacionNumero?: string;
  medioPago: 'Efectivo' | 'Tarjeta';
  importe: number;
  observaciones?: string;
}

export interface EditarMovimientoManualInput {
  movimientoId: string;
  tipo: 'INGRESO' | 'EGRESO';
  concepto: string;
  habitacionNumero?: string;
  medioPago: 'Efectivo' | 'Tarjeta';
  importe: number;
  observaciones?: string;
}

// DTOs de Turnos y Reservas
export interface ReservaTurnoItem {
  id: string;
  habitacionId: string;
  habitacionNumero: string;
  categoria: string;
  fotoUrl: string;
  huespedNombre: string;
  telefono: string;
  patenteVehiculo?: string;
  tipoTurno: 'TURNO_2H' | 'TURNO_3H' | 'PERNOCTE';
  fecha: string;
  horarioInicio: string;
  horarioFin: string;
  montoTotal: number;
  montoSena: number;
  estado: 'CONFIRMADA' | 'EN_CURSO' | 'COMPLETADA' | 'CANCELADA';
  observaciones?: string;
}

export interface TurnosKPIData {
  reservasHoy: number;
  pernoctesActivos: number;
  enEspera: number;
  disponibilidadPorcentaje: number;
}

export interface TurnosPageData {
  kpis: TurnosKPIData;
  reservas: ReservaTurnoItem[];
}

export interface NuevaReservaInput {
  habitacionId: string;
  huespedNombre: string;
  telefono: string;
  patenteVehiculo?: string;
  tipoTurno: 'TURNO_2H' | 'TURNO_3H' | 'PERNOCTE';
  fecha: string;
  horarioInicio: string;
  horarioFin: string;
  montoTotal: number;
  montoSena: number;
  observaciones?: string;
}

// DTOs de Ingresos y Egresos (Tesorería)
export interface MovimientoFinancieroItem {
  id: string;
  fechaStr: string;
  horaStr: string;
  tipo: 'INGRESO' | 'EGRESO';
  categoria: 'ESTADIAS' | 'BAR_ROOM_SERVICE' | 'INSUMOS' | 'SERVICIOS' | 'MANTENIMIENTO' | 'RETIRO_CAJA' | 'OTROS';
  categoriaNombre: string;
  concepto: string;
  habitacionNumero?: string;
  medioPago: 'Efectivo' | 'Tarjeta';
  comprobanteNumero?: string;
  monto: number;
  usuarioNombre: string;
}

export interface IngresosEgresosPeriodo {
  year: number;
  month: number; // 1-12
}

export interface IngresosEgresosKPIData {
  totalIngresos: number;
  totalEgresos: number;
  balanceNeto: number;
  margenOperativo: number;
  variacionIngresosPct?: number | null;
  variacionEgresosPct?: number | null;
}

export interface IngresosEgresosPageData {
  periodo: IngresosEgresosPeriodo;
  kpis: IngresosEgresosKPIData;
  movimientos: MovimientoFinancieroItem[];
  error?: string;
}

// DTOs de Configuración del Hotel
export interface HotelGeneralConfig {
  nombreHotel: string;
  razonSocial: string;
  direccion: string;
  telefono: string;
  email: string;
  cuit: string;
  moneda: string;
  capacidadSuites: number;
}

export interface OperacionTiemposConfig {
  habilitarToleranciaGracia: boolean;
  toleranciaGraciaMinutos: number;
  habilitarAlertaVencimiento: boolean;
  alertaVencimientoMinutos: number;
  turnoBaseMinutos: number;
  turnoExtendidoMinutos: number;
  habilitarBloqueExtra: boolean;
  bloqueExtraMinutos: number;
  habilitarInicioPernocte: boolean;
  horarioInicioPernocte: string;
  habilitarFinPernocte: boolean;
  horarioFinPernocte: string;
  maxPersonasSinRecargo: number;
  recargoPersonaAdicional: number;
}

export type EsquemaTarifaSwinger =
  | 'SWINGER_2P'
  | 'SWINGER_3P'
  | 'SWINGER_4P'
  | 'SWINGER_5_6P';

export type EsquemaTarifa = 'L_J' | 'V_D_F' | EsquemaTarifaSwinger;

export interface MatrizTarifaCategoria {
  id: string;
  categoria: string;
  preciosLJ: Record<number, number>;
  preciosVDF: Record<number, number>;
}

export interface MatrizTarifaSwinger {
  id: string;
  esquema: EsquemaTarifaSwinger;
  personasLabel: string;
  personasMin: number;
  personasMax: number;
  precios: Record<number, number>;
}

export interface TarifaCategoriaConfig {
  id: string;
  categoria: string;
  turno2h: number;
  turno3h: number;
  pernocte: number;
  horaExtra: number;
}

export interface SeguridadCajaConfig {
  modoArqueoCiego: boolean;
  bloqueoSesionSinCaja: boolean;
  margenToleranciaDesvio: number;
  anonimatoHuespedEstricto: boolean;
  solicitarPatenteOpcional: boolean;
  auditoriaModificacionesObligatoria: boolean;
}

export interface DomoticaConfig {
  habilitado: boolean;
  ipControlador: string;
  puertoMqtt: number;
  corteAutomaticoLimpieza: boolean;
  delayCorteMinutos: number;
  autoEnergizacionCheckIn: boolean;
}

export interface HotelConfiguracionData {
  general: HotelGeneralConfig;
  operacion: OperacionTiemposConfig;
  tarifas: TarifaCategoriaConfig[];
  esFeriadoHoy: boolean;
  matrizTarifas: MatrizTarifaCategoria[];
  matrizSwinger: MatrizTarifaSwinger[];
  seguridad: SeguridadCajaConfig;
  domotica: DomoticaConfig;
}
