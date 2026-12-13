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

## Validación de integración ejecutada

El workflow [49100167846](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49100167846) se ejecutó en el pull request sin credenciales:

- 12/12 pruebas focalizadas aprobadas, incluidas selección de tags exactos, lotes, duplicados y ejecución real de `--plan` con `MDC_API_KEY=""`.
- El modo `--plan` terminó con código 0 leyendo el registro y catálogo reales de DATA-30.
- Se publicaron dos artefactos de metadatos: `data30-common-voice-v27-no-secret-plan` (2.268 bytes) y `data30-common-voice-v27-public-catalog` (1.490 bytes).
- No se descargó ningún paquete Common Voice ni se incorporaron muestras al entrenamiento.

Esta validación prueba el planificador y el descubrimiento de catálogo, no la adquisición autenticada.

## Endurecimiento de identidad del catálogo

La revisión posterior cerró tres ambigüedades del planificador:

- Rechaza tags objetivo duplicados o con espacios; no los normaliza silenciosamente.
- Exige que la URL oficial termine exactamente en el mismo `datasetId` registrado, con ID de formato restringido.
- Comprueba que el `baseLanguage` del registro concuerde con el tag (incluidas las variantes noruegas `nb-NO` y `nn-NO`).

Se añadieron pruebas para metadatos URL/ID manipulados y tags duplicados/malformados. La CI de la nueva revisión está ejecutándose; no se declara aprobada hasta que termine.

## Resultado CI de la revisión endurecida

La ejecución [49100438614](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49100438614) terminó con `success`:

- 12 pruebas focalizadas: 12 aprobadas, 0 fallidas.
- Incluye ejecución CLI con `MDC_API_KEY=""`, rechazo de tags duplicados/malformados y rechazo de URL/ID de dataset incongruentes.
- Artefactos publicados: [plan sin credenciales](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49100438614/artifacts/16670134057) y [catálogo público](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49100438614/artifacts/16670134058).

La salida sigue siendo un plan de metadatos. No contiene texto fuente y no incrementa los contadores de adquisición, importación ni entrenamiento.

## Regresión completa Folder 2 → Folder 3

El workflow [49100234182](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49100234182) terminó con `success`:

- Folder 2: build y type-check correctos; auditoría de unión de corpus externos para 30 idiomas correcta; **1.517/1.517 pruebas aprobadas**.
- Folder 3: build y type-check correctos; auditoría de corpus original/QA para 30 idiomas y 97 variantes correcta; **3.066/3.066 pruebas aprobadas**.
- Integración real entre Folder 2 y Folder 3: **19/19 pruebas aprobadas**.
- Auditorías de duplicados próximos y solapamiento entre fuentes externas correctas.

Los pasos DATA-101 (minería CJK), DATA-110 y DATA-149 aparecieron como `skipped` en esta ejecución. No se contabilizan como trabajo ejecutado ni se afirma que hayan añadido corpus en esta tanda.
