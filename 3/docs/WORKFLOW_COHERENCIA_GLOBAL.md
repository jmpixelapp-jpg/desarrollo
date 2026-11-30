# Operación de coherencia narrativa global

**Operación:** `narrative-global-coherence-audit`  
**Auditor reutilizado:** `auditNarrativeGlobalCoherence`  
**Módulo:** `src/narrative-global-coherence-audit.ts`

## Propósito

Consolidar observaciones producidas por auditorías distintas y conectar sus relaciones explícitas. La operación permite agrupar observaciones en clusters y señalar contradicciones anotadas, dependencias temporalmente sospechosas, vínculos sin clasificar y referencias a observaciones inexistentes.

No vuelve a analizar el manuscrito, no crea relaciones por similitud y no deduce contradicciones por su cuenta. Una señal de contradicción requiere un enlace explícito `relation: "contradicts"` entre dos observaciones `supported`.

## Entrada del handler

El anfitrión invoca la operación con un único snapshot resuelto y estas opciones obligatorias:

- `options.observations`: lista de `NarrativeGlobalCoherenceObservationInput`.
- `options.links`: lista de `NarrativeGlobalCoherenceLinkInput`.

Cada observación incluye IDs de observación/auditoría, dominio, clasificación, severidad, estado, IDs de sujetos, evidencia y, cuando existan, línea temporal y orden cronológico. Cada enlace incluye IDs de origen/destino, relación, estado y evidencia.

La operación valida todas las evidencias contra el proyecto, documento, revisión y texto del snapshot exacto. Los offsets son UTF-16 y no pueden dividir un par sustituto Unicode.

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

La operación ya está reconocida por el dispatcher, pero esta entrega conecta su handler integrado de snapshot. No se declara que Carpeta 2 entregue automáticamente observaciones globales o enlaces tipados: el anfitrión debe suministrarlos explícitamente. No se modificó ninguna otra carpeta.

## Pruebas

Se cubren: contradicción explícita entre auditorías, exclusión de una observación ambigua con parcialidad, y rechazo de opciones incompletas. Las evidencias de la salida se comprueban contra el snapshot del test.


## Validación CI

Commit funcional `9efa7484b3b171b74f6f32acd687d78e280ac021`:
- Área 3 #46520879992: typecheck/build y 1.036/1.036 pruebas, success.
- Área 2→3 #46520880070: Área 2 587/587, Área 3 1.036/1.036, integración 15/15, success.
- Global #46520880010: Área 1 710/710, Área 2 587/587, Área 3 1.036/1.036, E2E 21/21, success.
- Esta es la validación del commit funcional; los commits posteriores de otras áreas requieren sus propias ejecuciones.
