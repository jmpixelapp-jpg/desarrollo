# Adaptador de hallazgos: repercusiones entre líneas narrativas

**Versión:** 0.1.1

## Objetivo
Conectar las señales de `auditNarrativeThreadImpacts` con el contrato común `EngineFinding<EditorialFindingValue>`, reutilizando la taxonomía y la validación de evidencia existentes.

## API
`adaptNarrativeThreadImpactReportToEditorialFindings({ auditId, snapshot, report })`

Devuelve hallazgos, recuentos de señales convertidas/omitidas y limitaciones. Conserva los identificadores de líneas, eventos, vínculos y personajes en la descripción del impacto; conserva todas las evidencias originales.

## Correspondencias
- Evento referenciado desconocido → `plot / causality`.
- Discrepancia de pertenencia a una trama o vínculo no transversal → `continuity / plot-coherence` o `plot / plot-coherence`.
- Líneas temporales incompatibles y origen estrictamente posterior → `continuity / temporal-continuity` con prioridad major.
- Origen y destino empatados en `chronologyOrder` → `continuity / temporal-continuity` con prioridad info; no se presupone precedencia ni inversión.
- Vínculo o repercusión sin clasificar → `plot / other`.
- Ausencia de personaje afectado → `plot / missing-information`, informativo.
- Evento sin enlace transversal registrado → `plot / open-thread`, informativo.

## Seguridad editorial
Todos los resultados son `candidate/unreviewed`. En particular, la falta de un enlace o de un personaje afectado en los datos suministrados no se interpreta como prueba de que la trama esté abandonada, carezca de consecuencias o tenga un defecto. Los candidatos no pasan al informe de coherencia global, que exige estados `supported` o `ambiguous`.

## Evidencia y límites
Cada evidencia se valida mediante `createEditorialFinding` contra proyecto, documento, revisión, offsets UTF-16 y fragmento exacto. El adaptador no descubre eventos, no crea vínculos, no demuestra causalidad y no modifica el manuscrito. La calidad de las anotaciones de origen sigue siendo responsabilidad del productor upstream y de la revisión humana.

