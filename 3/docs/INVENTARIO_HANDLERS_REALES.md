# Inventario de handlers reales de Área 3

**Fecha:** 2026-11-30  
**Alcance:** inspección estática de `3/src`; no se crean handlers ni se ejecutan auditorías en este inventario.  
**Objetivo:** separar funciones auditables ya exportadas de la futura adaptación de `OperationRequest`/DTO narrativo a sus contratos tipados.

## Criterio de clasificación

- **Auditor real localizado:** existe una función exportada con una firma de entrada tipada en el módulo indicado.
- **Adaptación pendiente:** el executor recibe `OperationRequest`, snapshots y un payload narrativo opaco; eso no demuestra que el payload contenga todos los campos requeridos por el auditor. No se debe convertir mediante casts ni inventar datos.
- **Directo desde snapshot:** la entrada tipada se extiende desde `DocumentSnapshot`; aun así debe probarse el adaptador y la semántica de offsets.
- **Contexto narrativo requerido:** el auditor necesita estructuras tipadas adicionales (eventos, referencias, relaciones, escenas, enlaces u observaciones) que deben provenir del DTO versionado de Carpeta 2 o de una fuente declarada.

## Matriz de 27 operaciones

| ID de operación | Módulo / función exportada | Contrato de entrada | Evaluación de conexión |
|---|---|---|---|
| `text-quality` | `text-quality.ts / analyzeTextQuality` | `TextQualityInput` (extiende `DocumentSnapshot`) | Auditor localizado; candidato a adaptador directo de snapshot. |
| `style-metrics` | `style-metrics.ts / analyzeStyleMetrics` | `StyleMetricsInput` (extiende `DocumentSnapshot`) | Auditor localizado; candidato a adaptador directo de snapshot. |
| `narrative-assertion-recurrence` | `narrative-propositions.ts / analyzeNarrativeAssertionRecurrence` | `NarrativeAssertionContextInput` | Requiere referencias de afirmaciones y evidencia. |
| `narrative-relationship-audit` | `narrative-relationship-audit.ts / auditNarrativeRelationshipLinks` | `NarrativeRelationshipAuditInput` | Requiere snapshot y referencias/relaciones narrativas. |
| `narrative-timeline-audit` | `narrative-timeline.ts / auditNarrativeTimeline` | `NarrativeTimelineInput` | Requiere eventos de cronología tipados. |
| `character-motivation-audit` | `character-motivation-audit.ts / auditCharacterMotivationProgression` | `CharacterMotivationAuditInput` | Requiere referencias de motivación y fases. |
| `character-action-audit` | `character-action-audit.ts / auditCharacterActionsAgainstMotivations` | `CharacterActionAuditInput` | Requiere acciones y vínculos con motivaciones/consecuencias. |
| `character-knowledge-audit` | `character-knowledge-audit.ts / auditCharacterKnowledgeProgression` | `CharacterKnowledgeAuditInput` | Requiere eventos de conocimiento y cronología. |
| `character-memory-audit` | `character-memory-audit.ts / auditCharacterMemoryContinuity` | `CharacterMemoryAuditInput` | Requiere eventos de memoria y origen/uso. |
| `character-relationship-audit` | `character-relationship-audit.ts / auditCharacterRelationshipProgression` | `CharacterRelationshipAuditInput` | Requiere eventos de relaciones. |
| `character-development-audit` | `character-development-audit.ts / auditCharacterDevelopment` | `CharacterDevelopmentAuditInput` | Requiere eventos de desarrollo por personaje/aspecto. |
| `character-dialogue-audit` | `character-dialogue-audit.ts / auditCharacterDialogue` | `CharacterDialogueAuditInput` | Requiere eventos de diálogo, interlocutores y estado de conocimiento. |
| `dialogue-quality-audit` | `dialogue-quality-audit.ts / auditDialogueQuality` | `DialogueQualityAuditInput` | Requiere utterances tipadas, hablantes y escenas. |
| `conversation-flow-audit` | `conversation-flow-audit.ts / auditConversationFlow` | `ConversationFlowAuditInput` | Requiere turnos conversacionales e información enlazada. |
| `narrative-exposition-audit` | `narrative-exposition-audit.ts / auditNarrativeExposition` | `NarrativeExpositionAuditInput` | Requiere bloques de exposición por escena. |
| `narrative-context-gap-audit` | `narrative-context-gap-audit.ts / auditNarrativeContextGaps` | `NarrativeContextGapAuditInput` | Requiere dependencias/contextos narrativos. |
| `narrative-preparation-audit` | `narrative-preparation-audit.ts / auditNarrativePreparation` | `NarrativePreparationAuditInput` | Requiere beats de preparación y payoff. |
| `narrative-subplot-audit` | `narrative-subplot-audit.ts / auditNarrativeSubplots` | `NarrativeSubplotAuditInput` | Requiere eventos de hilos/subtramas. |
| `narrative-causality-audit` | `narrative-causality-audit.ts / auditNarrativeCausality` | `NarrativeCausalityAuditInput` | Requiere eventos causales y enlaces causa-efecto. |
| `narrative-rhythm-audit` | `narrative-rhythm-audit.ts / auditNarrativeRhythm` | `NarrativeRhythmAuditInput` | Requiere escenas y beats con tensión/función. |
| `narrative-conflict-audit` | `narrative-conflict-audit.ts / auditNarrativeConflicts` | `NarrativeConflictAuditInput` | Requiere eventos de conflicto y participantes. |
| `character-narrative-agency-audit` | `character-narrative-agency-audit.ts / auditCharacterNarrativeAgency` | `CharacterNarrativeAgencyAuditInput` | Requiere eventos de agencia y decisiones. |
| `character-goal-decision-audit` | `character-goal-decision-audit.ts / auditCharacterGoalsDecisionsAndConsequences` | `CharacterGoalDecisionAuditInput` | Requiere metas, decisiones y consecuencias relacionadas. |
| `character-conflict-interaction-audit` | `character-conflict-interaction-audit.ts / auditCharacterConflictInteractions` | `CharacterConflictInteractionAuditInput` | Requiere eventos de conflicto e interacciones de personajes. |
| `character-consequence-propagation-audit` | `character-consequence-propagation-audit.ts / auditCharacterConsequencePropagation` | `CharacterConsequencePropagationAuditInput` | Requiere impactos y enlaces de propagación. |
| `narrative-thread-impact-audit` | `narrative-thread-impact-audit.ts / auditNarrativeThreadImpacts` | `NarrativeThreadImpactAuditInput` | Requiere eventos e impactos enlazados a hilos. |
| `narrative-global-coherence-audit` | `narrative-global-coherence-audit.ts / auditNarrativeGlobalCoherence` | `NarrativeGlobalCoherenceAuditInput` | Requiere observaciones y enlaces globales; el módulo también exporta `adaptEditorialFindingsForGlobalCoherence`. |

## Resultado de la inspección

- Los 27 IDs tienen un módulo y una función de auditoría exportada localizados.
- Esto **no equivale** a tener 27 handlers conectados: los auditores exigen contratos tipados diferentes y el executor no debe adivinar cómo extraerlos del payload opaco.
- Dos operaciones son candidatas claras a adaptadores desde snapshots: `text-quality` y `style-metrics`.
- Las otras 25 requieren una adaptación validada de datos narrativos o editoriales, además del snapshot cuando su contrato lo exija.
- La presencia de adaptadores de hallazgos en algunos módulos no sustituye el contrato de entrada del auditor ni demuestra cobertura de todos los IDs.

## Próxima implementación segura

1. Definir el esquema versionado del payload de Carpeta 2 con las colecciones necesarias, sin duplicar el canon de esa carpeta.
2. Crear adaptadores explícitos por operación que validen los campos requeridos, proyecto, revisión y evidencia exacta contra el snapshot.
3. Empezar con `text-quality` y `style-metrics`, que pueden usar snapshots sin inferir eventos narrativos.
4. Añadir pruebas de contrato por adaptador: entrada válida, campo ausente, evidencia de otra revisión, evidencia fuera de rango y DTO serializado.
5. Solo entonces construir el registro de handlers de producción; cualquier operación sin insumos válidos debe rechazarse/no estar disponible, nunca producir un resultado ficticio.

## Límites

Esta inspección fue estática sobre el código del repositorio. No se ejecutaron los auditores, no se validó el contenido semántico del DTO de Carpeta 2 y no se ejecutaron typecheck/build/tests. La cobertura real debe confirmarse con pruebas de integración y CI.


## Conexión snapshot-first inicial — 2026-11-30

Se implementó `src/literary-handler-adapters.ts` y se exportó desde `src/index.ts`.

- `createSnapshotLiteraryHandlerRegistry()` registra únicamente `text-quality` y `style-metrics`.
- Ambos handlers construyen su input real extendiendo el snapshot resuelto y agregando únicamente el `requestId` validado de la solicitud.
- Ambos requieren un `LiteraryHandlerContext`, un solo snapshot y coincidencia exacta de proyecto/documento.
- La operación no selecciona implícitamente entre varios documentos; rechaza la solicitud ambigua.
- Las 25 operaciones narrativas restantes no se registran en esta factory. El dispatcher debe rechazarlas como no registradas.
- El executor ahora acepta el tipo de registro parcial ya definido por el dispatcher, conservando la posibilidad de que un anfitrión suministre registros completos.

Pruebas de contrato añadidas en `tests/literary-handler-adapters.test.mjs`: identidad de evidencia y revisión para text-quality; métricas de estilo; preservación de idioma/revisión/formato; selección de operación; rechazo de multi-documento y fallo cerrado de una operación no registrada.

**Estado de validación:** pruebas escritas, pero no ejecutadas en esta sesión. No se afirma build, typecheck ni CI aprobados. La conexión cubre solo estas dos operaciones y requiere que el anfitrión configure `documentProvider`.


### Prueba adicional de estado parcial — 2026-11-30

Se añadió un sexto caso en `tests/literary-handler-adapters.test.mjs`: una entrada de texto repetido supera el máximo de 5.000 hallazgos de `text-quality`; la prueba exige que el executor informe `partial`, que el reporte interno conserve `status: partial` y `truncated: true`, y que las omisiones permanezcan visibles tanto en el resultado del executor como en el informe del analizador. La prueba está escrita, no ejecutada.


### Operación conectada: `narrative-entity-recurrence` — 2026-11-30

**Estado:** handler real registrado en el registro parcial.

- **Productor:** Carpeta 2, `discoverEntityMentions`.
- **DTO de entrada del host:** `LiteraryNarrativeInput.payload.entityMentionDiscovery`.
- **Adaptador:** `adaptNarrativeEntityMentions`.
- **Contrato de snapshot:** exactamente un documento resuelto, mismo proyecto/documento/revisión y evidencia literal comprobada contra el texto.
- **Semántica:** cuenta recurrencias de menciones `supported` de entidades previamente identificadas; las menciones `ambiguous` se excluyen.
- **Estado parcial:** se propaga al executor con advertencias y omisiones.
- **Límite de operación:** no resuelve identidades, no detecta afirmaciones, no crea cronología y no convierte recurrencia en redundancia editorial.
- **Opciones admitidas por esta conexión:** `minOccurrences` entero de 2 a 10.000.
- **Fallo cerrado:** sin proveedor narrativo o sin `entityMentionDiscovery`, la operación falla; no ejecuta extracción alternativa.

El dispatcher declara ahora 28 IDs. El registro ejecutable tiene tres handlers conectados: `text-quality`, `style-metrics` y `narrative-entity-recurrence`. Los otros 25 siguen sin handler en esta factory.


## Componente auxiliar: lote de hallazgos editoriales — 2026-11-30

`aggregateEditorialFindingBatches` (archivo `src/editorial-finding-batch.ts`) no es un handler ni aumenta el número de operaciones conectadas. Es una utilidad posterior que compone resultados ya generados por adaptadores de hallazgos. Preserva la procedencia, estado parcial, warnings y omissions; rechaza colisiones de IDs y no hace deduplicación semántica. Los handlers ejecutables permanecen en tres: `text-quality`, `style-metrics` y `narrative-entity-recurrence`.


### Adaptadores editoriales de personajes: contrato de salida

Los adaptadores de acciones, conocimiento, desarrollo, interacciones de conflicto y consecuencias no se registran por esta mejora como handlers nuevos. Cada uno transforma un informe de auditoría ya producido. Sus resultados incluyen estado de cobertura `complete/partial`, conteos de elementos omitidos y limitaciones de origen propagadas. La prueba de composición se ejecuta en la capa editorial común; no modifica el inventario de handlers operativos.


La mejora de estado y limitaciones abarca once adaptadores de personaje (acciones, conocimiento, desarrollo, conflictos/interacciones, consecuencias, diálogo, objetivos/decisiones, memoria, motivación, agencia narrativa y relaciones). Continúan siendo adaptadores de informes y no handlers operativos; esta modificación no altera el registro del executor.


Los adaptadores dialogue-quality y conversation-flow también incorporan estado de cobertura complete/partial y preservación de limitaciones de origen. Siguen siendo transformadores de informes, no handlers del executor; el total de handlers conectados permanece en tres.
