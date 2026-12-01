# Orquestación explícita de fuentes editoriales

**Área propietaria:** Carpeta 3  
**Versión:** 0.1.0  
**Operación:** `editorial-analysis-workflow`

## Objetivo

Conectar resultados de analizadores que ya disponen de adaptador editorial al agregador y al informe priorizado, evitando que el anfitrión tenga que construir manualmente `options.sources` para este primer conjunto de fuentes.

La operación se ejecuta únicamente cuando el anfitrión recibe una solicitud explícita `editorial-analysis-workflow`. No se activa al cargar un libro ni por ejecutar otra auditoría.

## Fuentes admitidas en esta entrega

| Operación fuente | Entrada explícita | Conversión editorial |
|---|---|---|
| `narrative-perspective-audit` | `options.events` | `adaptNarrativePerspectiveReportToEditorialFindings` |
| `narrative-open-thread-findings` | `options.report` | Adaptador de hilos abiertos existente |

Se admite una o ambas fuentes por solicitud. Cada fuente requiere `sourceId` único y opciones propias. No se permite repetir una operación en el mismo workflow.

## Contrato de solicitud

```ts
{
  requestId: string,
  projectId: string,
  documentIds: [string],
  operation: "editorial-analysis-workflow",
  options: {
    sourceRequests: [
      {
        sourceId: string,
        operation: "narrative-perspective-audit" | "narrative-open-thread-findings",
        options: Record<string, unknown>
      }
    ]
  }
}
```

- `sourceRequests` debe contener entre 1 y 2 elementos.
- `sourceId` no puede estar vacío y tiene un máximo de 80 caracteres.
- Cada fuente debe pertenecer a la lista admitida; otras capacidades no se ejecutan como fallback.
- Se exige un único snapshot, coincidente con el proyecto y documento solicitados.
- Las entradas pasan por la validación propia de cada handler/adaptador.
- El workflow conserva advertencias, omisiones, limitaciones, hallazgos y estado parcial por fuente.
- La agregación rechaza IDs de fuente o hallazgos duplicados; no fusiona ni promueve diagnósticos.
- La cancelación se comprueba antes y después de cada fuente y antes de componer el informe.

## Límites deliberados

Esta primera versión no ejecuta `text-quality`, `style-metrics`, recurrencia de entidades ni recurrencia de afirmaciones dentro del informe editorial. Sus salidas actuales no son todavía hallazgos compatibles con la taxonomía editorial 1.1.0, o carecen de un adaptador de hallazgos validado. Convertir métricas o reportes brutos directamente en hallazgos inventaría una semántica que no está definida.

Tampoco ejecuta auditores narrativos no registrados en el registro snapshot-first. Una operación ausente sigue fallando cerrada.

La confianza continúa sin calibrar y la prioridad sigue derivándose únicamente de la gravedad ya declarada por cada adaptador. No se genera una batería automática de análisis.

## Pruebas de aceptación añadidas

- Ejecución conjunta de las dos fuentes admitidas.
- Conservación de procedencia y evidencia UTF-16 exacta.
- Propagación de cobertura parcial desde upstream.
- Rechazo de IDs duplicados y operaciones no admitidas.
- Cancelación antes de iniciar fuentes.

La validación de typecheck, build, suite y workflows de integración debe registrarse para el commit concreto; la existencia de estas pruebas no equivale a su ejecución.


## Validación CI — commit funcional `8695ef883d883aabe20c63063262d3614bfd14cd` — 2026-11-30

- Área 3 #46506126775: **success**; typecheck/build y **1.020/1.020 pruebas**, 0 fallos.
- Integración Área 2→3 #46506126770: **success**; Área 2 **562/562**, Área 3 **1.020/1.020**, integración **15/15**.
- Integración global 1→2→3 #46506127145: **success**; Área 1 **659/659**, Área 2 **562/562**, Área 3 **1.020/1.020**, E2E **21/21**.
- Typecheck y build de las tres áreas aprobaron. La integración global confirma el contrato compartido y el flujo E2E en este snapshot.
- La primera ejecución falló por tres expectativas antiguas del catálogo; tras actualizar las listas y el contador a 32, las tres puertas quedaron verdes.
- **Estado de esta entrega:** implementada y validada en el commit funcional indicado. El commit documental posterior no modifica código.


## Integración comprobable de continuidad de objetos — 2026-11-30

El auditor de continuidad de objetos dispone de un adaptador que convierte su resultado a hallazgos editoriales. Para verificar la ruta completa sin introducir un orquestador paralelo, se añadió una prueba de integración que conecta los módulos públicos existentes:

1. Sobre de eventos de objetos 0.1.0, anclado a proyecto/documento/revisión.
2. `auditNarrativeObjectEventBatchToEditorialFindings` (auditor + conversor existente).
3. `aggregateEditorialFindingBatches` para conservar procedencia por fuente.
4. `createPrioritizedEditorialReport` para producir el informe final.

La aceptación comprueba evidencia doble para cada señal, procedencia `narrative-object-continuity`, estado `unreviewed`, prioridad basada en gravedad declarada, propagación de parcialidad por eventos ambiguos y rechazo de evidencia histórica que no corresponde al snapshot.

Esto valida la composición local de los módulos en Carpeta 3; no demuestra que Área 2 o el anfitrión emitan automáticamente el lote. No se cambia la propiedad de extracción de eventos ni se importa código de otras carpetas. La ejecución de CI queda pendiente de registrar por commit.


## Progresión de relaciones de personajes — integración 2026-11-30

Se incorpora una prueba de composición de la fuente relacional al flujo común de informes. Reutiliza el auditor y adaptador existentes, seguidos del agregador y priorizador editorial. La prueba cubre transición explícita con evidencia doble, exclusión de eventos ambiguos y empate de cronología.

La salida sigue siendo candidata y pendiente de revisión humana. La auditoría conserva la perspectiva individual: no se infiere reciprocidad. Los IDs de relación/personaje, línea temporal y orden deben proceder de anotaciones upstream; el test no demuestra que dichas anotaciones se generen automáticamente ni que Área 2 las transporte.


## Arcos de personaje — integración editorial 2026-11-30

Las fuentes de motivaciones, objetivos/decisiones y agencia narrativa ya disponen de adaptadores específicos. Se añade una prueba de composición que las conecta al agregador de lotes y al informe priorizado, sin crear una segunda lógica de análisis.

La prueba comprueba procedencia separada por fuente, preservación de evidencia y limitaciones, estado candidate/unreviewed y confianza no calibrada. También verifica el comportamiento mixto de cobertura: una fuente parcial aporta advertencias y limitaciones sin invalidar los hallazgos de otra fuente completa.

Las entradas siguen siendo anotaciones estructuradas con evidencias verificables contra un snapshot concreto. La integración no equivale a extracción automática desde prosa ni a confirmación editorial.


### Nota de validación del fixture de arcos

El adaptador de objetivos/decisiones conserva la regla de emparejamiento uno-a-uno entre `itemIds` y evidencias. El test de integración se corrigió para respetarla. Una señal que incumple esa cardinalidad se omite y marca la fuente como parcial; el agregador propaga esa parcialidad correctamente. La corrección se hizo en los datos del test, no en el contrato de producción.


La prueba de arcos diferencia dos órdenes: `report.sources` conserva la secuencia de fuentes suministrada al agregador; `report.items` refleja la prioridad editorial calculada. Las aserciones de integración verifican ambas propiedades de forma independiente.


## Fuentes de diálogo y memoria

La orquestación editorial puede recibir las fuentes `character-dialogue` y `character-memory` mediante sus adaptadores ya existentes. El recorrido integrado queda cubierto por `tests/character-dialogue-memory-editorial-report.integration.test.mjs`:

1. `auditCharacterDialogue` / `auditCharacterMemoryContinuity` generan señales a partir de eventos estructurados.
2. `adaptCharacterDialogueReportToEditorialFindings` / `adaptCharacterMemoryReportToEditorialFindings` convierten señales válidas en hallazgos candidatos.
3. `aggregateEditorialFindingBatches` combina resultados y conserva procedencia, advertencias, omisiones y limitaciones.
4. `createPrioritizedEditorialReport` ordena por gravedad declarada; no calibra confianza ni confirma los hallazgos.

La prueba cubre la composición completa y la propagación de una fuente parcial junto a otra completa. No se duplican los auditores ni se infiere contenido desde prosa: intervenciones, participantes, recuerdos, cronología y evidencias son anotaciones aportadas por la fuente. Toda salida sigue pendiente de revisión editorial.


## Fuente de conocimiento de personajes — composición local

La fuente `character-knowledge` ya tiene una prueba de composición local con el agregador y el informe priorizado en `tests/character-knowledge-editorial-report.integration.test.mjs`:

1. `auditCharacterKnowledgeProgression` procesa eventos explícitos de adquisición/uso.
2. `adaptCharacterKnowledgeReportToEditorialFindings` convierte razones admitidas en candidatos con evidencia primaria y relacionada.
3. El agregador conserva procedencia y propaga parcialidad cuando una razón no puede convertirse.
4. El priorizador conserva estado candidate/unreviewed y confianza no calibrada.

**No confundir composición con disponibilidad operativa:** `character-knowledge` todavía no forma parte de las operaciones admitidas por `editorial-analysis-workflow` 0.1.0 descritas arriba. No se amplía el dispatcher ni se asume que Área 2 entregue estas anotaciones automáticamente. La inclusión en el workflow requiere un cambio deliberado de contrato y pruebas de handler, cancelación, snapshots y workflows cruzados. NAR-015 permanece parcial/pendiente de cobertura más amplia.


## Fuentes de acciones y consecuencias — composición local

La composición de `character-action` y `character-consequence` está cubierta por `tests/character-action-consequence-editorial-report.integration.test.mjs`:

1. `auditCharacterActionsAgainstMotivations` revisa referencias estructuradas entre acción y motivación.
2. `auditCharacterConsequencePropagation` revisa el grafo de impactos previamente anotado.
3. Sus adaptadores convierten las señales admitidas en candidatos editoriales.
4. El agregador y priorizador conservan evidencia, procedencia y limitaciones por fuente.

Esta prueba no registra las fuentes en `editorial-analysis-workflow` 0.1.0 ni acredita extracción automática. La causalidad, motivación, identidad y relaciones entre impactos siguen siendo datos explícitos de origen; los hallazgos no se promueven a observaciones confirmadas.


**Validación CI de la composición acción/consecuencia:** commit `cf8d506ea6de6bce6d659bf080d8c400dfb511bb`; Área 3 1059/1059, integración Área 2→3 y matriz global 1→2→3 aprobadas. Esta validación es del commit funcional señalado y no amplía por sí sola el conjunto de operaciones admitidas por el dispatcher.


## Fuentes de conflicto e identidad en evolución — composición local

La composición de `character-conflict-interaction` y `character-development` está cubierta por `tests/character-conflict-development-editorial-report.integration.test.mjs`:

1. `auditCharacterConflictInteractions` cruza eventos de conflicto, participantes e interacciones ya anotados.
2. `auditCharacterDevelopment` compara eventos del mismo aspecto, personaje y línea temporal.
3. Los adaptadores convierten las señales admitidas en hallazgos candidatos con evidencia exacta.
4. El agregador y priorizador mantienen fuentes separadas, propagan parcialidad y conservan limitaciones.

La secuencia posterior a una resolución puede reflejar reapertura, ciclo nuevo o anotación defectuosa; no se declara un error automáticamente. Los aspectos psicológicos son etiquetas aportadas por la fuente, no diagnósticos. Esta prueba acredita composición local, no disponibilidad en el dispatcher del workflow principal ni extracción automática desde prosa.


## Workflow ejecutable: conflictos e identidad en evolución

El dispatcher `editorial-analysis-workflow` admite ahora dos fuentes opt-in adicionales:

- `character-conflict-interaction-audit`: requiere `options.conflictEvents` y `options.interactions`.
- `character-development-audit`: requiere `options.events`.

Ambas ejecutan la auditoría correspondiente, convierten el informe con el adaptador de hallazgos y entregan la fuente al agregador/priorizador común. El workflow admite hasta nueve fuentes explícitas por solicitud y sigue rechazando operaciones o payloads no admitidos. Los eventos ambiguos, pares cronológicos no ordenables y señales no convertibles se reflejan como parcialidad/omisiones; no se descartan silenciosamente.

Prueba de ejecución real: `tests/character-conflict-development-workflow.integration.test.mjs`. Esto acredita la ruta del dispatcher y executor para estas dos fuentes, no la extracción automática de anotaciones desde el manuscrito.


**Validación:** commit funcional `91f62afb08492c1f2bb3da5f69a96db422898966`; Área 3 1063/1063 y las puertas Área 2→3 y global 1→2→3 finalizaron en success.


## Workflow ejecutable: acciones y consecuencias

Se admiten dos fuentes adicionales en `sourceRequests`:
- `character-action-audit`: `options.references` contiene referencias de acciones anotadas.
- `character-consequence-propagation-audit`: `options.impacts` contiene impactos y enlaces de propagación anotados.

Ambas usan auditorías/adaptadores existentes y se integran al mismo lote/priorizador. Los registros ambiguos se excluyen de los cálculos y generan estado parcial/omisiones explícitas. El límite total del workflow queda en once fuentes opt-in. Prueba de ruta real: `tests/character-action-consequence-workflow.integration.test.mjs`. No se extrae causalidad ni motivación automáticamente desde texto.


**Validación de acciones/consecuencias:** commit funcional `241e9443776bd20fd5d174a68d12310e013d409f`; Área 3 1065/1065 y validaciones cruzadas Área 2→3 y global 1→2→3 en success.


## Workflow ejecutable: agencia narrativa y motivaciones

- `character-narrative-agency-audit`: exige `options.coverage` y `options.events`. Solo con `complete-document` puede evaluar señales cuya condición depende de cobertura completa; una cobertura parcial se propaga como parcial.
- `character-motivation-audit`: exige `options.references` con fases y evidencia explícitas.

Ambas fuentes pasan por sus auditores/adaptadores dedicados y llegan al mismo lote/priorizador. Las anotaciones ambiguas o no convertibles quedan reflejadas como omisiones. El workflow acepta hasta trece fuentes explícitas. Prueba de dispatcher: `tests/character-agency-motivation-workflow.integration.test.mjs`.

La validación cruzada de un commit inmediatamente anterior registró fallos de compilación en `narrative-object-event-graph.ts`; no deben confundirse con fallos de estos dos módulos. La confirmación del snapshot nuevo se registra en Estado y Progreso.


**Validación:** commit funcional `8ba3105dc7cec9a8f4a3d54fbceb8469f7aa8b67`; Área 3 1067/1067 con typecheck/build correctos. El workflow Área 2→3 registró 14 fallos de contratos y handlers de otras áreas; los tests de Área 3 dentro de esa ejecución pasaron. No se declara verde la puerta cruzada.


## Workflow ejecutable: objetivos, decisiones y consecuencias

La operación `character-goal-decision-audit` requiere `options.coverage`, `options.goals`, `options.decisions` y `options.consequences`. Usa `auditCharacterGoalsDecisionsAndConsequences` y su adaptador editorial existente; el resultado se integra al lote/priorizador común. Cobertura parcial o anotaciones ambiguas se propagan como parcialidad y omisiones. El límite del workflow queda en catorce fuentes explícitas.

Prueba de dispatcher: `tests/character-goal-decision-workflow.integration.test.mjs`. No se infieren metas, intenciones ni vínculos causales desde prosa.


**Validación de objetivo/decisión:** suite Área 3 #46541479439 en success, typecheck/build correctos y 1069/1069 pruebas. La validación Área 2→3 #46541479405 reportó dos fallos en planificación de object-action/object-event graph; no se presentan como fallos de esta integración.


## Workflow ejecutable: memoria y conocimiento

- `character-memory-audit`: exige `options.events` con identidad de recuerdo, cronología, evento, modo de uso, origen y evidencia exacta.
- `character-knowledge-audit`: exige `options.events` con identidad de conocimiento, cronología, evento, clasificación epistemológica, modo de uso, procedencia y evidencia exacta.

Las operaciones llaman a `auditCharacterMemoryContinuity` / `auditCharacterKnowledgeProgression` y a sus adaptadores editoriales correspondientes. Eventos ambiguos, órdenes empatados y señales omitidas generan estado parcial/omisiones. El workflow acepta hasta dieciséis fuentes explícitas y mantiene los hallazgos como candidate/unreviewed.

Prueba de dispatcher: `tests/character-memory-knowledge-workflow.integration.test.mjs`. No se infieren recuerdos, conocimiento ni verdad a partir de la prosa.


## Inventario de adaptadores y límites de integración

Consultar `MATRIZ_COBERTURA_ADAPTADORES_EDITORIALES.md` para la matriz completa de los 27 adaptadores, pruebas unitarias, composiciones locales y fuentes ejecutables. Actualmente hay 16 fuentes explícitas en workflow y 11 adaptadores no registrados como fuente. No se debe asumir que los 11 restantes están disponibles en el dispatcher, aunque tengan pruebas unitarias.

La matriz también separa la continuidad de objetos basada en lote del adaptador genérico de objetos para evitar dos rutas equivalentes sin contrato canónico.


## Workflow ejecutable: diálogo de personajes

La fuente `character-dialogue-audit` exige `options.events` con IDs de intervención, hablante, destinatario, línea temporal, orden, tipo de acto, estado de conocimiento previo/enlaces cuando correspondan y evidencia exacta. Ejecuta `auditCharacterDialogue` y el adaptador editorial existente. Las intervenciones ambiguas o no convertibles generan parcialidad/omisiones. No evalúa la calidad semántica de las respuestas ni deduce conocimiento, intención o engaño.

Prueba de dispatcher: `tests/character-dialogue-workflow.integration.test.mjs`. El workflow admite ahora hasta diecisiete fuentes explícitas.


## Workflow ejecutable: flujo conversacional y calidad del diálogo

- `conversation-flow-audit`: exige `options.turns`; acepta `expositionRunThreshold` y `nonProgressRunThreshold` opcionales.
- `dialogue-quality-audit`: exige `options.utterances`; acepta `monologueWordThreshold` y `voiceSimilarityThreshold` opcionales.

Ambas fuentes ejecutan los auditores y adaptadores existentes. Las entradas ambiguas o señales omitidas generan estado parcial/omisiones. La señal de similitud de voz sin evidencia textual localizada sigue sin convertirse. Prueba conjunta: `tests/conversation-flow-dialogue-quality-workflow.integration.test.mjs`. Límite actual: diecinueve fuentes explícitas.


## Workflow ejecutable: dependencias de contexto

La fuente `narrative-context-gap-audit` exige `options.dependencies` con IDs de dependencia/escena/información, tipo de requisito, estado, evidencia dependiente y evidencia de prerrequisito cuando el estado lo requiere. Reutiliza `auditNarrativeContextGaps` y su adaptador. La ausencia se publica solo cuando está anotada explícitamente; unknown no es missing y la retención intencional se mantiene diferenciada. Ambigüedades y señales no convertibles generan parcialidad. Prueba: `tests/narrative-context-gap-workflow.integration.test.mjs`. Límite: veinte fuentes explícitas.


## Validación cruzada del workflow (2026-12-01)

El snapshot con veinte fuentes pasó Área 3 (#46543016040: 1077/1077, typecheck/build correctos), Área 2→3 (#46543016041: 656/656) y global 1→2→3 (#46543016127: success; suites 861/861, 656/656, 1077/1077 y 21/21). Las ocho pruebas de integración de workflow cubren las veinte fuentes en grupos; la matriz registra por separado fuentes y archivos de prueba.
