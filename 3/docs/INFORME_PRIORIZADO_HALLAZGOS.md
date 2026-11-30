# Informe editorial priorizado

**Módulo:** `src/editorial-finding-report.ts`  
**API:** `createPrioritizedEditorialReport(batch)`  
**Versión:** 1.0.0
**Lote editorial requerido:** 1.1.0 (incluye mapa de procedencia por hallazgo)  
**Taxonomía consumida:** 1.1.0  
**Estado:** implementación parcial validada por CI en el commit `8a0d94a14ed0394775f1f6e647f6939335abd57b`.

## Propósito

Convierte un lote de hallazgos editoriales previamente validado en un informe ordenado y navegable por referencias. No ejecuta auditorías, no modifica el manuscrito, no eleva candidatos a defectos confirmados y no genera contenido editorial que la fuente no haya proporcionado.

## Procedencia por hallazgo

`aggregateEditorialFindingBatches` conserva ahora `findingSources[]`, una relación explícita entre `findingId` y `sourceId`. El contrato del lote sube a 1.1.0 al añadir este campo compatible de procedencia. El informe exige una relación uno-a-uno y rechaza referencias faltantes, duplicadas o dirigidas a fuentes inexistentes.

## Modelo de prioridad

Modelo versionado: `severity-only-v1`.

| Gravedad declarada | Banda de prioridad |
|---|---|
| critical | critical |
| major | high |
| moderate | normal |
| minor / info | low |

La prioridad es una banda editorial transparente, no una probabilidad ni una puntuación de riesgo. El orden secundario usa el identificador del hallazgo para mantener determinismo. El alcance, el estado de evidencia y el estado de revisión se conservan como dimensiones separadas; no alteran la gravedad.

## Evidencia navegable

Cada evidencia incluye índice y localizador exacto: `projectId`, `documentId`, `revision`, `start`, `end`, `excerpt` y, cuando existen, `page`, `chapterId` y `blockId`. Los offsets mantienen la convención UTF-16 inclusivo/exclusivo. El anfitrión puede usar este localizador para abrir el pasaje correcto; este paquete no inventa URLs ni controla la interfaz.

## Recomendaciones y confianza

- La recomendación solo aparece cuando el adaptador de origen la suministra; permanece separada de la explicación diagnóstica.
- No se calculan alternativas editoriales nuevas.
- No se incluye un valor numérico de confianza. El informe declara `not-calibrated`, porque no existe un protocolo de calibración reproducible aprobado.
- Se preservan los estados de evidencia y revisión sin reinterpretarlos.

## Cobertura y límites

El estado `partial` se propaga desde el lote. Se conservan fuentes, advertencias, omisiones y limitaciones. El informe no deduplica semánticamente ni interpreta causalidad. LIT-015 sigue parcial: faltan calibración, alternativas y navegación visual del anfitrión.

## Pruebas

`tests/editorial-finding-report.test.mjs` cubre orden por gravedad, desempate determinista, referencias exactas, separación diagnóstico/recomendación, propagación parcial, limitaciones y rechazo de procedencia inválida.


## Validación CI — 2026-11-30

- Área 3 #46367882289: typecheck/build y 875/875 pruebas aprobadas.
- Integración 2→3 #46367882345: Área 2 485/485, Área 3 875/875 y E2E 14/14 aprobadas.
- Integración global 1→2→3 #46367882247: typecheck/build de las tres áreas aprobados; Área 1 513/513, Área 2 485/485, Área 3 875/875 y E2E 20/20 aprobadas.
- Todos los workflows concluyeron `success`, sin fallos ni pruebas omitidas.


## Validación estricta de taxonomía en la frontera del lote — 2026-11-30

El agregador vuelve a validar los valores de dominio, categoría, gravedad y alcance contra los vocabularios controlados de la taxonomía 1.1.0. Esta comprobación es necesaria incluso cuando el productor original usa el constructor validado: los resultados pueden llegar serializados desde otro proceso o proveedor y ya no se puede confiar en que hayan pasado por el mismo constructor en memoria.

Se añadieron pruebas que alteran, después de serializar, cada una de esas cuatro dimensiones y comprueban que el lote las rechaza. No se recalculan diagnósticos ni se modifica el texto. La ejecución de typecheck/build/suite/CI del nuevo snapshot queda pendiente.


## Evidencia relacionada entre documentos y revisiones — 2026-11-30

El informe priorizado conserva ahora dos colecciones diferenciadas por hallazgo:

- `evidence`: pasajes principales que localizan el hallazgo en su snapshot.
- `relatedEvidence`: pasajes de apoyo de otros documentos o revisiones, con `projectId`, `documentId`, `revision`, offsets UTF-16, extracto, `relationKind`, `sourceId` y timestamp opcional.

La colección relacionada no se mezcla con la evidencia primaria ni se interpreta como confirmación automática. El índice de cada colección es local a ella. El informe valida la forma y la procedencia de cada evidencia relacionada antes de exponerla y congela la salida.

Se añadió una prueba que recorre el constructor multi-snapshot, el agregador JSON-compatible y el informe priorizado, verificando que sobrevive una referencia a otro documento/revisión. La validación CI de este cambio queda pendiente.

### CI de conservación de evidencia cruzada — 2026-11-30

- Área 3 #46463671626: typecheck, build y suite automatizada concluyeron `success`.
- Integración 2→3 #46463671543: typecheck/build de ambas áreas, suites de Carpetas 2 y 3 y pruebas E2E concluyeron `success`.
- Matriz global 1→2→3 #46463671602: en ejecución al registrar esta nota; no se anticipa resultado.


## Operación del executor — 2026-11-30

Se conecta el agregador `aggregateEditorialFindingBatches` con `createPrioritizedEditorialReport` mediante la operación explícita `editorial-prioritized-report`.

- Entrada: `options.sources`, lista explícita de resultados editoriales ya producidos por adaptadores.
- Salida: lote editorial 1.1.0 con procedencia y reporte priorizado 1.0.0.
- Se conservan advertencias, omisiones y limitaciones por fuente; el estado parcial se propaga al executor.
- Se mantienen las validaciones del agregador: límites de fuentes/hallazgos/tamaño, taxonomía controlada, IDs únicos y mapa de procedencia.
- La operación no invoca analizadores, no vuelve a interpretar el manuscrito, no fusiona semánticamente hallazgos ni eleva candidatos a confirmados.
- Requiere un snapshot único del proyecto como ancla del executor; la evidencia multi-documento permanece bajo la responsabilidad de los adaptadores que la validaron.
- Cuatro pruebas cubren composición, parcialidad, entradas ausentes/duplicadas y cancelación.


## Operación ejecutable y validación integrada — 2026-11-30

La operación `editorial-prioritized-report` expone el agregador 1.1.0 y el informe 1.0.0 desde el executor snapshot-first. Consume `options.sources` explícito; no dispara auditorías ni deduplica semánticamente.

- Área 3 #46504083348: **success**, typecheck/build y **1.016/1.016 pruebas**, 0 fallos.
- Integración 2→3 #46504083131: **success**, Área 2 **555/555**, Área 3 **1.016/1.016**, integración **15/15**.
- Integración global 1→2→3 #46504083018: **success**, Área 1 **659/659**, Área 2 **555/555**, Área 3 **1.016/1.016**, E2E **21/21**.
- Las tres ejecuciones corresponden al commit funcional `95a59969d6a7424e4f1dca8f444d46caabce51a9`.
