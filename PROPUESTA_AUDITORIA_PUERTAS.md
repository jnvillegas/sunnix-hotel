# 📋 Propuesta Técnica & Comercial
## Sistema Integral de Auditoría y Control de Puertas en Tiempo Real

**Fecha:** Octubre 2026  
**Modalidad:** Llave en Mano (Turnkey)  
**Arquitectura:** Middleware Desacoplado (Sin intervención en código fuente existente)  
**Contacto / WhatsApp:** [+54 9 381 304-5007](https://wa.me/5493813045007)

---

### 🎯 1. Objetivo del Proyecto

Implementar una solución de auditoría física inteligente para la **detección inmediata de accesos no autorizados ("habitaciones fantasma")** y **medición del tiempo de limpieza de mucamas**.

El sistema opera como un **servicio puente desacoplado en red local**, consultando en modo solo lectura (`SELECT`) el estado de las habitaciones en la base de datos actual para contrastarlo en tiempo real contra los sensores de apertura, garantizando **cero riesgo sobre el software existente**.

---

### 💼 2. Desglose de Mano de Obra y Servicios Profesionales

| Ítem | Servicio / Entregable | Alcance Técnico | Importe Sugerido |
| :---: | :--- | :--- | :---: |
| **01** | **Ingeniería de Enlace & Middleware** | Desarrollo del servicio puente en red local. Conexión de solo lectura a la base de datos para consulta de estados (`LIBRE` / `OCUPADA`), procesamiento de telemetría y reglas antifraude. | **$1.000 – $1.200 USD** |
| **02** | **Módulo de Alertas en Recepción** | Interfaz de notificación inmediata en la terminal de recepción: aviso emergente en pantalla y alarma sonora instantánea ante aperturas no autorizadas o eventos de mucama. | **$250 – $350 USD** |
| **03** | **Instalación, Despliegue y Calibración** | Emparejamiento de red Zigbee 3.0, fijación física no invasiva de sensores en aberturas, testeo de cobertura de señal en pasillos y calibración de tolerancia. | **$350 – $450 USD** |
| **04** | **Puesta en Marcha y Capacitación** | Pruebas de campo de aperturas reales con el personal de recepción y entrega formal operativa. | **$150 USD** |
| **TOTAL** | **MANO DE OBRA Y DESARROLLO** | **Servicio profesional completo llave en mano.** | **$1.750 – $2.150 USD** |

* **Abono Mensual de Mantenimiento y Auditoría (Opcional):** **$100 USD/mes** (guardias técnicas, re-calibración ante sustitución de baterías y resguardo de logs históricos).

---

### 🛠️ 3. Lista de Materiales e Insumos (Sin Presupuestar)

*La cantidad exacta y el dimensionamiento de los componentes se determinarán en base al relevamiento de habitaciones y plantas del establecimiento:*

1. **Sensores Magnéticos de Apertura (Protocolo Zigbee 3.0):**  
   Módulos inalámbricos de bajo consumo (*deep sleep*) con pilas de litio de ~2 años de duración. Fijación adhesiva 3M de grado industrial (sin picar paredes ni canalizaciones visibles).
2. **Gateway Coordinador Central de Red:**  
   Antena de radiofrecuencia de alta ganancia con interfaz de red local (Ethernet/USB) conectada al host del Middleware.
3. **Nodos Repetidores de Señal (Enrutadores):**  
   Extensores de malla para pasillos largos o plantas superiores (según distribución edilicia).
4. **Host / Servidor Local para Middleware:**  
   PC existente en el puesto de recepción o mini PC dedicada para ejecución continua en red local.
5. **Insumos de Fijación y Baterías de Respaldo:**  
   Adhesivos industriales de doble faz y celdas de recambio.

> **Nota Comercial:** Los materiales se facturarán o proveerán a costo una vez cerrado el relevamiento técnico de cantidad de habitaciones.

---

### ⏱️ 4. Plazos y Condiciones

* **Plazo de Entrega:** **15 días corridos** a partir de la disponibilidad del hardware.
* **Impacto en la Operación del Hotel:** **0% de habitaciones cerradas**; el montaje de cada sensor demora minutos y se realiza en horarios de baja rotación.
* **Validez de la Oferta:** 30 días corridos.
