# Adaptador de hallazgos: subtramas y cabos narrativos

**Versión:** 0.1.0

## Objetivo y API
Conecta `auditNarrativeSubplots` con el contrato editorial común mediante `adaptNarrativeSubplotReportToEditorialFindings({ auditId, snapshot, report })`. Consume las trayectorias y señales ya anotadas; no descubre hilos a partir del texto.

## Correspondencias
- `thread-paused-at-document-end` → `plot / open-thread`, informativo.
- `thread-explicitly-abandoned` → `plot / open-thread`, informativo.
- `thread-resumed-after-resolution` → `continuity / plot-coherence`, moderado.
- `thread-reopened-after-abandonment` → `continuity / plot-coherence`, moderado.

## Distinciones que deben conservarse
Una pausa no equivale a olvido. Un hilo pausado al final solo se señala si la fuente declaró cobertura completa del documento; aun así, puede continuar en otro volumen. Un abandono explícito refleja una anotación de origen, no una conclusión sobre intención. La reanudación después de resolución puede representar una secuela, un nuevo ciclo o una falsa resolución; la reanudación tras abandono puede ser deliberada o indicar una clasificación previa imprecisa.

Los estados `intentionally-open` y `unknown` no se convierten por sí mismos en advertencias. La ausencia de actividad en cobertura parcial no demuestra desaparición de la trama.

## Procedencia y evidencia
Se conservan `threadId`, `timelineId`, `threadKind`, identificadores de eventos y todos los fragmentos de evidencia. `createEditorialFinding` valida proyecto, documento, revisión, offsets UTF-16 y extractos exactos.

## Revisión e integración
Todos los resultados permanecen `candidate/unreviewed`; no ingresan como observaciones confirmadas a coherencia global. El adaptador no decide si una trama está olvidada, abandonada o artísticamente cerrada. La decisión editorial corresponde al usuario.

## Límites
La identificación, clasificación, cronología y cobertura de las líneas narrativas dependen de anotaciones upstream. La calidad de esta integración está condicionada por la calidad de esas anotaciones. No se modifica el manuscrito.
