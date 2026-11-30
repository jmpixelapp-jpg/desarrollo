# Adaptador de hallazgos: conflictos narrativos

**Versión:** 0.1.0

## Objetivo y API
Conecta `auditNarrativeConflicts` con el contrato editorial común mediante `adaptNarrativeConflictReportToEditorialFindings({ auditId, snapshot, report })`. No reimplementa la detección ni altera la auditoría de origen.

## Correspondencias
- `conflict-expected-development-not-observed` → `plot / plot-coherence`, moderado.
- `conflict-resolved-without-prior-development` → `structure / pacing`, moderado.
- `conflict-explicitly-abandoned` → `plot / open-thread`, informativo.
- `conflict-resumed-after-resolution` → `continuity / plot-coherence`, moderado.
- `conflict-stalled-across-events` → `structure / pacing`, menor.

## Criterios editoriales
Las cinco correspondencias son señales para revisión, no diagnósticos definitivos. Un conflicto abandonado puede ser una decisión deliberada; una pausa o estancamiento puede responder al ritmo, al género o a una estructura de múltiples líneas; una resolución seguida de desarrollo puede reflejar una falsa resolución, un nuevo ciclo o una anotación imprecisa. El adaptador no decide entre esas posibilidades.

## Procedencia y evidencia
Se preservan conflicto, cronología, papel narrativo, identificadores de eventos, métrica disponible y todas las evidencias. `createEditorialFinding` comprueba proyecto, documento, revisión, offsets UTF-16 y extractos exactos.

## Estado de revisión e integración
Todos los hallazgos permanecen `candidate/unreviewed`; el adaptador de coherencia global excluye candidatos hasta que exista validación explícita. La auditoría fuente depende de conflictos y expectativas anotados previamente: no descubre conflictos del texto ni juzga si un arco satisface artísticamente al lector.
