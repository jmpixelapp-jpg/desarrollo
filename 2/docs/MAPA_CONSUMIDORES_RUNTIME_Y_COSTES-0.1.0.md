# Mapa de consumidores runtime y métricas observadas — 0.1.0

**Área:** 2 — Inteligencia narrativa  
**Paquete:** 0.12.18 · **Registro:** 0.3.0 · **Contrato común:** 1.0.0  
**Fecha:** 2026-11-30

## Alcance

Esta auditoría complementa el inventario estático inicial de REGISTRO_EXTRACTORES_Y_DEPENDENCIAS-0.12.2. Distingue registro, handler incorporado, función del host, proveedor directo y consumidor de artefactos. Exportar una función no equivale a conectarla al planificador.

getNarrativeRuntimeConsumerMap() presenta el wiring actual a partir del registro y de los IDs devueltos por las APIs de handlers. summarizeNarrativeExecutionCosts() agrega métricas producidas por executeNarrativeExecutionPlan(); no estima costes de módulos ausentes en los runs recibidos.

## Resumen de wiring

El registro 0.3.0 contiene 14 módulos: diez extractores y cuatro adaptadores. Trece tienen handler incorporado. El único módulo sin handler incorporado es domain-extraction-audit; es host-injected porque existe createNarrativeDomainExtractionAuditHandler(audit) y el caller debe aportar la función real y reconfirmar su dependencia externa.

| Ruta | Elementos | Significado |
|---|---|---|
| Runner incorporado | 13 IDs de BUILT_IN_MODULE_IDS | Se entregan explícitamente a executeNarrativeExecutionPlan mediante getBuiltInNarrativeHandlers |
| Runner con función host | domain-extraction-audit | La factoría existe; el callback y su dependencia externa los aporta el anfitrión |
| Proveedor + módulo registrado | narrative-entity-recurrence, narrative-assertion-recurrence, narrative-object-event-mentions | Los tres productores también tienen handler DAG; el de objetos consume catálogo, léxico y marcadores contextuales versionados y produce solo candidatos |
| Proveedor sin etapa DAG | narrative-object-event-review, narrative-action-relations | La revisión explícita y el modelo agente–acción–objeto permanecen fuera del DAG; todavía requieren contratos de decisión/artefactos y pruebas de ejecución propias |
| Adaptador host fuera del DAG | dialogue-participant-resolution | Entrega narrative.dialogue-participant-assignments, consumido por pronoun-antecedents |

## Dependencias de implementación frente a consumidores de artefactos

El mapa muestra por separado implementationDependencies, executionPrerequisites y producedArtifacts/requiredArtifacts. Una importación o helper reutilizado durante una llamada no constituye una etapa DAG.

- descriptive-mentions, reviewed-descriptive-references, pronoun-antecedents, relative-clause-candidates, shared-subject-candidates y verbal-ellipsis-candidates declaran entity-mentions como implementationDependency.
- Ningún módulo registrado declara narrative.entity-mention-candidates como requiredArtifact. Por tanto, entity-mentions no tiene actualmente un consumidor de su artefacto de salida en el registro; sus helpers se reutilizan por importación y no mediante una arista entre etapas.
- canonical-document-adapter, canonical-book-adapter y canonical-epub-import-adapter producen narrative.document-snapshot-set, requerido por los extractores y el adaptador de auditoría.
- Los artefactos requeridos sin productor registrado, como narrative.entity-catalog, siguen siendo responsabilidad del caller/host.

## APIs públicas fuera del registro

- object-event-mentions es una etapa registrada y tiene handler incorporado. Sus cuatro entradas son snapshot documental y tres artefactos de proyecto con contratos 1.0.0: catálogo de objetos, léxico de acciones y marcadores contextuales. Produce narrative.object-event-mention-discoveries, particionado por documentId/revision.
- La etapa conserva cada finding como review-required o ambiguous; jamás produce un evento supported. El presupuesto candidates es acumulado en toda la invocación documental y, si cualquier documento se trunca o queda sin procesar, el handler devuelve partial sin propagar un lote incompleto.
- narrative-object-event-review vuelve a ejecutar el descubrimiento sobre el snapshot exacto y aplica únicamente decisiones explícitas. Permanece provider-only; la operación devuelve el lote validado junto al estado del descubrimiento y sus advertencias/omisiones.
- narrative-action-relations y la API discoverNarrativeActionRelationCandidates también siguen fuera del registro/DAG. La revisión y la composición agente–acción–objeto no se convierten en handlers por el solo hecho de que sus APIs estén exportadas.
- narrative-object-events publica validateNarrativeObjectEventBatch: validador de contrato, no extractor.
- La presencia de estos símbolos en la API pública no implica ejecución automática dentro de un plan.

## Adaptadores host fuera del DAG

dialogue-participant-resolution sigue usando invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact con función productora inyectada. Produce narrative.dialogue-participant-assignments, consumido por pronoun-antecedents. El adaptador valida y proyecta la salida, pero no autentica por sí mismo al productor upstream.

## Medición de costes

Cada NarrativeStageExecutionResult contiene durationMs, inputArtifactCount, inputPayloadUtf16Units, validatedOutputArtifactCount, validatedOutputPayloadUtf16Units y status. El agregador calcula invocaciones, duración total/media/máxima, artefactos, unidades UTF-16 y recuento por estado. Se limita a 10.000 ejecuciones y 100.000 etapas; rechaza tiempos negativos/no finitos, estados desconocidos y contadores negativos/no enteros.

**No se han medido libros reales en esta entrega.** Las cifras de tests son fixtures deterministas y no benchmarks. defaultBudgets/maximumBudgets son límites configurados, no tiempos observados. Para costes reales deben suministrarse resultados del runner de libros representativos, perfiles/versiones controlados y medidas por módulo/idioma/variante/longitud.

## Brechas y siguiente trabajo

1. Definir un artefacto versionado de decisiones humanas y prerequisitos para incorporar narrative-object-event-review al DAG; después modelar por separado las entradas/salidas de narrative-action-relations, manteniendo abstención semántica.
2. Decidir si dialogue-participant-resolution debe convertirse en módulo registrado o permanecer como adaptador host.
3. Conectar el callback real de auditoría de dominio y atestiguar procedencia de evidencia de los nueve dominios.
4. Ejecutar libros reales y guardar mediciones observadas; calcular percentiles y registrar corpus/configuración.
5. Separar rendimiento de calidad lingüística: precisión, recall, calibración y abstención requieren corpus anotado independiente.

## Validación

El mapa y el agregador quedan validados en el commit 52287d8f01bd72c546ffc686b85db8071145d1fc. CI Área 2→3 [#46490331518](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46490331518): typecheck/build, Área 2 534/534, Área 3 941/941 e integración 15/15 aprobados. CI global 1→2→3 [#46490331209](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46490331209): typecheck/build de las tres áreas, Área 1 583/583, Área 2 534/534, Área 3 941/941 e integración global 21/21 aprobados. Los tiempos numéricos de tests son fixtures, no datos reales de producción.

La auditoría funcional del wiring se considera validada; la medición empírica de costes con libros reales sigue pendiente.


## Revisión explícita de eventos de objetos — validación 0.12.17

El recorrido public provider-only se validó sobre el commit 9c19457cd72d641737185aff89c3737ce9aee644. Área 2→3 [#46493323249](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46493323249): typecheck/build, Área 2 539/539, Área 3 956/956 e integración 15/15, success. Matriz global [#46493323529](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46493323529): typecheck/build de las tres áreas, Área 1 586/586, Área 2 539/539, Área 3 956/956 e integración 21/21, success.


## Etapa DAG de menciones objeto–acción — paquete 0.12.18

**ID de módulo:** object-event-mentions · **Operación:** narrative-object-event-mentions · **Handler:** incorporado (primera parte).

Entradas obligatorias (scope project salvo snapshot):
- narrative.document-snapshot-set — documentos exactos del plan, scope documents.
- narrative.object-catalog — {contractVersion:"1.0.0", objects:[{projectId,id,canonicalName,aliases?}]}.
- narrative.object-action-lexicon — {contractVersion:"1.0.0", entries:[{phrase,eventKind}]}.
- narrative.object-event-context-markers — {contractVersion:"1.0.0", markers:[{phrase,kind}]}.

Salida (scope documents):
- narrative.object-event-mention-discoveries — {contractVersion:"1.0.0", documents:[{documentId,revision,discovery}]}.

El handler valida versiones, claves, IDs, proyecto, listas densas y presupuestos; el productor vuelve a validar el contenido del catálogo, léxico y marcadores. El límite candidates se comparte entre documentos de una invocación. Si algún documento informa partial o el presupuesto se agota antes de procesar el resto, no se publica el artefacto del lote: la etapa queda partial con warnings y omissions.

El módulo es candidate-only. No registra decisiones humanas, no crea NarrativeObjectEventBatch, no confirma hechos y no infiere agente, posesión, cronología o causalidad. narrative-object-event-review permanece provider-only hasta definir un artefacto de decisiones versionado y su política de revisión en el runner. narrative-action-relations también permanece fuera del DAG.

El contrato común permanece en 1.0.0; el registro conserva la versión de esquema 0.3.0 porque se añade un descriptor sin alterar el esquema del descriptor.


**Versionado de la etapa:** paquete/adaptador 0.12.18 · conjunto de handlers 0.4.0 · registro 0.3.0 · contrato compartido 1.0.0.


## Validación CI del DAG objeto–acción — 0.12.18

Sobre el commit cc7018cfb42b48c1d11c37a054d12386d660fe96:
- Área 2→3 [#46497628552](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46497628552), success: typecheck/build, Área 2 546/546, Área 3 980/980, E2E 15/15.
- Matriz global 1→2→3 [#46497627867](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46497627867), success: typecheck/build, Área 1 596/596, Área 2 546/546, Área 3 980/980, E2E 21/21.
