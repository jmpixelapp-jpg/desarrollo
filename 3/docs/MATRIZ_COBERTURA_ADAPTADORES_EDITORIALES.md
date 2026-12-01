# Matriz de cobertura de adaptadores editoriales

Fecha de corte: 2026-11-30. Rama: `main`.

## Resumen verificable

| Indicador | Cantidad | Qué demuestra |
|---|---:|---|
| Adaptadores `*-finding-adapter.ts` | 27 | Inventario del código fuente de Área 3 |
| Pruebas unitarias `*-finding-adapter.test.mjs` | 27 | Cada adaptador tiene una prueba unitaria homónima |
| Fuentes conectadas al workflow ejecutable | 20 | Se pueden solicitar explícitamente mediante `editorial-analysis-workflow` |
| Adaptadores fuera del workflow | 7 | No deben anunciarse como fuentes ejecutables del workflow |
| Pruebas de integración de workflow | 9 | Cubren grupos de fuentes; no equivalen a una prueba por cada adaptador |

El workflow solo ejecuta operaciones incluidas expresamente en `sourceRequests`; no activa los adaptadores restantes por descubrimiento ni por defecto. Las pruebas unitarias verifican conversión aislada. Las pruebas locales de agregación verifican composición con el agregador/priorizador, pero no sustituyen la integración al executor y registro snapshot.

## Matriz de adaptadores

| Adaptador | Prueba unitaria | Composición editorial local | Fuente en workflow |
|---|---|---|---|
| `character-action-finding-adapter` | Sí | Sí — `character-editorial-batch` | Sí — `character-action-audit` |
| `character-conflict-interaction-finding-adapter` | Sí | Sí — `character-editorial-batch` | Sí — `character-conflict-interaction-audit` |
| `character-consequence-finding-adapter` | Sí | Sí — `character-editorial-batch` | Sí — `character-consequence-propagation-audit` |
| `character-development-finding-adapter` | Sí | Sí — `character-editorial-batch` | Sí — `character-development-audit` |
| `character-dialogue-finding-adapter` | Sí | Sí — `character-dialogue-memory-editorial-report` | Sí — `character-dialogue-audit` |
| `character-goal-decision-finding-adapter` | Sí | Sí — `character-arc-editorial-report` | Sí — `character-goal-decision-audit` |
| `character-knowledge-finding-adapter` | Sí | Sí — `character-editorial-batch` y `character-knowledge-editorial-report` | Sí — `character-knowledge-audit` |
| `character-memory-finding-adapter` | Sí | Sí — `character-dialogue-memory-editorial-report` | Sí — `character-memory-audit` |
| `character-motivation-finding-adapter` | Sí | Sí — `character-arc-editorial-report` | Sí — `character-motivation-audit` |
| `character-narrative-agency-finding-adapter` | Sí | Sí — `character-arc-editorial-report` | Sí — `character-narrative-agency-audit` |
| `character-relationship-finding-adapter` | Sí | Sí — `character-relationship-editorial-report` | Sí — `character-relationship-findings` |
| `conversation-flow-finding-adapter` | Sí | Workflow | Sí — `conversation-flow-audit` |
| `dialogue-quality-finding-adapter` | Sí | Workflow | Sí — `dialogue-quality-audit` |
| `narrative-causality-finding-adapter` | Sí | Workflow | Sí — `narrative-causality-findings` |
| `narrative-conflict-finding-adapter` | Sí | No identificada en las pruebas de integración listadas | No |
| `narrative-context-gap-finding-adapter` | Sí | Workflow | Sí — `narrative-context-gap-audit` |
| `narrative-descriptive-finding-adapter` | Sí | Workflow | Sí — `narrative-descriptive-reference-findings` |
| `narrative-exposition-finding-adapter` | Sí | No identificada en las pruebas de integración listadas | No |
| `narrative-object-finding-adapter` | Sí | Existe integración de continuidad de objetos mediante un adaptador de lote distinto; no se contabiliza como composición de este adaptador | No |
| `narrative-open-thread-finding-adapter` | Sí | Workflow | Sí — `narrative-open-thread-findings` |
| `narrative-perspective-finding-adapter` | Sí | Workflow | Sí — `narrative-perspective-audit` |
| `narrative-preparation-finding-adapter` | Sí | No identificada en las pruebas de integración listadas | No |
| `narrative-pronoun-finding-adapter` | Sí | Workflow | Sí — `narrative-pronoun-reference-findings` |
| `narrative-rhythm-finding-adapter` | Sí | No identificada en las pruebas de integración listadas | No |
| `narrative-subplot-finding-adapter` | Sí | No identificada en las pruebas de integración listadas | No |
| `narrative-thread-impact-finding-adapter` | Sí | No identificada en las pruebas de integración listadas | No |
| `narrative-timeline-finding-adapter` | Sí | Workflow | Sí — `narrative-timeline-audit` |

**Nota:** `narrative-object-continuity-report.integration.test.mjs` integra `auditNarrativeObjectEventBatchToEditorialFindings`, que es una ruta específica de lote; no se debe contar como cobertura del adaptador genérico `narrative-object-finding-adapter`.

## Integraciones de workflow existentes

- `character-action-consequence-workflow.integration.test.mjs`
- `character-agency-motivation-workflow.integration.test.mjs`
- `character-conflict-development-workflow.integration.test.mjs`
- `character-goal-decision-workflow.integration.test.mjs`
- `character-memory-knowledge-workflow.integration.test.mjs`

Estas nueve pruebas cubren las veinte fuentes activas, en grupos. Se debe conservar la distinción entre número de fuentes y número de archivos de prueba.

## Pendientes priorizados sin duplicar trabajo

1. **Hallazgos narrativos restantes:** revisar conflicto, contexto, exposición, preparación, ritmo, subtramas e impacto de hilos. No registrarlos hasta tener entradas estructuradas inequívocas, auditor o productor real, adaptador y prueba de workflow.
2. **Objetos:** determinar si la ruta específica de continuidad de objetos debe exponerse en workflow. No duplicar el adaptador de lote con `narrative-object-finding-adapter`; primero definir un único contrato y fuente canónica.

## Reglas de cobertura

- Una fuente ejecutable requiere operación declarada, DTO de entrada validado, evidencia ligada al snapshot/revisión, adaptador, propagación de parcialidad y prueba con executor/registro reales.
- No inferir relaciones, cronología, estados mentales, hechos ni causalidad desde prosa cuando el contrato exige anotaciones.
- Los resultados permanecen candidatos sin revisar; el agregador no convierte una señal en una contradicción confirmada.
- Antes de ampliar el workflow, verificar que no se repita una operación ni se mezclen fuentes con semánticas diferentes.


## Actualización — diálogo de personajes (2026-11-30)

La operación `character-dialogue-audit` se registró como fuente 17 del workflow. Exige `options.events` con hablante, destinatario, línea temporal, orden, tipo de intervención, enlaces explícitos y evidencia exacta. Reutiliza `auditCharacterDialogue` y `adaptCharacterDialogueReportToEditorialFindings`; no interpreta semánticamente el diálogo ni deduce conocimiento. Las intervenciones ambiguas y señales no convertibles propagan parcialidad.

Prueba de dispatcher: `tests/character-dialogue-workflow.integration.test.mjs`, con ejecución completa y parcial.


## Actualización — flujo conversacional y calidad del diálogo (2026-11-30)

Se incorporaron `conversation-flow-audit` y `dialogue-quality-audit` como fuentes 18 y 19. La primera exige `options.turns`; la segunda `options.utterances`. Ambas admiten umbrales opcionales validados por sus auditores, reutilizan los adaptadores existentes y propagan entradas ambiguas y señales no convertibles como parcialidad. La similitud léxica de voz que carece de evidencia textual localizada sigue excluida por el adaptador; no se fabrica evidencia.

Prueba conjunta de dispatcher: `tests/conversation-flow-dialogue-quality-workflow.integration.test.mjs`. La matriz queda con 19 fuentes ejecutables y ocho adaptadores todavía no registrados.


## Actualización — dependencias de contexto narrativo (2026-11-30)

Se registró `narrative-context-gap-audit` como fuente 20. Requiere `options.dependencies` con pasaje dependiente, información requerida, tipo de requisito, estado y evidencia; los estados que requieren evidencia previa/posterior se validan en el auditor original. La integración reutiliza `auditNarrativeContextGaps` y `adaptNarrativeContextGapReportToEditorialFindings`. Dependencias ambiguas o señales no convertibles propagan parcialidad. Prueba: `tests/narrative-context-gap-workflow.integration.test.mjs`.

Quedan siete adaptadores fuera del workflow: conflicto narrativo, exposición, objetos (adaptador genérico), preparación, ritmo, subtramas e impacto de hilos.
