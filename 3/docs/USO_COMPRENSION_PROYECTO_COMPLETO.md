# Ejecución de comprensión de una obra o proyecto completo

## Objetivo

El CLI de comprensión documental acepta ahora tres niveles de entrada:

1. Un snapshot individual: análisis documental.
2. Un array de snapshots o `{ "snapshots": [...] }`: lote de documentos independientes, agregado por idioma.
3. Un manifiesto de proyecto: composición de análisis documental por capítulo, continuidad de personajes por anotaciones explícitas y contexto de acontecimientos de la obra.

El tercer modo ejecuta `understandMultilingualProject`; no es una simple suma de contadores.

## Manifiesto de proyecto

La forma mínima es:

```json
{
  "projectId": "obra-001",
  "documents": [
    {
      "snapshot": {
        "projectId": "obra-001",
        "documentId": "capitulo-01",
        "revision": 1,
        "language": "es",
        "sourceFormat": "txt",
        "text": "Ana llegó al puerto. Después, habló con Luis."
      }
    },
    {
      "snapshot": {
        "projectId": "obra-001",
        "documentId": "capitulo-02",
        "revision": 1,
        "language": "es",
        "sourceFormat": "txt",
        "text": "Al día siguiente, Ana regresó."
      }
    }
  ]
}
```

Cada entrada de `documents` envuelve el snapshot en la propiedad `snapshot`. Opcionalmente puede incluir:

- `entityMentions`: menciones de entidad con ID, tipo, estado, origen de anotación y evidencia exacta del snapshot.
- `pronounAntecedents`: referencias pronominales adaptadas con evidencia.
- `semanticAnnotations`: los cinco informes semánticos auditados que alimentan el ledger documental.
  
En el nivel del proyecto también se pueden suministrar `storylineReports`, `referenceRelationComparison` y `referenceChainCycleAudit`, respetando sus contratos y la validación de procedencia.

También se admite `crossDocumentCausalLinks` para relaciones causales anotadas explícitamente entre acontecimientos de capítulos distintos. Cada vínculo incluye:

- `linkId`, `causeEventId`, `effectEventId`, `relation` y `status`.
- `annotationOrigin`: `human-authored` o `synthetic-test`.
- `causeEventEvidence` y `effectEventEvidence`: spans exactos que deben coincidir con la evidencia de cada acontecimiento.
- `relationEvidence`: span exacto del pasaje que justifica la relación, perteneciente a uno de los dos documentos extremos.

El informe `crossDocumentCausalLinks` conserva vínculos apoyados y ambiguos, cuenta `correlates-with` por separado y no modifica las relaciones causales locales. No se generan vínculos automáticamente por orden de capítulos, recurrencia de personajes o coaparición.

### Conocimiento, memoria y perspectiva de los personajes

El orquestador de proyecto acepta además `characterKnowledgeContext` para conectar anotaciones epistemológicas entre capítulos. Este objeto requiere:

- `identityContinuity`: informe de continuidad de identidad revisado; cada personaje documental conserva su ID acotado por documento y revisión.
- `documentOrders`: orden editorial explícito para cada snapshot y revisión. No se deduce del orden del array ni del nombre del archivo.
- `bindings`: asignación explícita de cada personaje documental a un grupo de continuidad revisado.
- `knowledgeEvents`: adquisiciones, usos, dudas, rechazos y correcciones anotados con evidencia exacta, cronología y clasificación epistemológica.
- `memoryEvents`: formación, recuerdo, uso, olvido y corrección de recuerdos, como dimensión separada del conocimiento.
- `sourceBindings`: asociación explícita entre identificadores de fuente y personajes documentales para auditar transferencias.

El informe `characterKnowledgeContext` reúne cuatro análisis:

1. `evolution`: pistas de conocimiento y memoria por personaje, tema y línea temporal.
2. `trajectories`: cambios, convergencias y divergencias de estados anotados.
3. `transmissions`: comprueba si una fuente tenía una adquisición previa documentada antes de una transferencia anotada.
4. `divergences`: compara perspectivas epistemológicas y deja las diferencias como señales para revisión.

Una transferencia en diálogo no prueba que el receptor comprenda o crea lo comunicado. La clasificación `fact`, `rumor`, `suspicion`, `deception` o `unknown` procede de la anotación, no de una inferencia automática. Una diferencia entre personajes tampoco demuestra que uno mienta: puede reflejar información parcial, cronología distinta, memoria o una anotación incompleta.

## Diálogos y referencias pronominales a escala de obra

El modo de proyecto acepta opcionalmente `dialogueContext`: una lista por documento con `documentId`, `speakerReport` y `references`. Los informes de hablante deben proceder del mismo snapshot y revisión; las referencias pronominales conservan sus spans originales. El agregado devuelve comparaciones contextuales por capítulo y métricas de concordancia, discrepancia y ambigüedad.

Una coincidencia entre el hablante candidato y los antecedentes de «yo» puede corroborar el contexto, pero no confirma la identidad. Una discrepancia tampoco elimina candidatos. El módulo no convierte diálogo en transferencia de conocimiento, ni presupone que el interlocutor oyó, entendió o creyó la intervención.

## Ejecución

Desde `3/`:

```sh
npm run document:understand -- --input ./obra.json --pretty
```

También se admite stdin:

```sh
cat ./obra.json | npm run document:understand
```

La salida contiene `mode: "project"`, los informes por documento, continuidad, contexto global de acontecimientos, auditoría de cadenas de eventos y métricas agregadas.

## Reglas de interpretación y límites

- La continuidad entre capítulos usa IDs de entidad suministrados; no reconcilia identidades por sí sola.
- Cada evidencia conserva su documento y revisión; nunca se concatenan capítulos para fabricar offsets.
- La posición de un capítulo en el array no demuestra cronología diegética.
- Los vínculos causales entre capítulos solo se aceptan mediante anotaciones explícitas con evidencia verificable de ambos acontecimientos y del pasaje relacional; nunca se deducen del orden de capítulos.
- Causalidad y correlación permanecen separadas.
- La ausencia de un informe narrativo para un capítulo no demuestra que ese capítulo carezca de acontecimientos.
- Las comillas no determinan automáticamente al hablante.
- Las salidas de detección superficial permanecen como candidatos. La interpretación semántica requiere anotaciones válidas y revisión.
- Ejecutar los 30 códigos de idioma objetivo no equivale a validar precisión humana en los 30 idiomas.

## Prueba de regresión

`tests/analyze-document-understanding-cli.test.mjs` cubre el modo de proyecto, el paso de continuidad entre documentos, la salida CLI y el rechazo de evidencia perteneciente a otro proyecto.


## Vinculación de turnos de diálogo con acontecimientos

El orquestador acepta opcionalmente `dialogueEvents`, con turnos anotados que incluyen hablante, destinatario, cronología declarada, tipo de intervención y evidencia textual. El puente `bridgeNarrativeEventsToDialogue` busca acontecimientos del mismo documento y revisión cuyo tramo de evidencia contenga por completo el turno.

El resultado distingue evento contenedor único, varios eventos candidatos y turno sin evento contenedor. Una coincidencia única localiza el turno en el texto, pero no demuestra causalidad, comprensión del destinatario ni identidad verificada. No se deducen enlaces de pregunta-respuesta ni transferencia de conocimiento a partir de la cercanía.


## Auditoría de intercambios entre capítulos

Cuando `dialogueEvents` incluye respuestas con `linkedQuestionId` explícito, el orquestador ejecuta `auditNarrativeProjectDialogueExchanges` sobre todos los snapshots del proyecto. Esto permite localizar preguntas en capítulos distintos y revisar orden declarado, línea temporal y correspondencia de hablante/destinatario.

Los enlaces se clasifican como válidos, ambiguos, no encontrados, con línea temporal distinta, orden invertido/no resuelto o participantes incompatibles. La ausencia de una pregunta en el lote no demuestra que no exista en la obra. Un enlace estructural válido tampoco demuestra que la respuesta sea semánticamente adecuada ni que el destinatario haya comprendido la información.


## Alineación de diálogo y adquisición de conocimiento

Si se proporcionan simultáneamente `dialogueEvents` y `characterKnowledgeContext.knowledgeEvents`, el orquestador ejecuta `alignNarrativeDialogueWithKnowledge`. La comparación exige un `informationId` explícito en una respuesta o revelación, el mismo `knowledgeId` en un evento independiente de adquisición y coincidencia del destinatario con el personaje cuya adquisición se anotó.

El informe distingue adquisición posterior compatible, adquisición anterior, cronología o fuente incompatibles, evidencia ambigua, múltiples adquisiciones y ausencia de adquisición anotada. La compatibilidad temporal no demuestra que el diálogo causara la adquisición, ni que el personaje comprendiera, aceptara o recordara la información. Preguntas, secretos, negaciones y correcciones no se convierten automáticamente en transferencias.


## Relecturas retrospectivas de acontecimientos

La opción `interpretationRevisions` de `understandMultilingualProject` permite suministrar anotaciones explícitas de cómo una interpretación posterior recontextualiza, corrige, aclara, confirma o contradice una lectura anterior de un acontecimiento. Cada revisión identifica `interpretationId`, `targetEventId`, `priorInterpretationId`, tipo de relación, orden cronológico declarado, estado y evidencia textual exacta.

El informe comprueba que el acontecimiento objetivo exista en el contexto de obra, que la interpretación previa esté incluida y apunte al mismo acontecimiento, que la evidencia corresponda a los snapshots y que el orden declarado sea posterior. Las anotaciones de contradicción quedan para revisión humana. No se deduce contradicción por similitud o diferencia léxica, ni se decide automáticamente cuál lectura es verdadera.

Ejemplo conceptual: un capítulo presenta una puerta abierta; un capítulo posterior aporta una revelación que cambia la lectura de ese mismo acontecimiento. El sistema conserva ambos pasajes y su enlace explícito sin reescribir el acontecimiento original ni inferir quién lo causó.


## Comparación de afirmaciones por perspectiva y línea temporal

La opción `perspectiveClaims` de `understandMultilingualProject` activa la auditoría `claimPerspectiveAudit`. Cada afirmación incluye un `propositionId` editorial explícito, un `eventId` anclado en el contexto narrativo, perspectiva, línea temporal, fuente, polaridad, estado y evidencia exacta.

La auditoría solo marca `same-context-polarity-conflict` cuando afirmaciones positivas y negativas de la misma proposición y acontecimiento comparten la misma perspectiva y línea temporal declaradas, y ambas están respaldadas. Las diferencias de perspectiva, cronología o fuente se clasifican por separado. Las afirmaciones ambiguas, inciertas o sin contexto suficiente no reciben un veredicto forzado.

Ejemplo: el narrador afirma que la lámpara está encendida y Ana afirma que está apagada. Si ambas afirmaciones pertenecen a perspectivas distintas, se informa variación de perspectiva; no se declara contradicción factual automáticamente. Si la misma perspectiva y línea temporal contienen ambas polaridades, se genera una señal para revisión humana.

Los identificadores de proposición, acontecimiento, perspectiva y línea temporal deben proceder de anotaciones explícitas. El módulo no identifica proposiciones equivalentes por similitud textual ni determina quién dice la verdad.


## Expedientes de interpretación por acontecimiento

`understandMultilingualProject` genera ahora `eventInterpretationSynthesis`, un índice de expedientes por acontecimiento que enlaza evidencia del evento con relaciones temporales, vínculos causales, impactos en personajes, turnos de diálogo, grupos de afirmaciones por perspectiva y relecturas retrospectivas.

Cada expediente conserva IDs y evidencia de origen; no concatena spans de capítulos ni inventa una paráfrasis. Los turnos con ubicación ambigua quedan separados de los turnos ubicados de forma única. Los conflictos de afirmaciones, las revisiones retrospectivas dudosas y las causalidades ambiguas producen señales explícitas de revisión.

Contadores: `interpretedEventDossiers`, `eventsWithCausalContext`, `eventsWithDialogueContext`, `eventsWithPerspectiveContext` y `eventsRequiringInterpretiveReview`.

Este producto es una síntesis trazable de anotaciones existentes, no una decisión automática de verdad, causalidad no anotada, identidad entre capítulos ni estado mental de personajes.

## Trayectorias de personajes: cambios, decisiones y consecuencias

La entrada opcional `characterArcAnnotations` activa `characterArcSynthesis`. Cada anotación declara un personaje, un tipo (`state-change`, `decision` o `consequence`), un acontecimiento anclado, un orden cronológico y una línea temporal, además de evidencia exacta del snapshot. `relatedAnnotationIds` permite enlazar explícitamente una decisión con un cambio o una consecuencia.

El expediente ordena las anotaciones por cronología declarada y conserva los vínculos enlazados, ambiguos o ausentes. No completa relaciones por proximidad textual ni convierte una decisión seguida de una consecuencia en causalidad automática. Para afirmar causalidad debe existir además un vínculo causal independiente, auditado en el contexto de obra. Los IDs de personaje entre documentos requieren continuidad de identidad declarada y verificada fuera de esta síntesis.

Contadores: `characterArcDossiers`, `characterArcAnnotations`, `characterArcDecisions`, `characterArcConsequences` y `characterArcUnresolvedRelations`. La capa no deduce motivaciones, emociones, aprendizaje, intención o estados mentales.


## Entrada de asignaciones de participantes de diálogo desde Área 2

`understandMultilingualProject` acepta opcionalmente `dialogueParticipantAssignments`, el envelope serializado `narrative-dialogue-participant-resolution` del contrato `1.0.0`. El adaptador local `adaptNarrativeDialogueParticipantWire` verifica proyecto, documento, revisión, estado candidate, fuente narrator-reported, offsets UTF-16 y excerpt exacto contra cada snapshot. Las referencias pronominales sin resolver se convierten en `NarrativePronounReference` con lista de candidatos vacía, `candidateStatus: unresolved` y `resolutionStatus: not-confirmed`, y se incorporan al análisis documental correspondiente. No se vuelve a detectar pronombres ni se inventan antecedentes. Se rechazan spans duplicados y revisiones obsoletas. Los contadores `importedParticipantAssignments` e `importedUnresolvedPronounReferences` permiten auditar el material importado.


El adaptador también conserva por documento `status` (`complete` o `limit-reached`) y `processedInterventions`. Si algún productor informa `limit-reached`, el informe agregado se marca `partial`; no se interpreta un resultado truncado como ausencia de asignaciones. Esta condición tiene una prueba de regresión propia.


## Importación de candidatos pronominales producidos por Área 2

Además del envelope previo de asignaciones sin resolver, `understandMultilingualProject` acepta `pronounAntecedentDiscoveries`: pares `{ snapshot, discovery }` que contienen el resultado real de `discoverPronounAntecedentCandidates` de Área 2. El adaptador existente `adaptNarrativePronounAntecedents` valida extractor, versión, IDs, estado, candidatos y evidencias contra el snapshot. El proyecto exige que el snapshot importado coincida íntegramente en proyecto, documento, revisión, idioma, formato y texto; solo entonces incorpora las referencias al análisis de diálogo. Los informes se conservan por documento, incluso cuando tienen cero hallazgos. No se infiere un referente por proximidad ni se confirma correferencia.


## Orquestación de la tubería de comprensión candidata dentro del proyecto

Cada elemento de `documents` puede incluir `comprehensionDrafts` con borradores originales para los módulos de morfosintaxis, pragmática/figuración, sentidos léxicos contextuales/polisemia y relaciones léxicas. `understandMultilingualProject` ejecuta `analyzeMultilingualComprehensionCandidates` sobre el mismo snapshot y reutiliza el `MultilingualDocumentUnderstandingReport` recién generado para ese documento, evitando repetir el análisis base. El informe aparece en `comprehensionCandidatePipelines` con `documentId` y `revision`; los contadores `comprehensionCandidateDocuments`, `comprehensionCandidateModulesExecuted` y `comprehensionHumanReviewTasks` agregan cobertura y trabajo humano. La tubería sigue siendo candidata, no productiva: no confirma sentidos, gramática, interpretación cultural ni gold, y no ejecuta módulos para los que no se entregaron borradores.


### Validación reforzada al reutilizar el análisis base

Cuando se suministra `baseUnderstanding`, la tubería candidata exige coincidencia de proyecto, documento, revisión, idioma y formato de origen, además de que `integrity.utf16Length` coincida con la longitud UTF-16 del texto del snapshot. Esto evita reutilizar accidentalmente el análisis de otro formato o de un texto de longitud distinta. Esta comprobación no sustituye un hash del contenido: la identidad primaria sigue dependiendo del contrato de snapshot y sus metadatos.


### Cola de revisión humana a nivel de proyecto

El informe de `understandMultilingualProject` expone `comprehensionHumanReviewQueue`, una cola unificada que conserva por tarea el documento, revisión, módulo de origen y objeto de tarea tipado. Agrupa morfosintaxis, pragmática/figuración, sentidos léxicos contextuales y relaciones léxicas sin convertir candidatos en resultados confirmados. Su longitud coincide con `counts.comprehensionHumanReviewTasks`.
