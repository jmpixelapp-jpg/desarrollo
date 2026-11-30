# Mapa de consumidores runtime y métricas observadas — 0.1.0

**Área:** 2 — Inteligencia narrativa  
**Paquete:** 0.12.16 · **Registro:** 0.3.0 · **Contrato común:** 1.0.0  
**Fecha:** 2026-11-30

## Alcance

Esta auditoría complementa el inventario estático inicial de REGISTRO_EXTRACTORES_Y_DEPENDENCIAS-0.12.2. Distingue registro, handler incorporado, función del host, proveedor directo y consumidor de artefactos. Exportar una función no equivale a conectarla al planificador.

getNarrativeRuntimeConsumerMap() presenta el wiring actual a partir del registro y de los IDs devueltos por las APIs de handlers. summarizeNarrativeExecutionCosts() agrega métricas producidas por executeNarrativeExecutionPlan(); no estima costes de módulos ausentes en los runs recibidos.

## Resumen de wiring

El registro 0.3.0 contiene 13 módulos: nueve extractores y cuatro adaptadores. Doce tienen handler incorporado. El único módulo sin handler incorporado es domain-extraction-audit; es host-injected porque existe createNarrativeDomainExtractionAuditHandler(audit) y el caller debe aportar la función real y reconfirmar su dependencia externa.

| Ruta | Elementos | Significado |
|---|---|---|
| Runner incorporado | 12 IDs de BUILT_IN_MODULE_IDS | Se entregan explícitamente a executeNarrativeExecutionPlan mediante getBuiltInNarrativeHandlers |
| Runner con función host | domain-extraction-audit | La factoría existe; el callback y su dependencia externa los aporta el anfitrión |
| Proveedor + módulo registrado | narrative-entity-recurrence, narrative-assertion-recurrence | Wrappers sobre entity-mentions y assertion-recurrence; ambos productores también tienen handler DAG |
| Proveedor sin etapa DAG | narrative-object-event-mentions, narrative-object-event-review, narrative-action-relations | Descubrimiento/revisión de eventos de objetos y relaciones candidatas; no tienen módulo/handler DAG propio |
| Adaptador host fuera del DAG | dialogue-participant-resolution | Entrega narrative.dialogue-participant-assignments, consumido por pronoun-antecedents |

## Dependencias de implementación frente a consumidores de artefactos

El mapa muestra por separado implementationDependencies, executionPrerequisites y producedArtifacts/requiredArtifacts. Una importación o helper reutilizado durante una llamada no constituye una etapa DAG.

- descriptive-mentions, reviewed-descriptive-references, pronoun-antecedents, relative-clause-candidates, shared-subject-candidates y verbal-ellipsis-candidates declaran entity-mentions como implementationDependency.
- Ningún módulo registrado declara narrative.entity-mention-candidates como requiredArtifact. Por tanto, entity-mentions no tiene actualmente un consumidor de su artefacto de salida en el registro; sus helpers se reutilizan por importación y no mediante una arista entre etapas.
- canonical-document-adapter, canonical-book-adapter y canonical-epub-import-adapter producen narrative.document-snapshot-set, requerido por los extractores y el adaptador de auditoría.
- Los artefactos requeridos sin productor registrado, como narrative.entity-catalog, siguen siendo responsabilidad del caller/host.

## APIs públicas fuera del registro

- narrative-object-event-mentions publica descubrimiento léxico y revisión explícita. Se invoca mediante el proveedor y también se exporta para llamada directa, pero no tiene ID/handler DAG.
- narrative-action-relation-candidates combina el descubrimiento objeto–acción con shared-subject-candidates cuando coinciden exactamente los spans del predicado. La operación narrative-action-relations ya está expuesta en provideNarrativeKnowledge y exige catálogos explícitos; permanece fuera del registro/DAG y sus salidas son candidatas.
- narrative-object-events publica validateNarrativeObjectEventBatch: validador de contrato, no extractor.
- La presencia de estos símbolos en la API pública no implica ejecución automática dentro de un plan.

## Adaptadores host fuera del DAG

dialogue-participant-resolution sigue usando invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact con función productora inyectada. Produce narrative.dialogue-participant-assignments, consumido por pronoun-antecedents. El adaptador valida y proyecta la salida, pero no autentica por sí mismo al productor upstream.

## Medición de costes

Cada NarrativeStageExecutionResult contiene durationMs, inputArtifactCount, inputPayloadUtf16Units, validatedOutputArtifactCount, validatedOutputPayloadUtf16Units y status. El agregador calcula invocaciones, duración total/media/máxima, artefactos, unidades UTF-16 y recuento por estado. Se limita a 10.000 ejecuciones y 100.000 etapas; rechaza tiempos negativos/no finitos, estados desconocidos y contadores negativos/no enteros.

**No se han medido libros reales en esta entrega.** Las cifras de tests son fixtures deterministas y no benchmarks. defaultBudgets/maximumBudgets son límites configurados, no tiempos observados. Para costes reales deben suministrarse resultados del runner de libros representativos, perfiles/versiones controlados y medidas por módulo/idioma/variante/longitud.

## Brechas y siguiente trabajo

1. Definir artefactos versionados y prerequisitos antes de registrar narrative-object-event-mentions, narrative-object-event-review y narrative-action-relations en el DAG; mantener revisión explícita y abstención semántica.
2. Decidir si dialogue-participant-resolution debe convertirse en módulo registrado o permanecer como adaptador host.
3. Conectar el callback real de auditoría de dominio y atestiguar procedencia de evidencia de los nueve dominios.
4. Ejecutar libros reales y guardar mediciones observadas; calcular percentiles y registrar corpus/configuración.
5. Separar rendimiento de calidad lingüística: precisión, recall, calibración y abstención requieren corpus anotado independiente.

## Validación

El mapa y el agregador quedan validados en el commit 52287d8f01bd72c546ffc686b85db8071145d1fc. CI Área 2→3 [#46490331518](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46490331518): typecheck/build, Área 2 534/534, Área 3 941/941 e integración 15/15 aprobados. CI global 1→2→3 [#46490331209](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46490331209): typecheck/build de las tres áreas, Área 1 583/583, Área 2 534/534, Área 3 941/941 e integración global 21/21 aprobados. Los tiempos numéricos de tests son fixtures, no datos reales de producción.

La auditoría funcional del wiring se considera validada; la medición empírica de costes con libros reales sigue pendiente.


## Revisión explícita de eventos de objetos — validación 0.12.17

El recorrido public provider-only se validó sobre el commit 9c19457cd72d641737185aff89c3737ce9aee644. Área 2→3 [#46493323249](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46493323249): typecheck/build, Área 2 539/539, Área 3 956/956 e integración 15/15, success. Matriz global [#46493323529](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46493323529): typecheck/build de las tres áreas, Área 1 586/586, Área 2 539/539, Área 3 956/956 e integración 21/21, success.
