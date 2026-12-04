# DATA-42 — recibos de lote con familia eojeol 0.5.0

**Módulo:** `src/source-acquisition-batch.ts`  
**API:** `observeSourceAcquisitionBatch(input, options?)`

La familia `eojeol-candidate` se cuenta por documento y variante desde `textUnits.eojeolCandidates`. El recibo separa su cantidad de la familia general `text-unit` y la cobertura de variante publica una métrica independiente para revisión/anotación posterior.

Cuando la extracción de unidades queda parcial por agotamiento de presupuesto, tanto `text-unit` como `eojeol-candidate` se marcan parciales. Un cero en idiomas distintos de `ko` es una ausencia de esta clase específica, no un fallo ni una prueba de cobertura integral.

La nueva familia no permite aprobar automáticamente una variante. Evidencia de origen, derechos, autoría humana, privacidad y revisión siguen siendo requisitos independientes. `gateEffect` permanece `none`.


## Integridad de fechas de revisión — 2026-12-04

El validador de `reviewedAt` ahora compara la fecha UTC declarada con su representación canónica, normalizando únicamente la precisión fraccionaria permitida (sin fracción, 1, 2 o 3 dígitos). Rechaza fechas de calendario imposibles que `Date.parse` podría normalizar, como el 31 de febrero, el 31 de abril o el mes 13. Las regresiones cubren fechas imposibles y las tres formas de precisión válida. La fecha válida sigue siendo una declaración del aportante; esta comprobación no autentica revisores ni evidencia de derechos.


La regresión calendario incluye además `2024-02-29T23:59:59.999Z` como fecha válida y `2025-02-29T12:00:00.000Z` como fecha imposible. Esto comprueba años bisiestos sin ampliar el contrato ni autenticar la identidad del revisor.


La regresión de calendario cubre también los años seculares: `1900-02-29` se rechaza y `2000-02-29` se acepta, conforme a la regla gregoriana de años divisibles por 400.
