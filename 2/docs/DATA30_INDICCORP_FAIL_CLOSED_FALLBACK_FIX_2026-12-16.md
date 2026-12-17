# DATA-30 — corrección de fallback de IndicCorpV2 (2026-12-16)

**Ámbito:** exclusivamente `2/`.  
**Cambio:** el fallback de IndicCorpV2 solo puede activarse ante fallos transitorios de disponibilidad; los errores de derechos, pin, manifiesto, integridad, UTF-8 y calidad permanecen fatales.

## Defecto corregido

Antes de esta corrección, `prepareOptionalData30IndicCorpFeed` capturaba cualquier excepción producida por la preparación de IndicCorpV2 y, si existía otra fuente configurada, la convertía en una advertencia. Como la verificación del pin CC0, la versión del conjunto, el número mínimo de documentos y la composición de idiomas ocurrían dentro de esa preparación, un error de integridad o admisión podía quedar oculto por la presencia de Tatoeba o Wikisource.

## Corrección

- Se generalizó el clasificador de disponibilidad opcional a `isOptionalExternalSourceAvailabilityFailure`, manteniendo el export anterior de Wikisource por compatibilidad.
- IndicCorpV2 solo continúa con otra fuente cuando el error tiene un estado HTTP transitorio (408, 425, 429 o 5xx), un código de transporte conocido o un timeout/aborto.
- HTTP 400, 401, 403, 404, 410 y 422 siguen siendo fatales; también lo son errores de hash, licencia, versión fijada, UTF-8, calidad o manifiesto.
- Las respuestas HTTP no exitosas de la descarga IndicCorp ahora conservan el estado HTTP en el objeto de error para que la clasificación sea explícita y verificable.
- Se ampliaron las pruebas para verificar fallback 503 y rechazo fatal de errores de integridad, licencia, manifiesto, 403 y 404.

## Garantías conservadas

No se relajan las comprobaciones de los bytes IndicCorp fijados (Git blob SHA-1, tamaño y SHA-256), licencia CC0, commit/árbol fijados, UTF-8 estricto, umbrales de calidad ni admisión train-only. No se cambia el test reservado ni se permite que fuentes externas lo contaminen.

## Validación

Las pruebas automatizadas añadidas cubren el clasificador genérico y la decisión del helper IndicCorp. La ejecución CI del commit debe completar antes de considerar validada la corrección. No se declara adquisición ni entrenamiento realizado por este cambio.

## Impacto esperado

Evita que una fuente secundaria tape un problema de integridad o derechos en IndicCorp. Una caída temporal puede permitir continuar con otra fuente ya admitida; una fuente alterada o no autorizada detiene la ejecución.
