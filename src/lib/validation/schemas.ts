import { z } from 'zod';
import { USERNAME_REGEX } from '@/lib/auth/username';

export const ARS_DENOMINATIONS = [
  10, 20, 50, 100, 200, 500, 1000, 2000, 10000, 20000,
] as const;

const METODOS_PAGO = [
  'EFECTIVO',
  'MERCADO_PAGO_QR',
  'TARJETA_DEBITO',
  'TARJETA_CREDITO',
  'TRANSFERENCIA',
] as const;

const CATEGORIAS_PRODUCTO = [
  'BEBIDA',
  'KIOSCO',
  'SEX_SHOP',
  'AMENITY',
  'COCINA',
] as const;

const ESQUEMAS_TARIFA = [
  'L_J',
  'V_D_F',
  'SWINGER_2P',
  'SWINGER_3P',
  'SWINGER_4P',
  'SWINGER_5_6P',
] as const;

const PG_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const pgUuid = (message: string) => z.string().regex(PG_UUID_REGEX, message);

const IPV4_OR_LOCAL_HOST_REGEX =
  /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}|[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*)$/;

const ROLES_USUARIO = [
  'ADMIN',
  'RECEPCIONISTA',
  'MUCAMA',
  'SUPERVISOR',
] as const;

const emailCheck = z.string().email();

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'Ingrese su usuario o correo electrónico.')
    .max(254)
    .refine((value) => {
      const normalized = value.toLowerCase();
      if (normalized.includes('@')) {
        return emailCheck.safeParse(normalized).success;
      }
      return USERNAME_REGEX.test(normalized);
    }, 'Ingrese un usuario válido (3 a 32 caracteres: letras, números, ".", "_" o "-") o un correo electrónico válido.'),
  password: z.string().min(1, 'Ingrese su contraseña.').max(256),
});

export const crearPersonalSchema = z
  .object({
    nombre_completo: z
      .string()
      .trim()
      .min(2, 'El nombre completo debe tener al menos 2 caracteres.')
      .max(120, 'El nombre completo no puede superar los 120 caracteres.'),
    rol: z.enum(ROLES_USUARIO),
    dni: z.string().trim().max(20, 'El DNI no puede superar los 20 caracteres.').optional(),
    telefono: z
      .string()
      .trim()
      .max(40, 'El teléfono no puede superar los 40 caracteres.')
      .optional(),
    tiene_acceso: z.boolean().default(true),
    username: z.string().trim().optional(),
    password: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    const requiresAccess = data.rol !== 'MUCAMA' || data.tiene_acceso;
    if (!requiresAccess) {
      return;
    }

    const normalizedUsername = (data.username ?? '').trim().toLowerCase();
    if (!normalizedUsername) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'El nombre de usuario es obligatorio para habilitar el acceso.',
        path: ['username'],
      });
    } else if (!USERNAME_REGEX.test(normalizedUsername)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'El usuario debe tener entre 3 y 32 caracteres y solo puede incluir letras minúsculas, números, ".", "_" o "-".',
        path: ['username'],
      });
    }

    const pwd = data.password ?? '';
    if (pwd.length < 8) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'La contraseña debe tener al menos 8 caracteres.',
        path: ['password'],
      });
    } else if (pwd.length > 128) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'La contraseña no puede superar los 128 caracteres.',
        path: ['password'],
      });
    }
  });

export const editarPersonalSchema = z
  .object({
    id: pgUuid('Identificador de personal inválido.'),
    nombre_completo: z
      .string()
      .trim()
      .min(2, 'El nombre completo debe tener al menos 2 caracteres.')
      .max(120, 'El nombre completo no puede superar los 120 caracteres.'),
    rol: z.enum(ROLES_USUARIO),
    dni: z.string().trim().max(20, 'El DNI no puede superar los 20 caracteres.').optional(),
    telefono: z
      .string()
      .trim()
      .max(40, 'El teléfono no puede superar los 40 caracteres.')
      .optional(),
    habilitar_acceso: z.boolean().optional(),
    username: z.string().trim().optional(),
    password: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.habilitar_acceso) {
      return;
    }

    const normalizedUsername = (data.username ?? '').trim().toLowerCase();
    if (!normalizedUsername) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'El nombre de usuario es obligatorio para habilitar el acceso.',
        path: ['username'],
      });
    } else if (!USERNAME_REGEX.test(normalizedUsername)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'El usuario debe tener entre 3 y 32 caracteres y solo puede incluir letras minúsculas, números, ".", "_" o "-".',
        path: ['username'],
      });
    }

    const pwd = data.password ?? '';
    if (pwd.length < 8) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'La contraseña debe tener al menos 8 caracteres.',
        path: ['password'],
      });
    } else if (pwd.length > 128) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'La contraseña no puede superar los 128 caracteres.',
        path: ['password'],
      });
    }
  });

export const resetPasswordPersonalSchema = z.object({
  id: pgUuid('Identificador de personal inválido.'),
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres.')
    .max(128, 'La contraseña no puede superar los 128 caracteres.'),
});

export const toggleActivoPersonalSchema = z.object({
  id: pgUuid('Identificador de personal inválido.'),
  activo: z.boolean(),
});

export const cambiarMiPasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, 'Ingrese su contraseña actual.')
      .max(256),
    newPassword: z
      .string()
      .min(8, 'La nueva contraseña debe tener al menos 8 caracteres.')
      .max(128, 'La nueva contraseña no puede superar los 128 caracteres.'),
    confirmPassword: z
      .string()
      .min(1, 'Confirme la nueva contraseña.')
      .max(128),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Las contraseñas nuevas no coinciden.',
    path: ['confirmPassword'],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'La nueva contraseña debe ser diferente a la actual.',
    path: ['newPassword'],
  });

export const checkInSchema = z.object({
  habitacionId: pgUuid('Identificador de habitación inválido.'),
  esPernocte: z.boolean(),
  duracionMinutos: z.number().int().positive().max(2880).optional(),
  esquemaTarifa: z.enum(ESQUEMAS_TARIFA).optional(),
  patenteVehiculo: z.string().trim().max(20).optional(),
  personasAdicionales: z.number().int().min(0).max(10).optional().default(0),
});

export const checkOutSchema = z.object({
  estadiaId: pgUuid('Identificador de estadía inválido.'),
  habitacionId: pgUuid('Identificador de habitación inválido.'),
  pagos: z
    .array(
      z.object({
        metodo: z.enum(METODOS_PAGO),
        monto: z.number().finite().positive('Cada pago debe ser mayor a 0.').max(100_000_000),
        comprobante_nro: z.string().trim().max(64).optional(),
      })
    )
    .min(1, 'Debe registrar al menos un medio de pago.'),
  duracionFinalMinutos: z.number().int().positive().max(2880).optional(),
  comprobanteEmitido: z.boolean().optional().default(false),
});

export const cargarComandaSchema = z.object({
  estadiaId: pgUuid('Identificador de estadía inválido.'),
  habitacionId: pgUuid('Identificador de habitación inválido.'),
  items: z
    .array(
      z.object({
        productoId: pgUuid('Identificador de producto inválido.'),
        cantidad: z.number().int().positive('La cantidad debe ser mayor a 0.').max(100),
      })
    )
    .min(1, 'El pedido debe contener al menos un producto.'),
});

export const anularConsumoSchema = z.object({
  consumoId: pgUuid('Identificador de consumo inválido.'),
  motivo: z
    .string()
    .trim()
    .min(5, 'El motivo de anulación es obligatorio y debe tener al menos 5 caracteres.')
    .max(300),
});

export const cerrarCajaCiegaSchema = z.object({
  cajaSesionId: pgUuid('Identificador de sesión de caja inválido.'),
  billetes: z
    .array(
      z.object({
        denominacion: z
          .number()
          .int()
          .refine(
            (val) => (ARS_DENOMINATIONS as readonly number[]).includes(val),
            'Denominación de billete no permitida.'
          ),
        cantidad: z.number().int().min(0, 'La cantidad de billetes no puede ser negativa.').max(100_000),
      })
    )
    .min(1, 'Debe informar el conteo de billetes.'),
  totalVouchersTarjetas: z.number().finite().min(0).max(100_000_000).optional().default(0),
  totalVouchersQR: z.number().finite().min(0).max(100_000_000).optional().default(0),
  saldoProximoTurno: z
    .number()
    .finite()
    .min(0, 'El saldo para el próximo turno no puede ser negativo.')
    .max(100_000_000)
    .optional()
    .default(0),
  observaciones: z.string().trim().max(500).optional(),
});

export const movimientoCajaSchema = z.object({
  tipo: z.enum(['INGRESO', 'EGRESO']),
  categoria: z.string().trim().min(1).max(60).optional().default('OTROS'),
  concepto: z.string().trim().min(2, 'El concepto es obligatorio.').max(200),
  monto: z.number().finite().positive('El monto debe ser mayor a 0.').max(100_000_000),
  medioPago: z.enum(['Efectivo', 'Tarjeta']),
  comprobanteNumero: z.string().trim().max(64).optional(),
  habitacionNumero: z.string().trim().max(16).optional(),
  observaciones: z.string().trim().max(300).optional(),
});

export const editarMovimientoCajaSchema = z.object({
  movimientoId: pgUuid('Identificador de movimiento inválido.'),
  tipo: z.enum(['INGRESO', 'EGRESO']),
  concepto: z.string().trim().min(2, 'El concepto es obligatorio.').max(200),
  monto: z.number().finite().positive('El monto debe ser mayor a 0.').max(100_000_000),
  medioPago: z.enum(['Efectivo', 'Tarjeta']),
  habitacionNumero: z.string().trim().max(16).optional(),
  observaciones: z.string().trim().max(300).optional(),
});

export const actualizarSaldoInicialSchema = z.object({
  cajaSesionId: pgUuid('Identificador de sesión de caja inválido.'),
  montoInicial: z
    .number()
    .finite()
    .min(0, 'El saldo inicial debe ser mayor o igual a 0.')
    .max(100_000_000),
});

export const reservaSchema = z.object({
  habitacionId: pgUuid('Identificador de habitación inválido.').optional(),
  huespedNombre: z.string().trim().max(120).optional(),
  telefono: z.string().trim().max(40).optional(),
  patenteVehiculo: z.string().trim().max(20).optional(),
  tipoTurno: z.enum(['TURNO_2H', 'TURNO_3H', 'PERNOCTE']),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida (YYYY-MM-DD).'),
  horarioInicio: z.string().regex(/^\d{2}:\d{2}$/, 'Horario de inicio inválido (HH:MM).'),
  horarioFin: z.string().regex(/^\d{2}:\d{2}$/, 'Horario de fin inválido (HH:MM).'),
  duracionMinutos: z.number().int().positive().max(2880).optional(),
  montoTotal: z.number().finite().min(0).max(100_000_000),
  montoSena: z.number().finite().min(0).max(100_000_000),
  observaciones: z.string().trim().max(400).optional(),
});

export const productoUpsertSchema = z.object({
  id: pgUuid('Identificador de producto inválido.').optional(),
  nombre: z.string().trim().min(1, 'El nombre del producto es obligatorio.').max(120),
  categoria: z.enum(CATEGORIAS_PRODUCTO),
  precio: z.number().finite().min(0, 'El precio de venta no puede ser negativo.').max(10_000_000),
  precio_costo: z
    .number()
    .finite()
    .min(0, 'El precio de costo no puede ser negativo.')
    .max(10_000_000)
    .optional()
    .default(0),
  stock: z.number().int().min(0, 'El stock no puede ser negativo.').max(100_000),
  activo: z.boolean().optional().default(true),
});

const numericPriceMapSchema = z.record(
  z.string().regex(/^\d{1,4}$/),
  z.number().finite().min(0).max(10_000_000)
);

export const configuracionPatchSchema = z
  .object({
    general: z
      .object({
        nombreHotel: z.string().trim().min(1).max(120),
        razonSocial: z.string().trim().min(1).max(160),
        direccion: z.string().trim().min(1).max(200),
        telefono: z.string().trim().min(1).max(40),
        email: z.string().trim().email().max(254),
        cuit: z.string().trim().min(1).max(32),
        moneda: z.string().trim().min(1).max(24),
        capacidadSuites: z.number().int().min(1).max(500),
      })
      .partial()
      .optional(),
    operacion: z
      .object({
        habilitarToleranciaGracia: z.boolean(),
        toleranciaGraciaMinutos: z.number().int().min(0).max(120),
        habilitarAlertaVencimiento: z.boolean(),
        alertaVencimientoMinutos: z.number().int().min(0).max(120),
        turnoBaseMinutos: z.number().int().min(30).max(720),
        turnoExtendidoMinutos: z.number().int().min(30).max(1440),
        habilitarBloqueExtra: z.boolean(),
        bloqueExtraMinutos: z.number().int().min(15).max(240),
        habilitarInicioPernocte: z.boolean(),
        horarioInicioPernocte: z.string().regex(/^\d{2}:\d{2}$/),
        habilitarFinPernocte: z.boolean(),
        horarioFinPernocte: z.string().regex(/^\d{2}:\d{2}$/),
        maxPersonasSinRecargo: z.number().int().min(1).max(20),
        recargoPersonaAdicional: z.number().finite().min(0).max(1_000_000),
      })
      .partial()
      .optional(),
    tarifas: z
      .array(
        z.object({
          id: z.string().trim().min(1).max(64),
          categoria: z.string().trim().min(1).max(64),
          turno2h: z.number().finite().min(0).max(10_000_000),
          turno3h: z.number().finite().min(0).max(10_000_000),
          pernocte: z.number().finite().min(0).max(10_000_000),
          horaExtra: z.number().finite().min(0).max(10_000_000),
        })
      )
      .max(50)
      .optional(),
    esFeriadoHoy: z.boolean().optional(),
    matrizTarifas: z
      .array(
        z.object({
          id: z.string().trim().min(1).max(64),
          categoria: z.string().trim().min(1).max(64),
          preciosLJ: numericPriceMapSchema,
          preciosVDF: numericPriceMapSchema,
        })
      )
      .max(50)
      .optional(),
    matrizSwinger: z
      .array(
        z.object({
          id: z.string().trim().min(1).max(64),
          esquema: z.enum(['SWINGER_2P', 'SWINGER_3P', 'SWINGER_4P', 'SWINGER_5_6P']),
          personasLabel: z.string().trim().min(1).max(64),
          personasMin: z.number().int().min(1).max(20),
          personasMax: z.number().int().min(1).max(20),
          precios: numericPriceMapSchema,
        })
      )
      .max(20)
      .optional(),
    seguridad: z
      .object({
        modoArqueoCiego: z.boolean(),
        bloqueoSesionSinCaja: z.boolean(),
        margenToleranciaDesvio: z.number().finite().min(0).max(1_000_000),
        anonimatoHuespedEstricto: z.boolean(),
        solicitarPatenteOpcional: z.boolean(),
        auditoriaModificacionesObligatoria: z.boolean(),
      })
      .partial()
      .optional(),
    domotica: z
      .object({
        habilitado: z.boolean(),
        ipControlador: z
          .string()
          .trim()
          .min(1)
          .max(253)
          .refine(
            (val) => !val.includes('://') && IPV4_OR_LOCAL_HOST_REGEX.test(val),
            'La IP o host del controlador debe ser una dirección IPv4 o hostname local válido sin esquema URL.'
          ),
        puertoMqtt: z.number().int().min(1).max(65535),
        corteAutomaticoLimpieza: z.boolean(),
        delayCorteMinutos: z.number().int().min(0).max(120),
        autoEnergizacionCheckIn: z.boolean(),
      })
      .partial()
      .optional(),
  })
  .strict();
