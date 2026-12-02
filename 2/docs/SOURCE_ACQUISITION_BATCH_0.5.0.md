# DATA-42 — recibos de lote con familia eojeol 0.5.0

**Módulo:** `src/source-acquisition-batch.ts`  
**API:** `observeSourceAcquisitionBatch(input, options?)`

La familia `eojeol-candidate` se cuenta por documento y variante desde `textUnits.eojeolCandidates`. El recibo separa su cantidad de la familia general `text-unit` y la cobertura de variante publica una métrica independiente para revisión/anotación posterior.

Cuando la extracción de unidades queda parcial por agotamiento de presupuesto, tanto `text-unit` como `eojeol-candidate` se marcan parciales. Un cero en idiomas distintos de `ko` es una ausencia de esta clase específica, no un fallo ni una prueba de cobertura integral.

La nueva familia no permite aprobar automáticamente una variante. Evidencia de origen, derechos, autoría humana, privacidad y revisión siguen siendo requisitos independientes. `gateEffect` permanece `none`.
