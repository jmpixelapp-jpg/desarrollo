# Mapa de consumidores runtime y métricas observadas — 0.1.0

**Área:** 2 — Inteligencia narrativa  
**Paquete:** 0.12.23 · **Handlers:** 0.9.0 · **Registro:** 0.4.0 · **Contrato común:** 1.0.0  
**Fecha:** 2026-11-30

## Alcance

Esta auditoría complementa el inventario estático inicial de REGISTRO_EXTRACTORES_Y_DEPENDENCIAS-0.12.2. Distingue registro, handler incorporado, función del host, proveedor directo y consumidor de artefactos. Exportar una función no equivale a conectarla al planificador.

getNarrativeRuntimeConsumerMap() presenta el wiring actual a partir del registro y de los IDs devueltos por las APIs de handlers. summarizeNarrativeExecutionCosts() agrega métricas producidas por executeNarrativeExecutionPlan(); no estima costes de módulos ausentes en los runs recibidos.

## Resumen de wiring

El registro 0.4.0 contiene 19 módulos. Dieciocho disponen de handler incorporado y uno, domain-extraction-audit, requiere la función host inyectada. El único módulo sin handler incorporado es domain-extraction-audit; es host-injected porque existe createNarrativeDomainExtractionAuditHandler(audit) y el caller debe aportar la función real y reconfirmar su dependencia externa.

| Ruta | Elementos | Significado |
|---|---|---|
| Runner incorporado | 18 IDs de BUILT_IN_MODULE_IDS | Se entregan explícitamente a executeNarrativeExecutionPlan mediante getBuiltInNarrativeHandlers |
| Runner con función host | domain-extraction-audit | La factoría existe; el callback y su dependencia externa los aporta el anfitrión |
| Proveedor + módulo registrado | narrative-entity-recurrence, narrative-assertion-recurrence, narrative-object-event-mentions, narrative-object-event-review, narrative-action-relations, action-relation-graph-projection, action-relation-graph-aggregation | Descubrimiento, revisión, proyección y agregación de relaciones tienen módulos/handlers DAG; las etapas encadenadas consumen sus artefactos de la misma ejecución |
| Proveedor sin etapa DAG | (ninguna de estas siete operaciones) | Todas las operaciones listadas tienen una etapa registrada y handler incorporado |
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
- narrative-object-event-review es el módulo registrado object-event-review. Su ejecuciónPrerequisite es object-event-mentions y consume el artefacto de descubrimiento que ese módulo produjo durante la misma ejecución; no acepta un discovery aportado por el caller.
- La revisión recibe narrative.object-event-review-decisions (contrato 1.0.0), con reviewId, reviewerId, reviewedAt y decisiones por documento/revisión. Produce narrative.object-event-reviews (contrato 1.0.0) con el lote validado, decisiones, pendientes y rechazados.
- El runner rechaza IDs de candidato desconocidos/duplicados, revisiones obsoletas, timestamps malformados, candidatos ambiguos y roles incompletos para transferencia/movimiento. Una lista vacía deja candidatos pendientes. El presupuesto acumulado de decisiones o un descubrimiento parcial suprime el artefacto final.
- reviewerId y reviewedAt son metadatos declarados por el caller; el paquete no autentica al usuario/revisor ni puede probar que la decisión proceda de una interfaz humana confiable.
- `action-relation-candidates` registra `narrative-action-relations`. Consume `narrative.object-event-mention-discoveries` y `narrative.shared-subject-discoveries`, ambos producidos durante la misma ejecución por `object-event-mentions` y `shared-subject-candidates`.
- narrative-object-events publica validateNarrativeObjectEventBatch: validador de contrato, no extractor.
- La presencia de estos símbolos en la API pública no implica ejecución automática dentro de un plan.

## Adaptadores host fuera del DAG

dialogue-participant-resolution sigue usando invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact con función productora inyectada. Produce narrative.dialogue-participant-assignments, consumido por pronoun-antecedents. El adaptador valida y proyecta la salida, pero no autentica por sí mismo al productor upstream.

## Medición de costes

Cada NarrativeStageExecutionResult contiene durationMs, inputArtifactCount, inputPayloadUtf16Units, validatedOutputArtifactCount, validatedOutputPayloadUtf16Units y status. El agregador calcula invocaciones, duración total/media/máxima, artefactos, unidades UTF-16 y recuento por estado. Se limita a 10.000 ejecuciones y 100.000 etapas; rechaza tiempos negativos/no finitos, estados desconocidos y contadores negativos/no enteros.

**No se han medido libros reales en esta entrega.** Las cifras de tests son fixtures deterministas y no benchmarks. defaultBudgets/maximumBudgets son límites configurados, no tiempos observados. Para costes reales deben suministrarse resultados del runner de libros representativos, perfiles/versiones controlados y medidas por módulo/idioma/variante/longitud.

## Brechas y siguiente trabajo

1. Ampliar el modelo de relación a agentes múltiples, objetos y verbos coordinados solo con evidencias explícitas y reglas revisables; evaluar antes de añadir nuevos tipos de vínculo.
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


## Revisión explícita de eventos de objetos en el DAG — paquete 0.12.19

**Módulo:** object-event-review · **Handler set:** 0.5.0 · **Registro:** 0.3.0.

- **Prerequisito obligatorio:** object-event-mentions. El planificador lo añade al cierre de dependencias y el handler comprueba que narrative.object-event-mention-discoveries tenga producedBy=object-event-mentions; un artefacto de descubrimientos inicial del caller no se acepta como prueba de descubrimiento de esta ejecución.
- **Entrada de decisión:** narrative.object-event-review-decisions, scope documents, contrato 1.0.0. Tiene reviewId, reviewerId, reviewedAt y una fila por cada documentId/revision con decisions, incluso cuando la lista está vacía.
- **Salida:** narrative.object-event-reviews, scope documents, contrato 1.0.0. Conserva metadatos de revisión, decisiones, resumen por documento y NarrativeObjectEventBatch 0.1.0.
- **Puerta semántica:** solo review-required puede pasar a supported cuando existe decisión confirmed, timelineId y chronologyOrder explícitos. ambiguous permanece bloqueado; transferred/moved exigen ambos extremos. rejected y pending nunca se cuentan como supported.
- **Atomicidad:** si el descubrimiento es partial o se supera el presupuesto de decisiones, no se publica el artefacto de revisión.
- **Confianza:** reviewerId/reviewedAt proceden del caller y son caller-attested; no hay autenticación de identidad ni firma de decisiones. Para garantizar revisor humano se requerirá una capacidad de host y procedencia verificable.
- **Límite lingüístico:** los candidatos continúan basados en coocurrencia léxica configurada. Esta etapa no demuestra análisis sintáctico, precisión/recobrado ni cobertura de 30 idiomas.


## Validación CI de revisión objeto–acción — 0.12.19

Commit validado: `2ad18ba135ade7e0e4ae2e5b4e5764d5ecca4fa4`.
- Área 2→3 [#46501149709](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46501149709), success: typecheck/build, Área 2 555/555, Área 3 1004/1004, E2E 15/15.
- Matriz global 1→2→3 [#46501149828](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46501149828), success: typecheck/build, Área 1 631/631, Área 2 555/555, Área 3 1004/1004, E2E 21/21.


## Etapa DAG de relaciones agente–acción–objeto — paquete 0.12.20

**Módulo:** `action-relation-candidates` · **Operación:** `narrative-action-relations` · **Handler set:** 0.6.0.

- `shared-subject-candidates` mantiene su artefacto histórico `narrative.shared-subject-candidates` y añade `narrative.shared-subject-discoveries`, contrato 1.0.0, con findings, estado, advertencias, omisiones y processedAnchors por documento/revisión.
- `action-relation-candidates` exige como prerequisitos `object-event-mentions` y `shared-subject-candidates`. El planificador enlaza automáticamente sus artefactos de salida.
- El handler comprueba `producedBy`, proyecto, cobertura documental y revisión. No acepta descubrimientos del caller como sustituto de los productores de esta ejecución.
- El productor une exclusivamente una propuesta objeto–acción y una propuesta de sujeto compartido cuando el tramo del predicado coincide exactamente y está contenido en la evidencia de la acción sobre objeto. Cada relación conserva `objectEventCandidateId` y `sharedSubjectFindingId`.
- La salida `narrative.action-relation-candidates` tiene contrato 1.0.0 por documento/revisión. Todos los resultados son `candidate` o `ambiguous`; nunca `supported`. Un agente cercano en otra oración no se atribuye.
- Presupuesto de relación: 1.000 por defecto, máximo 5.000 por ejecución, acumulado entre documentos. Si upstream está parcial o el límite trunca un documento/lote, la etapa devuelve `partial` y no publica artefacto.
- **Límite sintáctico:** compartir un predicado exacto no demuestra que el objeto sea argumento directo/indirecto ni resuelve voz pasiva, discurso referido, metáfora, ironía o alcance contextual. El inventario verbal subyacente es cerrado para es/pt/en; no se declara cobertura general de esos idiomas ni de 30 lenguas.


## Validación CI del DAG de relaciones agente–acción–objeto — 0.12.20

Commit validado: `887e37e5df93aafda4d3d55b7f95f5b7a202eb76`.
- Área 2→3 [#46505356011](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46505356011), success: typecheck/build, Área 2 562/562, Área 3 1016/1016, E2E 15/15.
- Matriz global [#46505355867](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46505355867), success: typecheck/build, Área 1 659/659, Área 2 562/562, Área 3 1016/1016, E2E 21/21.

## Consumidor runner-only — revisión humana de relaciones agente–acción–objeto (0.12.21)

- **Módulo:** `action-relation-review`.
- **Operación:** `narrative-action-relation-review`.
- **Ruta runtime:** `runner-only`; no se anuncia como operación directa de `provideNarrativeKnowledge`, porque depende de un artefacto del DAG y de decisiones versionadas del caller.
- **Prerequisito:** `action-relation-candidates` y su artefacto producido en la misma ejecución.
- **Entrada:** `narrative.action-relation-review-decisions` v1.0.0.
- **Salida:** `narrative.action-relation-reviews` v1.0.0.
- **Coste:** se contabiliza mediante las métricas de etapa ya emitidas por el runner. Presupuesto por defecto 1.000 decisiones; máximo 5.000.
- **Validación:** descriptor, mapa runtime, typecheck/build y suites aprobados en `6b1f1a0789ce5c46cb2326ed31ccad150b833a07`. Área 2 574/574; Área 3 1022/1022; integración 2→3 15/15; matriz global Área 1 662/662, Área 2 574/574, Área 3 1022/1022 e integración 21/21. Los workflows fueron success.

## Rerun de CI tras el cierre documental — 0.12.21

El commit documental `18b624023977c87b06f197aa0b97bdae36b834b4` volvió a ejecutar ambas matrices sin cambiar código de producción:

- Área 2→3 [#46510694375](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46510694375): **success**; typecheck/build aprobado; Área 2 **574/574**, Área 3 **1027/1027**, integración **15/15**, fail 0 y skipped 0.
- Matriz global 1→2→3 [#46510694371](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46510694371): **success**; typecheck/build de las tres áreas; Área 1 **662/662**, Área 2 **574/574**, Área 3 **1027/1027**, integración global **21/21**, fail 0 y skipped 0.
- SHA sometido a estas ejecuciones: `18b624023977c87b06f197aa0b97bdae36b834b4`. Es un commit documental sobre el mismo código validado en `6b1f1a0789ce5c46cb2326ed31ccad150b833a07`.
- Los fallos transitorios registrados en las ejecuciones intermedias de Área 3 (#465099… y #465101…) no se reprodujeron en esta repetición. El código y las pruebas de `3/` no fueron modificados por el commit documental; no se atribuye aquella variabilidad al módulo de revisión de Área 2.

## Proyección runner-only de grafo de relaciones revisadas — 0.12.22

- **Módulo:** `action-relation-graph-projection`.
- **Operación:** `narrative-action-relation-graph-projection`.
- **Ruta runtime:** `runner-only`; no se anuncia como operación directa de `provideNarrativeKnowledge`.
- **Prerequisito:** `action-relation-review` y su artefacto producido en la misma ejecución.
- **Entrada:** `narrative.action-relation-reviews` 1.0.0.
- **Salida:** `narrative.action-relation-graph-projections` 1.0.0, scope documents.
- **Inclusión:** accepted/accept, relación no ambigua, una persona y evidencia vigente; rejected/pending excluidos.
- **Coste/presupuesto:** métricas estándar del runner; 1.000 aristas por defecto, máximo 5.000. Al exceder, no publica artefacto.
- **Límite:** no constituye grafo unificado ni afirma roles sintácticos, causalidad o canon.

## Validación de CI de la proyección de grafo — 0.12.22

SHA: `52f1c6269ec0e69b2ae6f20148f2a096f734e1de`.
- Área 2→3 [#46514401857](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46514401857): success; Área 2 587/587, Área 3 1030/1030, E2E 15/15.
- Matriz global [#46514401499](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46514401499): success; Área 1 687/687, Área 2 587/587, Área 3 1030/1030, E2E 21/21.
- Typecheck/build aprobados; fail 0, skipped 0 en todas las suites.

## Agregación runner-only del grafo por conjunto documental — 0.12.23

- **Módulo:** action-relation-graph-aggregation.
- **Operación:** narrative-action-relation-graph-aggregation.
- **Ruta runtime:** runner-only; depende de action-relation-graph-projection.
- **Entrada:** narrative.action-relation-graph-projections 1.0.0, producido por la etapa anterior en el mismo run, más los snapshots exactos del plan.
- **Salida:** narrative.action-relation-graphs 1.0.0 con scope documents y mapa completo de documentRevisions.
- **Comportamiento:** consolidación de referencias opacas por proyecto + tipo + ID; aristas por documento/revisión no se colapsan. Evidencias, IDs de candidatos, review metadata y límites siguen adjuntos a cada relación.
- **Presupuesto:** documentos 1.000, aristas 1.000 y nodos 2.000 por defecto; máximos 1.000 / 5.000 / 10.000. Si se supera cualquiera, la etapa queda partial y suprime el artefacto agregado.
- **Límite de alcance:** no es persistencia ni historial entre revisiones. No fusiona identidades ni amplía la semántica de las relaciones aceptadas.

## Validación CI del mapa de consumidores — snapshot 0.12.23

Sobre el commit `42668c3c9b5b9120171d492e0467151bdaf86283` se completó typecheck/build y todas las suites: Área 1 745/745, Área 2 604/604, Área 3 1036/1036 y E2E global 21/21, con cero fallos y cero omitidas. La integración enfocada 2→3 completó Área 2 604/604, Área 3 1036/1036 y E2E 15/15.

La etapa `action-relation-graph-aggregation` aparece como runner-only, exige el productor `action-relation-graph-projection` del mismo DAG y publica `narrative.action-relation-graphs` dentro del scope `documents`; no es un proveedor persistente. [Integración 2→3](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46523658075) · [Matriz global](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46523658072).
