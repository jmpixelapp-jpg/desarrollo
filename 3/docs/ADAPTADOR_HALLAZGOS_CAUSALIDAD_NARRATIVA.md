# Adaptador de hallazgos: causalidad narrativa

**Versión:** 0.1.0

## Objetivo
Conectar las señales de `auditNarrativeCausality` con el contrato común `EngineFinding<EditorialFindingValue>` sin modificar la auditoría causal ni duplicar su taxonomía.

## API
`adaptNarrativeCausalityReportToEditorialFindings({ auditId, snapshot, report })`

Produce hallazgos editoriales y recuentos de señales convertidas/omitidas. Conserva IDs de eventos, ID del vínculo, relación anotada y todas las evidencias del evento y del vínculo.

## Correspondencias
- Evento marcado `no-cause-identified` bajo cobertura completa, sin vínculo causal entrante → `plot / causality`.
- Vínculo que apunta hacia delante en el tiempo → `continuity / temporal-continuity`.
- Vínculo desconocido o evento con causa identificada sin vínculo causal entrante → `plot / causality`.

## Separación entre correlación y causalidad
La auditoría fuente cuenta `correlates-with` separadamente y no lo incorpora al conjunto de causas. El adaptador convierte únicamente las señales ya emitidas por esa auditoría. No genera un hallazgo por una correlación aislada ni cambia la relación original.

## Seguridad editorial
Todos los resultados son `candidate/unreviewed`. Una señal no es un defecto confirmado ni una conclusión causal. La cobertura completa depende de la declaración de la fuente; una cobertura parcial no permite afirmar ausencia de causa. El flujo global no recibe candidatos como observaciones confirmadas.

## Evidencia y límites
Cada fragmento original se valida contra proyecto, documento, revisión, offsets UTF-16 y texto exacto mediante `createEditorialFinding`. Los vínculos y la cronología proceden de anotaciones previas; el adaptador no descubre causas del lenguaje, no decide plausibilidad, no modifica el manuscrito y requiere revisión humana.
