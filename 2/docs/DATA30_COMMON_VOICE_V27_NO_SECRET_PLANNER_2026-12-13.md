# DATA-30 — planificador Common Voice v27 sin credenciales (2026-12-13)

## Implementación

Se añadió `buildCommonVoiceV27AcquisitionPlan` a `2/scripts/acquire-common-voice-v27-private-batch.mjs` y el modo CLI `--plan`.

Ejecución:

```bash
node 2/scripts/acquire-common-voice-v27-private-batch.mjs --plan
```

Este modo:
- No requiere `MDC_API_KEY`.
- Lee únicamente el registro local y el catálogo exacto de tags de DATA-30.
- Incluye solo registros v27.0 con licencia declarada CC0-1.0, URL oficial exacta, ID de dataset y tamaño positivo verificable en el registro.
- Ordena por tamaño y divide los candidatos en lotes de hasta siete datasets.
- Separa locales cuyo paquete supera el límite técnico de 2 GiB y tags ausentes/no verificados.
- Informa explícitamente `acquiredDatasets=0`, `importedDatasets=0` y `trainingSamples=0`.

La prueba unitaria verifica orden determinista, lotes, exclusión de un paquete sobredimensionado, ausencia de un tag en el catálogo y rechazo de tags duplicados.

## Límite de acceso no resuelto

El planificador elimina la necesidad de credenciales para preparar una estrategia y estimar tamaños, pero **no descarga** Common Voice. La ruta de descarga de Mozilla Data Collective sigue requiriendo una API key y una sesión de cuenta aceptada. No se ha eludido esa autenticación ni se ha añadido un secreto a GitHub.

Por tanto, Common Voice permanece en estado catálogo/plan, no adquirido, no preparado y no entrenado. El modo `--plan` no modifica el registro de cobertura ni los contadores del corpus.

## Validación

La implementación añade pruebas de unidad en `2/tests/acquire-common-voice-v27-private-batch.test.mjs`. La ejecución de CI de esta revisión debe terminar correctamente antes de considerar validado el cambio. No se atribuye ninguna mejora de modelo a este planificador.
