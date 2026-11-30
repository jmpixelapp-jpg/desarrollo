# Operación de coherencia narrativa global

**Operación:** `narrative-global-coherence-audit`  
**Auditor reutilizado:** `auditNarrativeGlobalCoherence`  
**Módulo:** `src/narrative-global-coherence-audit.ts`

## Propósito

Consolidar observaciones producidas por auditorías distintas y conectar sus relaciones explícitas. La operación permite agrupar observaciones en clusters y señalar contradicciones anotadas, dependencias temporalmente sospechosas, vínculos sin clasificar y referencias a observaciones inexistentes.

No vuelve a analizar el manuscrito, no crea relaciones por similitud y no deduce contradicciones por su cuenta. Una señal de contradicción requiere un enlace explícito `relation: "contradicts"` entre dos observaciones `supported`.

## Entrada del handler

El anfitrión invoca la operación con un único snapshot resuelto y `options.globalCoherence`, un DTO versionado con:

- `contractVersion: "1.0.0"`
- `producerArea: "literary-host"` y `producerId` no vacío (hasta 128 caracteres).
- `projectId`, `documentId` y `revision`, que deben coincidir exactamente con el snapshot.
- `observations`: hasta 10.000 `NarrativeGlobalCoherenceObservationInput`.
- `links`: hasta 20.000 `NarrativeGlobalCoherenceLinkInput`.

El adaptador `adaptNarrativeGlobalCoherenceTransport` valida el sobre, la versión, la procedencia y la identidad documental antes de invocar el auditor. El auditor continúa validando todas las evidencias contra el proyecto, documento, revisión y texto exactos; los offsets son UTF-16 y no pueden dividir un par sustituto Unicode.

La respuesta conserva `contractVersion` y `producerId` como procedencia. El contrato es serializable y no requiere imports del anfitrión.

## Estado y parcialidad

- Observaciones y enlaces `ambiguous` se excluyen del análisis y producen resultado `partial`.
- Un enlace a una observación desconocida produce una señal de integridad, no una contradicción.
- `depends-on` expresa una dependencia anotada; no prueba causalidad.
- Las relaciones entre líneas temporales distintas se reportan como señal, no se reescriben ni se fusionan.
- La ausencia de contexto entre auditorías no demuestra incoherencia.
- La operación no modifica el manuscrito ni confirma canon.

## Relación con los hallazgos editoriales

El módulo exporta `adaptEditorialFindingsForGlobalCoherence`, que solo admite hallazgos `supported/ambiguous` con evidencia; candidatos no revisados y hallazgos descartados no se elevan a observaciones. El handler recibe observaciones y enlaces explícitos para que la decisión de revisión y el vínculo semántico permanezcan responsabilidad del anfitrión/revisor. No convierte automáticamente los candidatos generados por `editorial-analysis-workflow`.

## Límites de integración

La operación ya está reconocida por el dispatcher y consume un DTO versionado producido por la capa anfitriona. Este contrato no afirma que Carpeta 2 publique observaciones globales ni enlaces tipados: el anfitrión debe componerlos explícitamente a partir de resultados revisados y relaciones anotadas. No se promueven candidatos `candidate/unreviewed`, no se infieren relaciones y no se modificó ninguna otra carpeta.

## Pruebas

Se cubren: contradicción explícita entre auditorías, exclusión de una observación ambigua con parcialidad, y rechazo de opciones incompletas. Las evidencias de la salida se comprueban contra el snapshot del test.


## Validación CI

Commit funcional `9efa7484b3b171b74f6f32acd687d78e280ac021`:
- Área 3 #46520879992: typecheck/build y 1.036/1.036 pruebas, success.
- Área 2→3 #46520880070: Área 2 587/587, Área 3 1.036/1.036, integración 15/15, success.
- Global #46520880010: Área 1 710/710, Área 2 587/587, Área 3 1.036/1.036, E2E 21/21, success.
- Esta es la validación del commit funcional; los commits posteriores de otras áreas requieren sus propias ejecuciones.


## Validación CI del DTO versionado

- Área 3 #46526743950: success; typecheck/build y 1.046/1.046 pruebas.
- Área 2→3 #46526743886: success; 15/15 pruebas de integración.
- Global #46526743912: success; Área 3 1.046/1.046 y E2E 21/21.
- La primera ejecución encontró dos expectativas incorrectas de tests (DTO vacío construido como válido y formato numérico del límite). Se corrigieron en `a3afba2b`; las tres puertas se repitieron y aprobaron.
- La validación confirma el contrato consumidor, no la existencia de un productor automático de Área 2.
