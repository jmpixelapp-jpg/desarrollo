# Adaptador de hallazgos: propagación de consecuencias entre personajes

**Versión:** 0.1.1

## Objetivo
Conectar el resultado de `auditCharacterConsequencePropagation` con el contrato común `EngineFinding<EditorialFindingValue>` sin alterar el algoritmo especializado ni duplicar sus reglas.

## Función pública
`adaptCharacterConsequenceReportToEditorialFindings({ auditId, snapshot, report })`

Devuelve:
- `findings`: hallazgos editoriales normalizados.
- `convertedSignalCount`: señales convertidas.
- `skippedSignalCount`: señales no convertibles o sin evidencia.
- `limitations`: límites de interpretación.

## Política de validación humana
Todas las conversiones reciben `status: "candidate"` y `reviewState: "unreviewed"`. No se elevan automáticamente a `supported`, no se crean relaciones de contradicción y no se incorporan como observaciones globales confirmadas. El flujo posterior puede conservarlas en una cola de revisión; solo una decisión explícita puede validarlas o descartarlas.

## Correspondencia
- Progenitor estrictamente posterior → `continuity / temporal-continuity` con prioridad major.
- Progenitor y derivado empatados → `continuity / temporal-continuity` con prioridad info; el orden no está establecido y no se afirma una inversión.
- Identidad intermedia incompatible o autoimpacto → `continuity / character-continuity`.
- Progenitor ausente o ciclo → `plot / causality`.
- Efecto no clasificado o propagación terminal → `plot / other`.

La severidad es una prioridad de revisión, no una probabilidad ni un veredicto. Los autoimpactos se clasifican como informativos porque pueden representar un cambio interno del personaje.

## Evidencia y procedencia
Cada hallazgo conserva evidencia original, IDs de impactos y personajes en su descripción de impacto, identificador de auditoría en el ID y nombre/versión del adaptador en `extractor`. `createEditorialFinding` valida cada fragmento contra el snapshot exacto y congela el resultado.

## Límites
El adaptador no reinterpreta el manuscrito, no infiere causalidad, no inventa personajes ni orden temporal, no corrige texto y no modifica la auditoría fuente. La integración upstream que alimente los impactos sigue siendo una tarea independiente.

