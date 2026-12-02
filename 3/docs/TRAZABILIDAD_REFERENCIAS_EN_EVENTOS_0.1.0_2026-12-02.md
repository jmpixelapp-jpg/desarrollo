# Trazabilidad de referencias interdocumentales en acontecimientos

Versión 0.1.0 — 2026-12-02 — COMPRENSIÓN-30

## Objetivo
Conectar variaciones de relaciones entre entidades y ciclos estructurales interdocumentales con los nodos de acontecimientos e impactos ya consolidados por el contexto de storyline.

## API
Módulo: `src/narrative-cross-document-event-trace.ts`

Función:
`traceNarrativeReferenceRelationsAcrossEvents({ storyline, relationComparison, cycleAudit })`

Los tres informes deben compartir versión compatible y `projectId`.

## Funcionamiento
- Toma cada pareja de entidades de la comparación interdocumental.
- Busca coincidencias exactas de sus IDs en `cooccurringEntityIds` de acontecimientos y en los extremos source/target de impactos.
- Conserva IDs de eventos, evidencias, impactos y dirección anotada de cada extremo.
- Identifica eventos donde ambos extremos aparecen asociados al mismo nodo, sin concluir que exista relación semántica entre ellos.
- Conecta los ciclos estructurales con eventos asociados a cualquiera de sus entidades.

## Estados
- `cross-document-context-linked-review-required`
- `no-event-context-found`
- `structural-cycle-with-event-context-review-required`
- `structural-cycle-without-event-context`

## Límites
La coincidencia exacta de IDs no valida identidad real. La coaparición no determina roles semánticos. Los impactos no prueban causalidad del evento. Un evento compartido no demuestra una relación entre sus entidades. No se infiere cronología, correferencia, causalidad ni ausencia textual a partir de datos no presentes.

## Pruebas
Se añadieron 8 grupos con fixtures sintéticos originales: enlace por ID exacto, evento compartido, direcciones source/target, evidencia de ciclos, ausencia de contexto, discrepancia de proyecto, impacto hacia evento inexistente e inmutabilidad. No se han ejecutado.
