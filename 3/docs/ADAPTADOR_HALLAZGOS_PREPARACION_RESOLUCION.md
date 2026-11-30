# Adaptador de hallazgos: preparación y resolución narrativa

**Versión:** 0.2.0

## Objetivo y API
Conecta `auditNarrativePreparation` con el contrato editorial común mediante `adaptNarrativePreparationReportToEditorialFindings({ auditId, snapshot, report })`. Consume exclusivamente señales ya anotadas por la auditoría fuente.

## Correspondencias
- `payoff-marked-without-preparation` → `plot / plot-coherence`, mayor.
- `payoff-precedes-linked-setup` → `continuity / temporal-continuity`, informativo.
- `setup-awaiting-payoff` → `plot / open-thread`, informativo.
- `payoff-only-partially-resolves-setup` → `plot / plot-coherence`, menor.

## Interpretación prudente
Una revelación marcada como no preparada puede contener indicios sutiles, simbólicos o distribuidos que la anotación no capturó. Un payoff anterior a su setup puede corresponder a flashback, anticipación o narración no lineal. Un setup pendiente puede ser un misterio deliberadamente abierto o continuar en otro volumen. Una resolución parcial puede ser satisfactoria o intencionalmente incompleta. Ninguna señal decide estas cuestiones.

La auditoría fuente no emite por sí sola señal por sorpresa intencional, preparación desconocida, ni estados ongoing/intentionally-open. El adaptador tampoco los convierte en advertencias.

## Procedencia, evidencia y estado
Conserva threadId, beatIds y todos los fragmentos de evidencia. `createEditorialFinding` valida proyecto, documento, revisión, offsets UTF-16 y extractos exactos. Todos los resultados permanecen `candidate/unreviewed`; no ingresan como observaciones confirmadas a coherencia global.

## Límites
La identificación de setups, payoffs, sus relaciones y sus valoraciones procede de anotaciones previas. El adaptador no descubre promesas ni prepara una revelación, no juzga mérito artístico, no deduce causalidad y no modifica el manuscrito. La cobertura y la calidad de la anotación condicionan la interpretación.


## Enlace a un setup de otro hilo

La señal `payoff-linked-setup-outside-thread` se convierte en un hallazgo candidato informativo de continuidad temporal (`domain=continuity`, `category=temporal-continuity`, `severity=info`). El hallazgo conserva la evidencia de ambos beats y sus identificadores; no fusiona hilos ni reasigna el setup. La señal requiere revisión editorial porque puede tratarse de una referencia mal anotada o de una estructura narrativa que la fuente debe modelar explícitamente.
