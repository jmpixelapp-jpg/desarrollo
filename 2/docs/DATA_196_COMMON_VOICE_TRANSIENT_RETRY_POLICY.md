# DATA-196 — reintentos transitorios para adquisición Common Voice v27.0

**Área:** 2 — DATA-30 / adquisición externa autorizada  
**Fecha:** 8 de diciembre de 2026  
**Estado:** propuesta en PR #516; pendiente de CI e integración.

## Problema

El downloader oficial de Mozilla Data Collective realizaba una sola petición para metadata, ticket y URL firmada. Un HTTP 502/503/504 o una interrupción temporal de red abortaba el tag completo aunque el acceso y la licencia fueran válidos. Los fallos permanentes de credenciales, términos, pago y cuota no deben reintentarse.

## Cambio

- Añade `fetchWithTransientRetries`, con máximo predeterminado de tres intentos.
- Reintenta HTTP 408, 425, 500, 502, 503 y 504.
- Reintenta fallos de transporte/timeout reconocidos.
- Respeta `Retry-After`, limitado a ocho segundos; usa backoff exponencial de 500 ms y 1 s si no hay cabecera.
- No reintenta 401, 402, 403 ni 429, ni otros errores de cliente.
- Crea un timeout nuevo por intento para evitar que una señal ya abortada inutilice todos los reintentos.
- Se aplica tanto a solicitudes JSON del API como al inicio de la descarga firmada.
- No cambia el límite de siete paquetes diarios, el manifiesto de licencia CC0, las comprobaciones de tamaño/SHA-256 ni el almacenamiento privado.

## Seguridad y límites

No se eluden login, aceptación de términos, solicitud de acceso, pago ni cuota del proveedor. Se utiliza la clave API del operador únicamente en memoria. Los archivos permanecen en staging privado; los reportes agregados no incluyen texto de corpus.

El reintento cubre la obtención de la respuesta HTTP. Una interrupción del stream después de comenzar a escribir el archivo parcial no se presenta como descarga recuperada; la validación final de tamaño y SHA-256 sigue siendo obligatoria.

## Pruebas añadidas

1. 504 y 503 seguidos de 200: recupera en tres intentos.
2. 401, 402, 403 y 429: no repite.
3. Fallos de red: se detiene al alcanzar tres intentos.
4. `Retry-After` mayor que ocho segundos: aplica el límite.

## Validación pendiente

Ejecutar typecheck, build, suite de downloader y suite completa de Área 2 en CI. No se declara adquisición real por el mero hecho de aprobar estas pruebas.
