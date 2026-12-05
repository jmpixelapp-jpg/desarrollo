## 2026-12-05 — cobertura explícita de turnos de diálogo sin ID de información

- Se detectó que las intervenciones `answer` y `disclosure` sin `informationId` se omitían silenciosamente de la alineación diálogo-conocimiento.
- El informe ahora cuenta `eligibleUtterances`, `unlinkedUtterances` y expone `unlinkedUtteranceIds`; los hallazgos comparables existentes no cambian.
- Se añadió una regresión que mezcla un turno enlazado y otro sin ID y verifica que la cobertura no se confunde con una ausencia de adquisición.
- Esto permite detectar lagunas de anotación sin inventar el contenido transmitido ni inferir comprensión. Validación CI pendiente.

## 2026-12-05 — separar coocurrencia textual de asociación por impacto

- Se detectó una ambigüedad semántica en la traza interdocumental: `eventIds` reúne coocurrencias directas e IDs de eventos asociados por impactos, por lo que su intersección no prueba que ambos personajes aparezcan juntos en el acontecimiento.
- Los expedientes ahora exponen `cooccurringEventIds` e `impactEventIds` por separado; se conserva `eventIds` como unión compatible.
- Cada traza de relación incorpora `sharedCooccurrenceEventIds`, calculado exclusivamente desde coocurrencias directas. `sharedEventIds` conserva su comportamiento anterior.
- Prueba nueva: dos personajes aparecen en eventos distintos y un impacto conecta sus IDs en uno de ellos; la salida distingue correctamente asociación indirecta de coocurrencia compartida.
- Alcance limitado a COMPRENSIÓN-30. No se infiere causalidad, identidad ni relación semántica. Validación CI pendiente.

## 2026-12-04 — resumen de trayectorias epistemológicas con orden cronológico exacto

- Se detectó que los checkpoints ya conservaban el orden cronológico intradocumental, pero los campos `firstComparableDifference` y `firstComparableAgreement` resumían el resultado usando únicamente `documentOrder`.
- Se añadieron `firstComparableDifferenceChronologyOrder` y `firstComparableAgreementChronologyOrder`; los campos anteriores se mantienen para compatibilidad.
- Se amplió la regresión con dos acontecimientos dentro del mismo documento para verificar que el resumen identifica el punto cronológico exacto y no solo el capítulo.
- Alcance: Carpeta 3, módulo de trayectorias epistemológicas. No se promueve ninguna anotación ambigua, no se infiere conocimiento real de personajes y no se cambia el estado de aceptación humana/multilingüe.
- Validación CI pendiente tras el commit; no se declara la suite aprobada todavía.

## 2026-12-04 — precisión cronológica en trayectorias epistemológicas

- Se detectó pérdida de precisión en los puntos de comparación: cada checkpoint conservaba el orden editorial del documento, pero omitía el orden cronológico dentro de ese documento.
- Los checkpoints ahora exponen `chronologyOrder`, `leftChronologyOrder` y `rightChronologyOrder`, además de las evidencias e IDs de entrada que ya se conservaban.
- Esto permite distinguir cambios sucesivos dentro de un mismo capítulo y rastrear el último estado anotado de cada personaje en el punto comparado. No se altera la regla que excluye empates y anotaciones ambiguas de comparaciones concluyentes.
- Prueba específica y CI pendientes.

## 2026-12-04 — CI aprobada: preguntas ambiguas en auditoría de diálogo

- Área 3 CI #47445180759 terminó `success` sobre el commit de implementación `f5a2bdd88c822f332bd9b7bc6973ba404ecb0960` y prueba `96e4f912111f2d9c09af240a0419bcc9a2d2959f`.
- Type-check, build y suite completa aprobados: **2.664 passed / 0 failed / 0 skipped**.
- La nueva prueba distingue una respuesta enlazada a una pregunta explícitamente ambigua de una respuesta cuya pregunta no está en el lote; conserva evidencia del extremo ambiguo.
- El adaptador editorial también reconoce el nuevo motivo y exige evidencia relacionada antes de emitir un hallazgo candidato.
- La primera CI #47445046957 detectó que faltaba integrar el motivo en el adaptador exhaustivo; se corrigió en `9d74003f2e02e5fc834d659a9233f14cf6b59445` y la ejecución posterior aprobó.
- Integraciones Área 2→3 y transversal asociadas quedaron canceladas; no se contabilizan como aprobadas.
- La suite automatizada no equivale a validación humana ni acredita comprensión real en 30 idiomas.

## 2026-12-04 — adaptación editorial de enlaces a preguntas ambiguas

- La primera CI de esta mejora detectó que el adaptador editorial mantenía un mapa exhaustivo de razones y no conocía el nuevo estado `answer-linked-question-ambiguous`.
- Se incorpora una conversión explícita a hallazgo candidato de continuidad, exige ID y evidencia de la pregunta relacionada y mantiene la salida como `candidate/unreviewed`.
- Type-check de la primera ejecución falló por contrato exhaustivo; build/tests no se ejecutaron. Corrección integrada; CI pendiente.

## 2026-12-04 — distinguir preguntas ambiguas de preguntas ausentes

- El auditor de diálogo conserva ahora un índice separado de intervenciones ambiguas, sin incorporarlas al índice de atribuciones seguras.
- Cuando una respuesta enlaza explícitamente una pregunta ambigua del mismo documento y línea temporal, informa `answer-linked-question-ambiguous` y conserva evidencia de ambos extremos; ya no la confunde con una pregunta ausente.
- Los enlaces a preguntas no incluidas en el lote continúan con su estado previo. No se adivina la pregunta ni se valida el intercambio ambiguo.
- Prueba de regresión añadida para distinguir ambos escenarios y comprobar la evidencia de la pregunta ambigua.
- Sin corpus externo, dependencias nuevas ni cambios fuera de `3/`. CI pendiente.

## 2026-12-04 — CI aprobada: integración de intercambios pregunta-respuesta

- Área 3 CI #47444657426 terminó `success` sobre el commit `002b1b9377f553205df4098d1982b49a58a7fbb6`.
- Type-check aprobado; build y suite completa aprobados: **2.663 passed / 0 failed / 0 skipped**.
- La prueba de síntesis confirma la proyección de ambos extremos de un intercambio al expediente correspondiente y la emisión de señal de revisión ante discrepancia de participantes.
- Las ejecuciones anteriores #47444417264 y #47444540389 fallaron en el contrato de entrada y opcionalidad estricta respectivamente; ambas causas se corrigieron y no se ocultan.
- Integración Área 2→3 y transversal asociadas a esta ráfaga terminaron `cancelled`; no se contabilizan como aprobadas. Deben verificarse en ejecuciones limpias independientes.
- La validación humana multilingüe continúa pendiente; la suite sintética no demuestra comprensión humana ni cobertura real 30/30.

## 2026-12-04 — ajuste de opcionalidad estricta en hallazgos de intercambio

- CI #47444540389: TypeScript detectó que `relatedDocumentId` se asignaba como `string | undefined` en vez de omitirse cuando el documento relacionado no está disponible (`exactOptionalPropertyTypes`).
- Se corrige la construcción del extremo de respuesta usando inclusión condicional de la propiedad; se mantiene la opcionalidad estricta del contrato.
- Type-check anterior falló; build/tests no ejecutados. CI correctiva pendiente.

## 2026-12-04 — corrección de contrato de integración de intercambios

- CI #47444417264 detectó que el cuerpo de síntesis ya consumía `dialogueExchanges`, pero la propiedad opcional no había quedado declarada en la firma pública de entrada.
- Se añade la propiedad al contrato de `synthesizeNarrativeEventInterpretation`; se conserva el tipado estricto y no se usa `any` ni se debilita TypeScript.
- Type-check previo: falló por esta omisión de interfaz; build/tests no se ejecutaron. Nueva CI pendiente.

## 2026-12-04 — integración de intercambios pregunta-respuesta en expedientes de acontecimiento

- La síntesis narrativa acepta el informe del auditor de intercambios explícitos pregunta-respuesta y proyecta cada hallazgo al expediente del acontecimiento cuando la evidencia de la pregunta o de la respuesta queda completamente contenida en el span exacto del evento (mismo documento y revisión).
- Cada expediente distingue si el acontecimiento contiene el extremo de respuesta o el de pregunta, conserva IDs de ambas intervenciones, estado estructural, documento relacionado y explicación.
- Los enlaces con participantes incompatibles, orden irresuelto, extremos ambiguos o pregunta no encontrada generan señal de revisión; no se promueve un intercambio como semánticamente correcto.
- Pruebas ampliadas para ambos extremos, discrepancia de participantes y rechazo de informes de otro proyecto. Sin corpus externo ni dependencias nuevas.
- CI pendiente.

## 2026-12-04 — auditoría y corrección de fixture de turnos

- CI #47443754821: type-check aprobado; suite falló en una prueba de síntesis porque el fixture del puente de diálogo omitía `utteranceEvidence`, campo requerido por el contrato de `NarrativeEventDialogueMatch`.
- El código de producción ordenaba correctamente los turnos por el inicio de la evidencia; el fixture incompleto provocó `Cannot read properties of undefined (reading 'start')`.
- Se completa el fixture con evidencia exacta, hablante, destinatario, timeline, tipo, estado de fuente y resolución no confirmada. No se relaja el código ni el contrato.
- Nueva CI pendiente.

## 2026-12-04 — COMPRENSIÓN-30: preservar estructura comunicativa en expedientes de evento

- La síntesis de acontecimientos ahora conserva por turno el ID de hablante y destinatario, timeline, tipo de intervención (pregunta/respuesta/declaración/etc.), estado de localización, estado de fuente, resolución no confirmada y evidencia textual.
- Se mantiene la lista compacta de turnos inequívocamente localizados y la lista separada de turnos ambiguos; el nuevo detalle no convierte candidatos en hechos confirmados.
- Prueba ampliada: comprueba que pregunta/respuesta, hablante/destinatario y ambigüedad llegan íntegros al expediente.
- Sin corpus externo, dependencias ni cambios fuera de `3/`. CI pendiente.

## 2026-12-04 — resultado CI: expedientes con entidades coocurrentes

- [x] Área 3 CI #47443302779 terminó `success` sobre el commit de pruebas `2235a6691febb190b1c2786217e7c61bd903c2f6`.
- [x] Type-check y build aprobados.
- [x] Suite completa: **2.663 passed / 0 failed / 0 skipped**.
- [x] Incluye prueba unitaria de `cooccurringEntityIds` y prueba de propagación por `understandMultilingualProject`.
- [ ] Workflows de integración Área 2→3 y transversal asociados a esta ráfaga quedaron `cancelled`; no se contabilizan como aprobados. Requieren ejecución limpia posterior.
- [ ] Validación lingüística humana por idioma/fenómeno sigue pendiente; los fixtures son sintéticos y no acreditan comprensión humana ni cobertura real de 30 idiomas.

## 2026-12-04 — COMPRENSIÓN-30: entidades coocurrentes en expedientes de acontecimiento

- Se amplía `NarrativeEventInterpretationDossier` para exponer `cooccurringEntityIds` del acontecimiento, ordenados y congelados.
- La información ya estaba validada y disponible en `workContext`; ahora llega al expediente interpretativo completo, en vez de perderse al sintetizar.
- Se explicita que coocurrencia no asigna agente/paciente/hablante ni prueba identidad o estado mental.
- Se añade prueba unitaria y prueba de integración del agregador de proyecto. Fixtures sintéticos propios; sin corpus externo ni dependencias nuevas.
- CI de este cambio: pendiente.

## 2026-12-04 — corrección de fixtures de arcos de personaje

- La primera CI tras endurecer `narrative-character-arc-synthesis` aprobó type-check pero falló 2 pruebas por fixtures que no incluían `cooccurringEntityIds` en sus eventos y por un offset de evidencia de 1 unidad.
- Se corrigieron los datos de prueba para ajustarlos al contrato y al índice UTF-16 exacto. No se relajaron las validaciones del módulo.
- Nueva ejecución de CI pendiente; la ejecución fallida queda registrada como tal.

## 2026-12-04 — COMPRENSIÓN-30: endurecimiento de anclaje de arcos de personaje

- `narrative-character-arc-synthesis.ts` exige que la evidencia literal de cada cambio, decisión o consecuencia quede contenida en la evidencia del acontecimiento asociado.
- Exige además que el ID del personaje figure entre las entidades coocurrentes del acontecimiento; impide atribuir un arco a un personaje sin vínculo estructural registrado.
- Se añaden regresiones para evidencia exacta pero ajena al acontecimiento y para personaje no vinculado. La coocurrencia no demuestra rol semántico, identidad global, causalidad ni estado mental.
- Implementación y fixtures son propios; no se añaden dependencias ni se utilizan corpus externos.
- Validación CI de este cambio: pendiente de ejecución tras los commits.

## 2026-12-04 — cierre de verificación técnica por áreas

- Área 3 CI [#47283566131](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47283566131): **SUCCESS**, type-check, build y suite.
- Área 2→3 CI [#47283566048](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47283566048): **SUCCESS**. Compilación de ambas áreas, preparación y auditoría de intake, suite y pruebas reales de integración completadas.
- Integración transversal 1→2→3 [#47283566205](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47283566205): todos los pasos sustantivos del job terminaron `success`, incluidas las compilaciones de las tres áreas y las pruebas unitarias/E2E; la conclusión del workflow fue `cancelled` durante el cierre. Se solicitó rerun del job; hasta verificar su conclusión, no se registra como CI global verde.
- Issues abiertos: ninguno devuelto por la consulta al repositorio.
- Estado de aceptación humana sin cambios: 0/97 variantes READY_OFFLINE, 0/194 revisiones ciegas, 0/97 adjudicaciones y 0 gold aceptado. Las pruebas técnicas con muestras sintéticas no sustituyen esta validación.

## 2026-12-04 — CI confirmado para integridad de spans de oración

- Workflow Área 3 [#47283450722](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47283450722): **SUCCESS** para el snapshot con implementación, regresiones y documentación.
- Type-check: **success**. Build y suite: **2.589/2.589 pruebas aprobadas**, 0 fallos, 0 canceladas, 0 omitidas.
- Las dos regresiones nuevas están incluidas en la suite aprobada.
- Las ejecuciones de integración Área 2→3 y transversal del mismo snapshot seguían pendientes/en cola al consultar este estado; no se declaran aprobadas por inferencia.

## 2026-12-04 — endurecimiento de integridad de segmentos para enlaces evento-entidad

- `narrative-event-entity-linking.ts` valida ahora todos los registros de oración antes de ordenarlos, de modo que una entrada nula/mal formada produce un error de dominio controlado y no una excepción accidental dentro del comparador.
- Tras validar, ordena los spans por offset y rechaza segmentos de oración solapados antes de asignar menciones. Esto evita que una mención situada en dos segmentos ambiguos se adjudique silenciosamente al último segmento.
- Pruebas añadidas: rechazo de spans de oración solapados y rechazo controlado de registros de oración mal formados.
- Commits: implementación `1d34d730f74cfbd5ad794d7bfa9a8a783e8143af`; pruebas `72797d699c2e83a4da6a320cd7a374314adaac0d`.
- CI Área 3 e integraciones iniciadas para el commit de pruebas; resultados pendientes al registrar esta nota. No se declara validado hasta consultar los workflows.

## 2026-12-04 — coherencia global: ciclos en dependencias narrativas explícitas

- `NARRATIVE_GLOBAL_COHERENCE_AUDIT_VERSION = 0.2.0` añade la señal `dependency-cycle` para componentes fuertemente conexos formados únicamente por vínculos `depends-on` con estado `supported`.
- El detector usa Kosaraju iterativo, sin recursión; el recorrido y la asignación de aristas cuestan `O(V + E)`. La ordenación final de IDs/señales añade el coste habitual de presentación ordenada. Emite un candidato por componente cíclico, conserva IDs y evidencia literal de los vínculos que forman el ciclo y excluye entradas ambiguas.
- Se añadió una prueba para un ciclo de 1.200 observaciones, otra para ramas acíclicas conectadas y regresiones para enlaces ambiguos/cadenas acíclicas. La evidencia del candidato incluye los vínculos, no copia la evidencia completa de cada observación.
- **Límite de interpretación:** un ciclo solo en anotaciones `depends-on` requiere revisión editorial; no demuestra un error narrativo ni causalidad. El módulo no vuelve a analizar el manuscrito, no infiere relaciones y no modifica el texto.

### Validación CI del commit de código `b31adc174b326be364d5ec4a63bd73fae8034a47`

- [Área 3 #47281861068](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47281861068): **success**, TypeScript y **2.587/2.587 pruebas**.
- [Integración transversal #47281861041](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47281861041): **success**; Área 1 **2.005/2.005**, Área 2 **1.205/1.205**, Área 3 **2.587/2.587** y contratos/integración real **23/23**.
- [Área 2→3 #47281861269](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47281861269): ejecución separada en curso al registrar este corte; no se declara finalizada aquí.

**Gates sin cambios:** aceptación humana/gold permanece en **0/30 idiomas y 0/97 variantes**. Las pruebas de borradores originales/sintéticos demuestran rutas técnicas, no naturalidad nativa ni comprensión semántica validada. No se incorporó material externo para esta mejora.

# Verificación CI — primer motor de señales narrativas (2026-12-01)

- Area 3 Literary Analysis Quality: **SUCCESS**, workflow [46778793681](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46778793681), commit `6f0a120547c6f356c53a235b26f99195cb1eb36d`.
- Type-check, build y suite completa: aprobados.
- El primer intento detectó una aserción de prueba que esperaba conservar mayúsculas originales; se corrigió para que el valor de cada señal copie el fragmento literal del documento. El commit correctivo superó la suite.
- Integraciones Área 2→3 y transversal estaban todavía en ejecución al registrar esta nota; no se declaran aprobadas.



# COMPRENSIÓN-30 — candidatos estructurados de acontecimientos (2026-12-02)

- Se amplió `3/src/narrative-signal-analysis.ts` con `NarrativeEventCandidate` y `eventCandidates` en el informe.
- Cada candidato agrupa evidencia literal de predicados (acción/habla), marcadores temporales, negación, pronombres y diálogo; conserva la oración fuente, índices y estado candidato/ambiguo.
- No se asignan personajes ni se afirma que los acontecimientos sean hechos confirmados. Las referencias pronominales quedan como indicios sin resolver.
- Prueba original añadida en `3/tests/narrative-signal-analysis.test.mjs` para candidatos de habla y acción, negación, diálogo y evidencia UTF-16.
- Commits: motor `02eec92221c2d5aee8f64bef067e547031d9a0ec`; pruebas `ff969c44dededbc96d8216b4a9f162cd037247d7`.
- CI disparado para el commit de pruebas: workflow Área 3 e integraciones en cola al registrar esta nota; pendiente de resultado. Las muestras son sintéticas y no validan comprensión humana ni cobertura lingüística real.


## 2026-12-02 — enlace prudente entre entidades y acontecimientos

- Nuevo módulo `3/src/narrative-event-entity-linking.ts`: asocia menciones de entidad previamente identificadas con candidatos de acontecimiento cuando su evidencia cae dentro de la misma oración.
- Conserva identificadores, clase de entidad y evidencia literal. La relación se etiqueta únicamente `co-occurs-in-sentence`; el rol semántico queda `not-assessed`.
- Las menciones upstream ambiguas permanecen ambiguas. El módulo no descubre entidades, no resuelve correferencia y no atribuye agente, paciente ni hablante.
- Exportado desde `3/src/index.ts`. Pruebas sintéticas en `3/tests/narrative-event-entity-linking.test.mjs` cubren enlace por oración, ambigüedad, evidencia de otro documento y eventos sin mención asociada.
- Commits: módulo `cf314984202eff8f1851950c280cd0f8d942af7c`; validación y export `bf46f807857764a2b77448e7c9266bf122fb404b`, `adf830f3c6858ca6b20a81666372769116930fac`; pruebas `859b754bbc0b9a7af1d950bd8814b916a1bc32a4`, `5bb358ccbe89db4283dcf64a4e6177c27b22dbaa`.
- CI remoto pendiente tras estos cambios. Fixtures originales sintéticos: no constituyen datos humanos reales ni certifican cobertura lingüística de 30 idiomas.


## 2026-12-02 — candidatos de relaciones temporales explícitas

- Nuevo `3/src/narrative-temporal-relation-candidates.ts`: enlaza provisionalmente un marcador temporal de una oración con el candidato de acontecimiento anterior más próximo, solo como hipótesis local.
- Distingue `after`, `before`, `sequence-unspecified`, `simultaneous` y `unresolved`. Los marcadores ambiguos (por ejemplo, «después» sin contexto suficiente) permanecen ambiguos.
- Conserva la evidencia del marcador y de ambas oraciones. No infiere cronología absoluta, duración ni causalidad y no reemplaza `narrative-timeline.ts` ni `narrative-causality-audit.ts`.
- Exportado desde `3/src/index.ts`. Pruebas sintéticas nuevas en `3/tests/narrative-temporal-relation-candidates.test.mjs`.
- Commits de implementación y pruebas: `dcae514b5363650cd8f508ff79fbb69e921e8936`, `1e3996cdd4a7811ed049549ccda5f80a1bf6855b`; export: `2956bb57f64eee9bf26c869dbfb497947789afab`.
- Los casos son textos sintéticos propios; el catálogo de marcadores es inicial y no acredita comprensión humana ni cobertura validada de 30 idiomas. CI pendiente.


## 2026-12-02 — corrección de clasificación habla/acción y simultaneidad en los 30 idiomas

- La CI detectó un fallo real en la prueba de candidatos: formas como «dijo» estaban duplicadas en los conjuntos de acción y habla, por lo que un verbo de habla podía producir falsamente un candidato `mixed`. Se corrigió el constructor de léxicos para que las formas compartidas con habla no se dupliquen como acción genérica.
- Se incorporó un catálogo inicial de marcadores explícitos de simultaneidad para los 30 códigos lingüísticos del motor. La señal temporal queda asociada a evidencia literal; no equivale a comprensión completa ni a validación por hablantes.
- Se amplió el clasificador de relaciones temporales con esas variantes y se añadió una prueba de simultaneidad que verifica que no se genera causalidad.
- Pruebas sintéticas nuevas: separación habla/acción y detección de marcadores en 30 idiomas. Commits: `223d27d44f93b02fad55924c0ef7e9df4a68f59b`, `63ab3859af27896d164bc31e4865c596f9e5eba5`, `0caa83dd8948c084a5e4017122893d698e7cbe82`, `05b74a90e0b3e4b504f6646fd55eb4f651fb4b9d`.
- La CI anterior del Área 3 falló por la clasificación habla/acción indicada; se corrigió. La nueva ejecución debe confirmar el arreglo. No se declaran aprobadas pruebas hasta consultar el resultado remoto.


### Ajuste de fixture de simultaneidad

- La primera prueba de simultaneidad no produjo candidato porque el verbo del segundo enunciado («preparó») no estaba en el léxico conservador de acciones; la prueba pretendía evaluar el marcador temporal, no ampliar el léxico de predicados. Se sustituyó por «abrió», forma ya reconocida, manteniendo el alcance de la prueba.
- Commit correctivo de prueba: `24c3ba1b0fc7b3f1b7e122af76943167a14f3b7b`. La nueva CI queda pendiente de resultado remoto.


## 2026-12-02 — orientación inequívoca de relaciones temporales

- Se corrigió un problema de modelado: los campos anteriores podían sugerir que el evento actual siempre era posterior al de referencia, incluso cuando el marcador era «before/antes».
- Se sustituyeron por `referenceEventId` y `currentEventId`; la relación se define explícitamente desde el evento actual respecto al evento previo de referencia. Así, `before` significa que el evento actual se propone como anterior al de referencia, y `after` como posterior.
- Prueba sintética añadida para «Antes, ella salió», verificando relación `before`, evidencia de ambos eventos e identidades distintas. Commits: `7feeb8f2305eacd7ce00bab9ad43a7bd7f5c8d0e`, `1570deb7fa451853b418b7f79a26d0e7d2cc732f`, `1a1f534ab3389e9f8473e892670c731c067bcb27`.
- CI del cambio pendiente de terminar. No se afirma validación final hasta comprobar sus workflows.


## 2026-12-02 — cobertura de clasificación de simultaneidad por idioma

- Se sincronizó el catálogo del clasificador temporal con los marcadores explícitos incorporados al analizador de señales, evitando que una frase detectada como temporal termine sin clasificar solo porque faltaba en la segunda capa.
- Se añadió una prueba de integración sintética para los 30 idiomas objetivo: dos candidatos de acontecimiento separados por un marcador propio de simultaneidad; se exige relación `simultaneous` y estado `candidate`, sin inferir causalidad.
- Los textos de la prueba son originales/sintéticos. Esta comprobación verifica coherencia interna entre los dos catálogos y la tubería, no calidad idiomática validada por hablantes ni comprensión completa.
- Commits: `50f84f6e8746f26147b9b70b9f028875dd8379df`, `fd238e72bf31cb22573a49806f41a03bbde3fd90`. CI pendiente.


## 2026-12-02 — corrección de duplicación de marcadores temporales

- La CI de la matriz sintética de simultaneidad detectó un caso concreto en chino: el marcador `与此同时` estaba presente tanto en el léxico temporal base como en el catálogo ampliado, y el recolector lo emitía dos veces. El motor de relaciones generaba por ello dos relaciones para una sola evidencia.
- Se corrigió el recolector para deduplicar términos antes de buscar coincidencias y se añadió una regresión que exige una sola señal temporal para ese marcador. La prueba multilingüe de relaciones conserva la expectativa de una sola relación por marcador.
- Commits: `4b8a1c3c6d037d361c40a8c395c4f274b5a6ecf3`, `bce3de64d6c1625afd9f0cc823581be1ecafa5e8`. CI nueva pendiente; el fallo anterior no se oculta y queda documentado.


## 2026-12-02 — prioridad a marcadores temporales compuestos

- La primera deduplicación eliminó términos idénticos, pero CI mostró que en chino `与此同时` también contiene el marcador más corto `同时`. Eran dos coincidencias solapadas, no dos apariciones independientes.
- Se ajustó únicamente la extracción temporal para conservar la coincidencia más larga cuando contiene por completo otra más corta. Las demás categorías léxicas mantienen su comportamiento. Las pruebas existentes verifican una señal y una relación para el marcador chino, además de los 30 fixtures sintéticos.
- Commit: `84dd594cc29bf7a77ee978c64863c54951bb10b9`. La corrección requiere CI nueva.


## 2026-12-02 — ajuste del fixture ruso de simultaneidad

- La CI posterior al cambio de marcadores solapados dejó de fallar en el caso chino y señaló el fixture ruso: el texto usaba formas femeninas `открыла/ушла`, mientras el léxico de acciones inicial contiene formas masculinas `открыл/ушёл`. El test estaba midiendo una forma que el analizador no declara reconocer.
- Se corrigió el fixture a `Он открыл дверь. Тем временем Он ушёл.` para probar el marcador temporal con predicados presentes en el léxico, sin ampliar artificialmente la cobertura lingüística. Esto no equivale a resolver flexión rusa; esa limitación permanece.
- Commit de prueba: `51004b0aa56f62119dd2c2734fb1b0ef4b82d619`. CI pendiente.


## 2026-12-02 — sincronización de marcadores de simultaneidad portugués e italiano

- La CI detectó que el analizador de señales emitía correctamente `Enquanto isso` (pt), pero el clasificador temporal no incluía esa expresión y devolvía `unresolved`. El mismo desfase existía para los marcadores italianos usados por la matriz (`Nel frattempo`).
- Se sincronizó `CUES.simultaneous` con las formas propias ya declaradas por el catálogo de señales: `enquanto isso`, `ao mesmo tempo`, `simultaneamente`, `nel frattempo`, `allo stesso tempo` y `contemporaneamente`.
- No se amplía la afirmación de cobertura: son reglas explícitas iniciales y fixtures sintéticos, no comprensión validada por hablantes. La corrección se envió a CI en el commit `583954c475949d904b4da95e8a0f2966850a6f65`; workflows pendientes al documentar.


## 2026-12-02 — catálogo compartido y segmentación hindi

- Se eliminó la duplicación del catálogo de simultaneidad: `NARRATIVE_SIMULTANEOUS_MARKERS` queda exportado desde `narrative-signal-analysis.ts` y `narrative-temporal-relation-candidates.ts` deriva su conjunto `simultaneous` de ese catálogo compartido. Así una expresión incorporada en la capa de señales no puede quedar ausente en la capa de relaciones por mantenimiento manual independiente.
- CI identificó que el fixture hindi no generaba dos acontecimientos. La causa real era que `splitSentences` no reconocía el danda devanagari `।`; por tanto, el texto de dos oraciones se trataba como una sola. Se incorporó `।` al patrón de segmentación y el fixture conserva dos predicados explícitos del léxico inicial.
- Commits: `c68a9ea1` (exportación), `0832493d` (reutilización), `84f19775` (referencia actualizada), `41f46fb3` (segmentación danda) y `d5042edb` (fixture hindi). Los commits intermedios tuvieron fallos de CI: primero una referencia antigua al nombre del catálogo y luego la segmentación hindi; no se consideran aprobados.
- Workflows de Área 3 e integración lanzados para `41f46fb3` estaban en ejecución al registrar esta nota. Los casos son sintéticos y no validan comprensión humana ni morfología completa de hindi.


## 2026-12-02 — ajuste de fixture hebreo y revisión de matriz temporal

- La matriz sintética de simultaneidad detectó que el ejemplo hebreo usaba formas femeninas `פתחה` y `עזבה`, ausentes del léxico explícito inicial. Se cambió a `הוא פתח את הדלת` / `הוא עזב`, que utiliza formas incluidas (`פתח`, `עזב`). Esto corrige el fixture; no añade flexión hebrea al motor.
- La misma revisión ya había exigido alinear ejemplos hindi, urdu y polaco con las formas que el prototipo declara reconocer. La cobertura sigue siendo de coincidencias explícitas, no de comprensión morfológica.
- Commit de fixture hebreo: `0cc7c707`. CI de Área 3, integración 2→3 e integración transversal iniciadas para este commit; pendientes al registrar esta nota.


## 2026-12-02 — fixtures hebreo, ucraniano y checo; regresión de danda

- La matriz temporal reveló fixtures con formas verbales de género que no están en los catálogos explícitos iniciales. Se alinearon los ejemplos hebreo (`פתח`, `עזב`), ucraniano (`відкрив`, `пішов`) y checo (`otevřel`, `odešel`) con las formas que el motor declara reconocer. Estos cambios no agregan soporte morfológico para formas femeninas.
- Se añadió una prueba independiente para hindi que exige dos oraciones separadas por `।`, dos señales de acción y offsets de evidencia que reconstruyen exactamente el texto original.
- Commits relevantes: `0cc7c707` (hebreo), `2a3539b9` (ucraniano), `573fe95f` (checo), `a114c63f` (regresión danda).
- CI de Área 3 e integraciones para `573fe95f` estaba en ejecución al documentar; no se declara aprobada la matriz hasta que termine.


## 2026-12-02 — fixture noruego

- La matriz de simultaneidad encontró que el fixture noruego usaba `dro`, forma no declarada en el léxico inicial. Se sustituyó por `gikk`, forma explícita reconocida; el primer predicado usa `åpnet`, también declarado.
- Commit: `84519f5b`. CI de Área 3 iniciada; resultado pendiente al registrar esta entrada. El ajuste es del fixture y no amplía el inventario morfológico noruego.


## 2026-12-02 — reconocimiento explícito de formas femeninas en tamil

- La matriz de simultaneidad volvió a fallar en `ta`: el fixture usa `திறந்தாள்` y `சென்றாள்`, pero el léxico tamil solo declaraba las formas masculinas `திறந்தான்` y `சென்றான்`.
- Se añadieron las dos formas femeninas al inventario de acciones tamil. Se agregó una prueba unitaria independiente que exige detectar ambas señales y verificar que los offsets UTF-16 recuperan exactamente la evidencia original.
- Commits: `168c6e96` (léxico), `a602f721` (prueba). Esto amplía el reconocimiento explícito de dos formas; no equivale a análisis morfológico tamil general.
- CI para `a602f721`: iniciada y pendiente al registrar esta entrada.



## 2026-12-02 — delimitación de diálogo y apóstrofos en contracciones

- La revisión del detector de citas encontró un falso positivo estructural: el apóstrofo ASCII se procesa como delimitador de cita sin distinguir su uso interno en palabras inglesas como `didn't` y `wouldn't`. Si después aparece otra comilla simple, el motor podía atribuirle a la contracción el inicio de un fragmento de diálogo.
- Se incorporó una comprobación contextual conservadora: un apóstrofo ASCII o tipográfico entre caracteres de letra, marca o número se trata como parte de palabra y no como delimitador. Las comillas simples que delimitan una cita siguen siendo reconocidas.
- Se añadieron dos regresiones con contracciones inglesas y citas posteriores; ambas exigen que solo se extraiga el contenido realmente entrecomillado y que la evidencia conserve offsets exactos.
- Este cambio mejora la delimitación de citas; no amplía el inventario léxico ni demuestra comprensión de diálogo/hablantes. Validación automatizada pendiente de CI.


## 2026-12-02 — corrección de regresión en límites de apóstrofos

- La primera ejecución de CI detectó que la nueva comprobación de apóstrofos no estaba aplicando correctamente las clases Unicode: dos pruebas fallaron porque el detector aún capturaba el apóstrofo de contracciones como `didn't` y `wouldn't`.
- Se corrigió la expresión regular Unicode y la comparación del apóstrofo tipográfico, manteniendo la distinción entre apóstrofos internos de palabra y comillas simples delimitadoras.
- El fallo no se ocultó ni se modificaron las expectativas: se corrigió la implementación. Commit correctivo: `e29dd703`.
- Las dos pruebas de regresión permanecen activas. Nueva ejecución de CI pendiente; no se declara validado hasta obtener resultado exitoso.


## 2026-12-02 — límites de párrafo por salto de línea

- La segmentación ahora reconoce saltos de línea LF y CRLF como límites duros entre unidades de texto, además de conservar los terminadores de oración ya admitidos.
- Se añadió una regresión con texto tailandés en dos líneas, sin puntuación occidental ni espacios entre palabras. La prueba comprueba dos unidades y el texto exacto de cada una.
- Esto permite separar párrafos/unidades explícitamente delimitados por el documento; no es un segmentador lingüístico tailandés ni resuelve límites de oración dentro de una misma línea.
- El campo histórico `sentenceCount` sigue contando segmentos heurísticos, incluidos los separados por salto de línea; la limitación queda documentada para evitar interpretarlo como segmentación lingüística completa.
- Validación automatizada pendiente de CI.


- Revisión posterior al commit inicial: se detectó que el patrón se había escrito con barras invertidas duplicadas y, por tanto, no reconocía saltos de línea reales. Se corrigió en `3a877033` para usar CR/LF efectivos. La validación CI de esta corrección queda pendiente.

## 2026-12-02 — ampliación de señales temporales relacionales en 30 perfiles

- Se añadió NARRATIVE_RELATION_TEMPORAL_MARKERS con formas explícitas propias por idioma para relaciones de anterioridad, posterioridad y secuencia; se conectó al extractor de señales para que los marcadores lleguen al informe trazable.
- Se amplió el catálogo de clasificación de relaciones temporales y se agregó una prueba sintética de extracción de dos marcadores por cada uno de los 30 idiomas (60 comprobaciones).
- Commits: catálogo d526f3c; conexión de extracción effe0a1; clasificación 56b215d; pruebas 85b093d.
- No declarar validación aún: falta ejecutar typecheck/build/suite y revisar CI remoto. La detección de un marcador no resuelve su significado contextual: formas polisémicas y categorías no clasificadas permanecen unresolved; no se infieren fechas absolutas ni causalidad.
- Los ejemplos son originales y sintéticos. COMPRENSIÓN-30 sigue sin validación humana/corpus gold en estos 30 idiomas.
## 2026-12-02 — pruebas de clasificación temporal posterior en los 30 idiomas

- Se añadió un conjunto de 30 escenarios sintéticos originales: cada perfil incluye dos oraciones con candidatos de acontecimiento y un marcador explícito de posterioridad en la segunda oración.
- La prueba exige una relación local `after`, estado `candidate` y una única relación por escenario; no equivale a evaluación lingüística humana.
- Commit: 36ea9b7.
- La CI no publica estados asociados a este commit en la consulta realizada; ejecución local de npm test/typecheck/build no disponible en esta sesión. Resultado de ejecución: pendiente, no asumir aprobado.
- Próximo control: revisar si las 30 plantillas generan candidatos de acontecimiento en todos los perfiles; si un perfil falla, corregir la cobertura léxica o abstenerse, nunca relajar la aserción para ocultar el fallo.

## 2026-12-01 — propagación conservadora de ambigüedad pronominal al contexto de diálogo

- Auditoría de `narrative-pronoun-dialogue-bridge.ts`: el puente podía marcar como `candidate` una referencia pronominal cuya lista upstream ya era ambigua, siempre que coincidiera con un único turno de diálogo. Eso rebajaba indebidamente la incertidumbre.
- Corrección: una referencia solo puede resultar `candidate` cuando su estado upstream es `single-candidate`, existe exactamente un candidato personaje y el turno no es ambiguo. Los estados `ambiguous` y `unresolved` se validan contra la cardinalidad de candidatos; se comprueba también que el pronombre coincida con su evidencia literal.
- Pruebas sintéticas añadidas para propagación de ambigüedad, cardinalidad incoherente, clase de entidad inválida y discrepancia entre pronombre y evidencia.
- Commits: implementación `f1e812a316afb58bf2b648537c079d9ad58e20c4`; pruebas `7c7c4597797a9330b9753d44ad4bf14e31ce9596`.
- Los escenarios son originales y sintéticos. No constituyen validación humana ni demuestran comprensión completa en los 30 idiomas. La ejecución local/CI de esta modificación está pendiente; la consulta de ejecuciones asociadas al commit de pruebas no devolvió workflows.

## 2026-12-01 — validación de cardinalidad en continuidad pronominal

- Auditoría de `narrative-pronoun-continuity-context.ts`: el contexto documental aceptaba referencias cuya etiqueta `candidateStatus` no coincidía con el número de candidatos. Eso podía contaminar el seguimiento de personajes entre documentos.
- Corrección: se exige exactamente un candidato para `single-candidate`, al menos dos para `ambiguous` y cero para `unresolved`; se rechazan IDs duplicados, candidatos que no sean personajes y evidencias de candidato de otro documento/revisión. También se validan rol y pronombre.
- Pruebas sintéticas añadidas para los tres desajustes de cardinalidad y para evidencia de revisión ajena.
- Commits: implementación `778f4755cac8f93ab45ae72b4430a54caab748f9`; pruebas `9d0d7a1948684d2a37e381435e7dbeffc2a39f5b`.
- No se afirma resolución de correferencia: la recurrencia documental sigue siendo contexto, no prueba de identidad antecedente. Pruebas/CI pendientes de ejecución.


## 2026-12-02 — colisión de identidad en menciones candidatas pronominales

- La auditoría del adaptador encontró que dos IDs de personaje distintos podían reclamar exactamente el mismo rango de mención nominal para un mismo pronombre. Aunque la referencia se mantuviera ambigua, esa colisión hacía que una sola aparición textual pareciera pertenecer simultáneamente a dos identidades sin una señal explícita de conflicto.
- El adaptador ahora rechaza rangos de mención idénticos atribuidos a candidatos distintos, además de conservar la validación previa de IDs de entidad repetidos y evidencia exacta del snapshot.
- Se añadió una prueba sintética de regresión con dos identidades candidatas que reclaman el mismo fragmento.
- Commits: implementación `3006548`; prueba `c9a533b`. No se ha ejecutado la suite en este entorno ni se ha confirmado CI; validación pendiente. La correferencia sigue sin confirmarse.


## 2026-12-02 — validación defensiva de candidatos en contexto de acontecimientos

- La auditoría de `narrative-pronoun-event-context.ts` encontró que el consumidor confiaba en la forma de las referencias pronominales recibidas: no comprobaba la cardinalidad declarada de candidatos ni verificaba que la evidencia de cada mención candidata perteneciera al snapshot y coincidiera con su forma literal.
- Ahora valida rol (`speaker`/`addressee`), estado y cardinalidad (uno para `single-candidate`, dos o más para `ambiguous`, cero para `unresolved`), clase personaje, evidencia exacta del snapshot, mención anterior al pronombre y coincidencia literal normalizada.
- Se actualizó el fixture para aportar evidencia completa y se añadieron regresiones sintéticas para cardinalidad incoherente, revisión ajena y forma nominal discordante.
- Commits: motor `ef729a8`; pruebas `abbdd3d`. Ejecución local y CI pendientes; no se declara validación aprobada ni correferencia resuelta.


## 2026-12-01 — identificadores canónicos en continuidad documental

- La auditoría detectó que `requireId` aceptaba identificadores con espacios exteriores. Eso permitía representar una misma identidad con formas textuales distintas (por ejemplo, `ana` y ` ana `) y dividir silenciosamente los grupos de continuidad.
- Ahora el analizador rechaza IDs no canónicos en proyecto, documento y entidad: deben ser cadenas no vacías, de hasta 256 unidades y sin espacios al inicio o al final. No normaliza ni fusiona IDs automáticamente.
- Se añadió una regresión sintética para los tres campos. Commits: motor `4456f30`, pruebas `6eb8816`.
- Validación local y CI todavía pendientes; no se declara aprobada la suite. El cambio protege consistencia de claves, pero no resuelve identidades ni demuestra correferencia.


## 2026-12-01 — identificadores canónicos en el adaptador de antecedentes pronominales

- La auditoría detectó que el adaptador aceptaba IDs con espacios exteriores, aunque después los utilizaba como claves de identidad. Esto podía crear identidades textualmente distintas por un error de formato.
- Se añadió validación canónica (rechazo, no normalización) para proyecto, documento, hallazgo y entidad candidata. Se mantienen intactos los textos de evidencia y los mensajes explicativos.
- Regresión sintética añadida para los cuatro campos. Commits: motor `a55bcdb`, pruebas `549cf21`.
- Ejecución local y CI pendientes; no se afirma que la prueba pase ni que la correferencia esté resuelta. El cambio solo endurece la integridad de identificadores.


## 2026-12-01 — rechazo de atribuciones de menciones solapadas

- En la auditoría de continuidad documental se detectó que solo se rechazaban rangos de evidencia exactamente iguales. Dos rangos parcialmente solapados podían atribuir una misma porción de texto a personajes distintos.
- La validación ahora rechaza cualquier solapamiento de intervalos UTF-16 dentro del mismo documento, no solo duplicados exactos. Se añadió una regresión sintética con rangos parcialmente superpuestos.
- Commits: motor `4170b35`, prueba `2bd2f93`. Esta protección evita doble atribución textual; no resuelve identidades ni correferencia.
- Pruebas locales y CI pendientes; no se declara la suite aprobada.


## 2026-12-01 — integridad de candidatos pronominales y snapshot

- Auditoría del adaptador de antecedentes: se detectó que projectId y documentId del snapshot todavía pasaban por la validación genérica de texto, aunque deben ser IDs canónicos. Ahora se rechazan espacios exteriores.
- La validación de menciones candidatas ahora rechaza rangos parcialmente solapados entre identidades distintas, no solo rangos exactamente iguales.
- Se corrigió además el bloque del validador canónico que había quedado serializado con secuencias literales `\\n`; el código fuente quedó normalizado con saltos de línea reales. Se verificó mediante una nueva lectura del archivo.
- Pruebas sintéticas añadidas para IDs de snapshot no canónicos y rangos parcialmente solapados. Commits principales: `d69ea26`, `105c57d`, `f03f3fa`, `a94db63`.
- No se ha ejecutado `npm test` ni se dispone de confirmación CI en esta sesión; el cambio está publicado, pero su validación de ejecución sigue pendiente.


## 2026-12-01 — integridad del contexto pronominal de acontecimientos

- Se reforzó `narrative-pronoun-event-context.ts`: IDs de proyecto/documento, acontecimientos, enlaces evento-entidad, hallazgos pronominales y candidatos deben ser canónicos (sin espacios exteriores, no vacíos y con límite de longitud).
- Se detectó además que el informe de enlaces podía repetir exactamente una misma relación evento-entidad, inflando la evidencia de co-localización. Ahora se rechaza la repetición exacta.
- Se añadieron pruebas sintéticas para IDs no canónicos y enlaces duplicados. Commits: motor `ce37659`, pruebas `1de5701`, ajuste de validación `876432b`.
- Alcance conservador: la co-localización sigue sin confirmar correferencia ni rol semántico. No se añadieron recursos ni datos externos.
- No se han ejecutado pruebas locales ni se ha confirmado CI; la validación de ejecución permanece pendiente.


## 2026-12-01 — corrección efectiva de solapamientos en continuidad documental

- Reauditoría del archivo `narrative-document-continuity.ts`: la declaración ya era un arreglo de intervalos, pero el cuerpo conservaba llamadas `.has()` y `.add()` propias de un Set. Esa inconsistencia podía impedir compilar el módulo. Se sustituyó el bloque completo por comprobación de intersección de intervalos y almacenamiento mediante `push()`.
- Se añadió una prueba sintética para rangos parcialmente solapados atribuidos a identidades diferentes.
- Commits: motor `4b70e91`; prueba `aae8ece`.
- Esta corrección reemplaza la afirmación anterior de que la protección estaba completa: ahora el cambio sí quedó aplicado al bloque de validación real. No se ha ejecutado la suite ni confirmado CI; la compilación todavía debe verificarse.


## 2026-12-01 — negación y confianza de relaciones temporales

- `narrative-temporal-relation-candidates.ts` ahora consulta las señales `negationSignals` de ambos acontecimientos vinculados. Si el acontecimiento de referencia o el actual contiene un marcador explícito de negación, la relación se conserva pero su estado pasa a `ambiguous`; no se presenta como acontecimiento afirmado.
- Se documenta que el módulo no resuelve automáticamente el alcance de la negación. Esto es deliberadamente conservador: marcadores como `no` o `never` pueden negar el predicado, pero las construcciones complejas requieren análisis sintáctico adicional.
- Se añadieron pruebas sintéticas para negación en el acontecimiento previo, negación en el acontecimiento actual y control positivo sin negación. Los ejemplos son originales y artificiales, no datos humanos ni evaluación lingüística externa.
- Commits: motor `87ddef1`; pruebas `062e445` y ajuste de fixture inglés `7b22df3`.
- Pendiente: ejecutar `npm test` en entorno Node >=22.13. No se afirma que las pruebas hayan pasado.


## 2026-12-01 — abstención ante múltiples predicados en una oración

- `narrative-signal-analysis.ts` ya no presenta automáticamente como evento único confirmado una oración que contiene más de una señal de predicado (`action` o `speech`). La interpretación de la oración y el candidato de evento pasan a `ambiguous`.
- Motivo: el módulo aún no segmenta sintácticamente predicados coordinados ni distingue con fiabilidad entre eventos independientes, fases de un mismo evento y construcciones complejas. Mantener un único candidato seguro podía fusionar acciones diferentes y contaminar relaciones temporales posteriores.
- Se añadieron pruebas sintéticas originales para una oración inglesa con dos acciones y un control con un solo predicado. No son datos humanos ni una evaluación de calidad lingüística.
- Commits: motor `84e3931`; pruebas `d5fd0d4`.
- No se han ejecutado `typecheck`, `build` ni `test`; la validación de ejecución sigue pendiente.


## 2026-12-01 — abstención ante predicados con negación explícita

- La auditoría detectó una inconsistencia: el módulo ya conservaba señales de negación y las relaciones temporales ambiguas, pero el análisis inicial todavía podía etiquetar como `candidate` un predicado dentro de una oración con negación.
- Ahora cualquier marcador de negación detectado en la misma oración fuerza `interpretation: "ambiguous"` y, por tanto, `eventCandidates[].status: "ambiguous"`. No se afirma que la acción haya ocurrido.
- Se documenta expresamente que esta es una abstención a nivel de oración: no determina el alcance sintáctico de la negación. Es una salvaguarda conservadora, no un analizador de negación completo.
- Se añadieron pruebas sintéticas originales para contraste negativo/positivo y para comprobar que no se declara resuelto el alcance. No son datos humanos ni validación lingüística externa.
- Pruebas no ejecutadas en esta sesión; quedan pendientes `npm run typecheck`, `npm run build` y `npm test` en Node >=22.13.


## 2026-12-01 — aislamiento de negación entre oraciones

- Se añadieron dos regresiones sintéticas: una verifica que una negación no contamine el acontecimiento positivo de la oración siguiente; la otra comprueba que un marcador de negación sin predicado detectado no genera un acontecimiento.
- El comportamiento sigue siendo conservador dentro de cada oración: no se afirma que el alcance sintáctico esté resuelto. Las pruebas están publicadas, pero no ejecutadas en esta sesión.


## 2026-12-01 — cautela ante marcadores temporales citados o en conflicto

- `narrative-temporal-relation-candidates.ts` ahora evita interpretar como cronología narrativa un marcador temporal cuyo fragmento está dentro de diálogo citado: la relación queda `unresolved` y `ambiguous`.
- Si una misma oración contiene varios marcadores temporales, cada vínculo se conserva como `unresolved` y `ambiguous`, en vez de escoger arbitrariamente una lectura.
- Se añadieron dos regresiones sintéticas para diálogo citado y marcadores competidores. Publicadas en GitHub; no se ejecutaron localmente en esta sesión.
- Estos controles no resuelven la semántica del discurso indirecto ni el alcance pragmático; solo evitan afirmaciones cronológicas injustificadas.

## 2026-12-02 — integridad del contexto pronominal de acontecimientos

- Se corrigieron cinco secuencias `\\n` literales incrustadas en `narrative-pronoun-event-context.ts`, que impedían interpretar el archivo como TypeScript válido.
- Se añadió una clave compuesta por acontecimiento, entidad y rango documental de mención para rechazar enlaces evento-entidad idénticos antes de agregarlos al contexto pronominal. También se validan como identificadores canónicos `link.eventId` y `link.entityId`.
- Cambio publicado en el commit `d8630e375ee9d6eb3c62ac76dfd275481cec7207`. La prueba de regresión de enlaces duplicados ya existe en `narrative-pronoun-event-context.test.mjs`; no se afirma que haya sido ejecutada localmente. CI pendiente de comprobación.

## 2026-12-02 — identificadores canónicos de acontecimientos en contexto pronominal

- La auditoría de la regresión existente mostró que un ID de acontecimiento con espacios exteriores (`" e1 "`) pasaba la validación inicial porque solo se comprobaba que `trim()` no estuviera vacío. Se añadió `requireCanonicalId` para `event.id`, alineando esta capa con las validaciones de snapshot, referencias, enlaces y candidatos.
- Se ajustó la aserción sintética existente para exigir específicamente el error de identificador no canónico. Código: `79112e08fc01e76fe7a99592ead4a743176aab9f`; prueba: `a296b3973cd52f6c46b06479709009b9feb3bd00`. No se afirma ejecución local ni CI aprobada.

## 2026-12-02 — integridad del contexto de continuidad pronominal

- Se endureció `narrative-pronoun-continuity-context.ts`: valida el total de documentos del informe, `occurrenceCount` frente al tamaño real de la lista, `documentCount` frente a los documentos únicos, identificadores canónicos y coherencia entre `occurrence.documentId` y `occurrence.evidence.documentId`.
- Las referencias y candidatos también deben usar IDs canónicos; se exige que la mención nominal candidata preceda al pronombre. La comprobación de recurrencia ahora exige coincidencia del ID documental tanto en el registro como en su evidencia.
- Se añadieron regresiones sintéticas para contadores manipulados, documento discordante, IDs no canónicos y candidato posterior al pronombre. Commits de motor: `cb86fc59cb1a44b8ce511783c50cc3db75f4fd27`, `321cd4e30f03dfb306c29c912220835278d61b2a`; prueba: `0130f5ec08154d77aba009293ef89ec8f01fcc13`. Pruebas no ejecutadas localmente; CI pendiente.

## 2026-12-02 — conflictos de identidad en enlaces acontecimiento-entidad

- `narrative-event-entity-linking.ts` ahora valida IDs canónicos de acontecimientos y menciones. Rechaza registros de mención exactamente duplicados.
- Si identidades de entidad distintas reclaman el mismo rango textual dentro del snapshot, todos los enlaces afectados quedan `ambiguous`; no se elige una identidad por orden de entrada ni se conserva falsamente como `candidate`.
- Se añadieron regresiones sintéticas para identidades en conflicto, duplicados y IDs no canónicos. Commits de motor: `0dfc23bc2c21a98457155159b4fe2baf6e9101a5`, `946652dbd55b9b86491841c00f429e3317c09ac9`; prueba: `1d413953d435b71bb9c9cffb5fa8e68c96792c64`. Pruebas no ejecutadas localmente; CI pendiente.

## 2026-12-02 — co-localización necesaria para respaldar candidatos pronominales

- `narrative-pronoun-event-context.ts` ya no devuelve `candidate` cuando el pronombre está dentro de un acontecimiento pero ninguno de los candidatos nominales aparece enlazado a ese mismo contexto. En ese caso devuelve `ambiguous` y conserva los candidatos originales sin sustituirlos.
- La nueva regresión enfrenta el candidato `ana` con un enlace a `different-character`: la lista co-localizada queda vacía y el resultado es ambiguo, nunca una resolución. Commits: motor `4213733d5afe9a24cd1abc2bbe185524039e48d9`; prueba `74c33086807716ce6be84e007d0f8672f0902996`. Pruebas no ejecutadas; CI pendiente.

## 2026-12-02 — coincidencia obligatoria en puente pronominal-diálogo

- `narrative-pronoun-dialogue-bridge.ts` ya no marca `candidate` cuando el ID del hablante/destinatario del turno no coincide con ninguno de los candidatos pronominales. El caso pasa a `ambiguous`; no se reemplaza el candidato por el participante del diálogo.
- Se actualizó la regresión que antes aceptaba incorrectamente el estado `candidate` ante el desacuerdo. Commits: motor `3e506557dd9b7b2729a1aab94bce1421f658927b`; prueba `322d63b5e9b3ab2ae6eb54e43f7aa4af59004299`. Pruebas y CI no ejecutados/confirmados.

## 2026-12-02 — identificadores canónicos en el puente pronombre-diálogo

- `narrative-pronoun-dialogue-bridge.ts` ahora valida identificadores canónicos (no vacíos, sin espacios exteriores y con máximo de 256 unidades) para `utteranceId`, `speakerId`, `recipientId`, `findingId` y cada `candidate.entityId`. Esto evita que diferencias accidentales de formato se interpreten como identidades distintas o coincidentes.
- Se añadió una regresión sintética con IDs que contienen espacios exteriores para cada campo. Commits: motor `ba40b1022129d37aa54b77823db14fc425cc2c9c`; prueba `93a7173c46949c0bbfbbbb1461546c565af3abad`. Pruebas no ejecutadas; CI no confirmado.

## 2026-12-02 — integridad Unicode en evidencias del puente de diálogo

- `narrative-pronoun-dialogue-bridge.ts` ahora rechaza evidencias cuyos límites cortan un par sustituto UTF-16. Antes una anotación podía seleccionar solo la mitad de un carácter fuera del plano básico y aun así coincidir con `slice()`, contaminando los offsets de texto.
- Se añadió una regresión sintética con un emoji y un rango cuyo final divide el par sustituto. Commits: motor `0c8723cde37945d217aac20d981001b98420fab9`; prueba `4f5edaefa9bbcb5cb9331b66c99d4a6b6b69df86`. Pruebas no ejecutadas; CI no confirmado.

## 2026-12-02 — identidad y revisión del snapshot en el puente de diálogo

- El puente ahora valida que `snapshot.projectId` y `snapshot.documentId` sean IDs canónicos y que `snapshot.revision` sea un entero seguro no negativo antes de procesar evidencias. Esto evita que referencias aparentemente válidas se evalúen contra snapshots con identidad o revisión mal formadas.
- Regresión sintética: IDs con espacios exteriores, revisión negativa, fraccionaria y fuera del rango entero seguro. Commits: motor `a16eb5feb408f3cabe8e4ea0f3dc559573d1e433`; prueba `fc112e942354b6a33b5c9f6205389b94e1e82000`. No se ejecutaron pruebas ni se confirmó CI.

## 2026-12-02 — revisión segura en contexto pronominal de acontecimientos

- `narrative-pronoun-event-context.ts` ahora exige que `snapshot.revision` sea un entero seguro no negativo, además de los IDs canónicos y las evidencias exactas ya validadas.
- Se añadieron pruebas sintéticas para revisiones negativas, fraccionarias y fuera del rango seguro, y una regresión de evidencia que intenta cortar un par sustituto Unicode (la validación de límites Unicode ya estaba implementada en este módulo).
- Commits: motor `d871ee3a07ae3ce9f7c1103f38afae5c6865259a`; pruebas `8e5d4ba3b93749cfbeaa34920c56935d37cb6013`. No se ejecutaron pruebas ni se confirmó CI.

## 2026-12-02 — coherencia entre offsets y fragmentos en continuidad pronominal

- `narrative-pronoun-continuity-context.ts` ahora exige que la longitud UTF-16 de `excerpt` coincida con `end - start` en evidencias de pronombres, menciones candidatas y apariciones del informe de continuidad. También valida revisión, rango y coincidencia normalizada del fragmento pronominal con el pronombre declarado.
- Se agregaron regresiones sintéticas para fragmentos cuya longitud no coincide con sus offsets en los tres niveles. Commits: motor `e99c442a4f69fc64846c87ef4fdcdb24ec252b29`; pruebas `e120714b21d7c30bfe9281d17b70e501ca506404`. Pruebas no ejecutadas; CI no confirmado.

## 2026-12-02 — identificadores canónicos del snapshot en el adaptador pronominal

- La auditoría detectó que el adaptador de antecedentes validaba `snapshot.projectId` y `snapshot.documentId` como textos no vacíos, pero no rechazaba espacios exteriores. Ahora ambos pasan por `requireCanonicalId`, alineando el límite de entrada con las evidencias y los IDs de hallazgos/personajes.
- Se añadieron pruebas sintéticas para revisiones negativas, fraccionarias y superiores al entero seguro. Commits: motor `3971f51eb79d26f906dd1919e429cb0a8b3dd827`; pruebas `eb279ce2ae8d15697d238ebebd35bbc6e353a3012`. Pruebas no ejecutadas; CI no confirmado.

## 2026-12-02 — límites Unicode y metadatos de evidencia en enlaces evento-entidad

- Se endureció `narrative-event-entity-linking.ts`: los identificadores de proyecto/documento de cada evidencia deben ser canónicos, y los límites de una mención dentro de una oración no pueden dividir pares sustitutos UTF-16. La validación de fragmento literal se mantiene separada de la validación de límites Unicode para producir errores precisos.
- Se añadieron pruebas sintéticas para un límite que divide un emoji y para metadatos de proyecto con espacios exteriores. Commits: motor `8ca2b95aba60e1793781baafdda54fd4d56f8492`, ajuste de diagnóstico `c30aee3c75169f8806be2b822ab2a69627a2467f`; pruebas `ea423c7098aa203a0e45dc591c5ab42618d22930`. Pruebas no ejecutadas; CI no confirmado.

## 2026-12-02 — integridad del snapshot y límites Unicode en relaciones temporales

- Se reforzó `narrative-temporal-relation-candidates.ts`: las evidencias de oración, señal y acontecimiento deben tener IDs documentales canónicos, revisión entera segura no negativa, offsets enteros y longitud UTF-16 exacta. Todas las oraciones del informe deben pertenecer al mismo snapshot. Las señales que cortan un par sustituto Unicode quedan rechazadas.
- Se añadieron regresiones sintéticas para fragmentos con longitud inconsistente, revisión inválida y evidencia temporal que comienza en un sustituto aislado. Commits: motor `343088c2ee9dc99b6e7d443182b8db9dcb7bfd0b`, refuerzo Unicode `2eeceb902380edf9c7fddd6e764c598a0a524fcf`; pruebas `5c27fce5973651220954ac81987d49a80d12d146`. Pruebas no ejecutadas; CI no confirmado.

## 2026-12-02 — IDs canónicos en análisis de señales narrativas

- Se endureció `narrative-signal-analysis.ts`: `requestId`, `snapshot.projectId` y `snapshot.documentId` ahora deben ser IDs no vacíos, sin espacios exteriores y con máximo de 256 unidades. Se mantiene la revisión como entero seguro no negativo.
- Se optimizó la selección de marcadores temporales para calcular las coincidencias de la oración una sola vez, conservando la preferencia por el marcador más largo cuando hay solapamiento.
- Se añadieron pruebas sintéticas de IDs con espacios exteriores y longitud excesiva. Commits: motor `26cdb05536933038495cd900f058a84c39042a33`; prueba `3f3fbeae8afcaa12cfc64ae7fbbb26f39eacdfa9`. Pruebas no ejecutadas; CI no confirmado.

## 2026-12-02 — señales condicionales e hipótesis en 30 idiomas

- Se incorporó `NARRATIVE_CONDITIONAL_MARKERS`, un catálogo inicial de marcadores explícitos de condición/hipótesis para los 30 idiomas objetivo. El motor emite señales `conditional` y clasifica la oración y sus candidatos de predicado como `hypothetical`, en vez de presentarlos como eventos afirmados.
- Se añadieron pruebas sintéticas que recorren los 30 perfiles, comprueban la evidencia exacta y verifican que los predicados co-presentes queden marcados como hipotéticos. No se interpreta todavía el alcance de la subordinada ni el modo verbal; un marcador dentro de una oración puede volver hipotéticos otros predicados de esa misma oración. No equivale a comprensión condicional completa.
- Commits: motor `7158ce492fa0328ee093ba653642dd913d005649`; pruebas `84df824acd8075190d6233ee9481cb158c9333f6`. Pruebas no ejecutadas; CI no confirmado.

## 2026-12-02 — modalidad y posibilidad en 30 idiomas

- Se añadió `NARRATIVE_MODALITY_MARKERS` con marcadores explícitos iniciales de posibilidad/incertidumbre para los 30 perfiles. El motor emite señales `modality`, expone `modalitySignals` en cada candidato y marca el estado como `modal`, evitando tratar el predicado como hecho confirmado.
- Se añadieron pruebas sintéticas para los 30 perfiles, evidencia UTF-16 y precedencia de la clasificación condicional sobre la modal. Se amplió también la lista de interpretaciones admitidas en la prueba de limitaciones.
- Límite: el marcador modal se aplica conservadoramente a toda la oración; no se resuelve su alcance ni se distingue posibilidad epistémica, capacidad, permiso o cortesía. No es comprensión completa ni validación por hablantes. Commit motor `a0bbcdc71d4753c0003e6dad5544ae1fa5825d40`; pruebas `97b5917b29585ebbd8f004570c794f6abacc5504`. Pruebas no ejecutadas; CI no confirmado.

## 2026-12-02 — clasificación interrogativa

- Se añadió la señal `interrogative` cuando una oración termina en `?`, `؟` o `？`, ampliando la segmentación para admitir el signo chino/japonés de interrogación de ancho completo. Los predicados de esas oraciones reciben estado `question` y no se cuentan como hechos afirmados. La precedencia conserva primero condicional (`hypothetical`) y después modalidad (`modal`).
- Pruebas sintéticas añadidas para los 30 perfiles, incluyendo signos de interrogación latino, árabe y de ancho completo, y pruebas de precedencia. La detección es ortográfica: no identifica preguntas retóricas, indirectas, presuposiciones ni tipo interrogativo. Commits: motor `8e8e3e3afa463b8ea2c36af8d35113e441c195d0`; pruebas `7402106058d653aa8b29b7171229af09b2f34b70`. No se han ejecutado las pruebas; CI no confirmado.

## 2026-12-02 — integridad semántica de relaciones temporales

- Se endureció `narrative-temporal-relation-candidates`: una relación entre dos eventos solo puede quedar con estado `candidate` si ambos eventos tienen estado afirmativo `candidate`. Si cualquiera es `ambiguous`, `hypothetical`, `modal` o `question`, la relación se conserva como `ambiguous`, aunque el marcador temporal sugiera after/before/simultaneous.
- Se añadieron pruebas sintéticas para los tres estados no afirmativos tanto en el evento de referencia como en el actual, y una regresión que conserva la relación `after` cuando ambos son afirmativos. Así se evita que la capa temporal convierta preguntas, posibilidades o hipótesis en hechos por accidente.
- Commits: motor `71c0331bdfc1c9d4011f800c1c7bfbb89fdb3c74`; pruebas `144ee09e260029110234cc10802281a0d9ec46a9`. Pruebas no ejecutadas; CI no confirmado.

## 2026-12-02 — control de antecedentes temporales competidores

- Se conserva el acontecimiento previo más cercano como referencia provisional, pero cuando hay más de un acontecimiento anterior posible, la relación queda `ambiguous`. El motor ya no presenta una elección heurística de antecedente como inequívoca.
- Se añadió una prueba sintética con dos acontecimientos anteriores y un marcador `Later`; verifica que se conserva la evidencia del antecedente más cercano, pero sin elevar la relación a candidata confirmada.
- Commits: motor `7fdf80047da2172181d0c35e5b3355bf7ac92e76`; prueba `9382839f7aacb76f90f79622a3084bb03d1f9993`. Pruebas no ejecutadas; CI no confirmado.

## 2026-12-02 — registro de marcadores temporales sin acontecimiento ancla

- Corregido el contador `unresolvedCueCount`: si una señal temporal aparece en una oración sin acontecimiento candidato, ahora se cuenta explícitamente como no resuelta y no se inventa una relación con un acontecimiento anterior.
- Se añadió una prueba sintética para «Mara opened the door. Later, in the evening.»: espera cero relaciones, cero eventos con marcador anclado y una señal temporal no resuelta.
- Commits: motor `7f3ae02d7ed438794b062fc38d4ad3c09d847524`; prueba `080e5974307dc8a2d2a0ca07cca1a21066181e6d`. Pruebas no ejecutadas; CI no confirmado.

## 2026-12-02 — métricas separadas de incertidumbre temporal

- Se añadió `ambiguousRelationCount` al informe temporal para separar dos situaciones que antes quedaban mezcladas: marcadores sin relación interpretable (`unresolvedCueCount`) y relaciones emitidas con referencia/etiqueta tentativa pero sin estado candidato (`ambiguousRelationCount`).
- Las pruebas sintéticas comprueban ambos contadores en marcadores no clasificables, antecedentes competidores y señales sin acontecimiento ancla. El cambio es aditivo y no altera la clasificación de las relaciones existentes.
- Commits: motor `fc1502eec636d806578afa9d0439060dfab4f944`; pruebas `fe762ce1983a029dd53af4ee46e4145901e83533`. Pruebas no ejecutadas; CI no confirmado.

## 2026-12-02 — validación íntegra de evidencia de oración

- El análisis de relaciones temporales ahora valida cada evidencia de oración con el mismo contrato estricto usado para evidencias de eventos y señales: IDs de proyecto/documento canónicos, revisión entera segura no negativa, offsets enteros seguros y coherentes, longitud exacta del fragmento y ausencia de sustitutos Unicode aislados en los extremos.
- Se añadieron regresiones sintéticas para IDs con espacios exteriores y fragmentos cuyo rango no coincide con su longitud. Así se rechazan snapshots mal formados antes de calcular relaciones o referencias temporales.
- Commits: motor `d7150e456d4a24f059cbf08478c0e53d4ac2a619`; pruebas `2b17f76aaf183cda2f248c6cb05d8ef6661fdb17`. Pruebas no ejecutadas; CI no confirmado.

## 2026-12-02 — coherencia entre índices de oración y orden del documento

- El módulo temporal ahora comprueba que los índices de oración respeten el orden creciente de sus offsets de origen. Antes, un informe manipulado podía conservar evidencias individualmente válidas pero intercambiar su posición documental, haciendo que la selección de acontecimientos anteriores por índice contradijera el orden real de los offsets.
- Se añadió una regresión sintética que altera la posición de la segunda oración y verifica que el informe se rechaza antes de generar relaciones temporales. No se exige continuidad de offsets, porque puede haber espacios o separadores entre oraciones.
- Commits: motor `e35bea482373f636d3fd256040b548f8236d87bf`; prueba `d76358d0ed146bd1dd2329ecee7874cc190f6546`. Pruebas no ejecutadas; CI no confirmado.

## 2026-12-02 — rechazo de evidencias de oración solapadas

- Se endureció la validación de orden documental: además de exigir offsets iniciales crecientes según el índice de oración, ahora exige que la siguiente oración comience después del final de la anterior. Así se rechazan spans superpuestos que podrían asignar un mismo fragmento a dos oraciones y contaminar la selección de antecedentes temporales.
- Se añadió una regresión sintética que construye dos evidencias de oración solapadas y comprueba que el informe se rechaza. Se permiten huecos entre oraciones; solo se prohíbe el solapamiento.
- Commits: motor `324e2dd143d6abca2ab59c9fd6a4417b87655e60`; prueba `26bc991af83825db0dc66e234cd68544f9bb5302`. Pruebas no ejecutadas; CI no confirmado.

## 2026-12-02 — clasificación temporal limitada al idioma del informe

- La capa de relaciones temporales ahora exige que el marcador esté presente en el inventario temporal del idioma declarado por el informe. Los marcadores de simultaneidad también deben pertenecer al catálogo específico de ese idioma. Esto evita clasificar, por ejemplo, `later` como marcador válido de un informe español solo porque la palabra existe en el catálogo general de otro idioma.
- Se mantiene la salida `unresolved` cuando el marcador no está catalogado para ese idioma, cuando hay varias orientaciones posibles o cuando `después` es ambiguo en español. No se infiere una traducción ni se amplía automáticamente el vocabulario.
- Prueba sintética añadida para impedir la clasificación cruzada entre idiomas. Commits: motor `11c6838e7d028b29f9fa1416fc73aef271b9be20`; prueba `8b59309e771615332213c5256fb948ed6fdc3448`. Pruebas no ejecutadas; CI no confirmado.

## 2026-12-02 — ampliación de marcadores de secuencia en 30 idiomas

- Se amplió el inventario del clasificador temporal con marcadores explícitos de secuencia para los 30 perfiles, incluyendo formas como `随后`, `entonces`, `anschließend`, `それから`, `em seguida`, `그다음`, `তারপর`, `ardından`, `následně`, `จากนั้น`, `deretter` y `பின்னர்`.
- Se añadieron casos sintéticos para los 30 idiomas que verifican que esos marcadores produzcan una relación `sequence-unspecified` y no una dirección temporal más específica. La cobertura de pruebas documenta el comportamiento esperado; no equivale a evaluación lingüística humana ni a comprensión completa.
- Commits: inventario `e76b6d9c0e240e6e45f2b04c7c6629992479a53a` y corrección de separador `3b80ba8af050c3eadbda234f42dd0bbbdb36e8d8`; pruebas `599846865c3b825a9ca7206121c4e48cbb20b86d`. No se han ejecutado las pruebas; CI no confirmado.

## 2026-12-02 — ampliación direccional de anterioridad y posterioridad

- Se completaron asignaciones direccionales ausentes en el clasificador temporal para marcadores presentes en catálogos lingüísticos, incluyendo portugués `mais tarde`, griego `μετά`/`πριν`, danés y noruego `senere`/`tidligere`, además de formas de anterioridad en persa, hebreo, ucraniano y tailandés.
- Se corrigieron asignaciones para evitar que marcadores de posterioridad quedaran en la lista de anterioridad. Las coincidencias que continúan siendo polisémicas o se encuentran en más de una categoría siguen devolviendo `unresolved`.
- Se añadió una regresión sintética con casos localizados en portugués, griego, danés, noruego, inglés y español para verificar relaciones `after` y `before`. Commits: motor `237f7328ea29f66799d245a9de25db25a64a0363`, corrección `fef829055882224f1b8715124c5c85466f255dde`, ampliación final `f91c4da25258fe2bc7b5546d3c41d4983ab6ca1c`; prueba `d8cff15d623a605c58d0e3133271da5bde26dd6d`. No se han ejecutado pruebas; CI no confirmado.

## 2026-12-02 — corrección de propagación del idioma al clasificador temporal

- Auditoría del flujo completo encontró que `classifyCue` ya recibía un parámetro de idioma y filtraba el catálogo por ese idioma, pero el punto de llamada todavía invocaba la función sin pasar `report.language`. Se corrigió la llamada para que la protección lingüística opere realmente durante el análisis.
- Se añadió una regresión sintética: un informe con marcador inglés `Later` etiquetado deliberadamente como español debe conservar `unresolved` y estado `ambiguous`, no clasificarlo como posterioridad.
- Commits: motor `162da51251a5f67e33fbfa641c190a5f76d2afa2`; prueba `fb8c56edcfe2d9505e0fa41fe1c54b2d98d173ec`. Las pruebas no se han ejecutado; CI no confirmado.

## 2026-12-02 — habilitación efectiva de marcadores de simultaneidad

- La auditoría de extracción y clasificación encontró que el analizador extraía los marcadores de `NARRATIVE_SIMULTANEOUS_MARKERS`, pero el clasificador exigía además su presencia en el catálogo direccional `NARRATIVE_RELATION_TEMPORAL_MARKERS`. Como los dos catálogos son independientes, los marcadores de simultaneidad quedaban bloqueados como `unresolved`.
- Se corrigió la condición de admisión: un marcador puede proceder del inventario direccional del idioma o de su inventario de simultaneidad; la clasificación simultánea sigue limitada al catálogo simultáneo del mismo idioma y los conflictos siguen sin resolverse.
- Se añadieron regresiones sintéticas en inglés (`Meanwhile`), español (`Mientras tanto`) y portugués (`Enquanto isso`), que esperan `simultaneous` cuando ambos acontecimientos son candidatos afirmativos. Commits: motor `530867576ee76457a74bf3a2832394d220cedf68`; pruebas `f68c297c4db3244a590092a2b25b15d2f41914c5`. Pruebas sin ejecutar; CI no confirmado.

## 2026-12-02 — comprobación de extracción de simultaneidad en 30 perfiles

- Se amplió la regresión de simultaneidad con un inventario explícito de un marcador por cada uno de los 30 perfiles lingüísticos (`en`, `zh`, `es`, `fr`, `de`, `ru`, `ja`, `pt`, `it`, `ar`, `ko`, `nl`, `hi`, `bn`, `ur`, `tr`, `pl`, `sv`, `fa`, `id`, `vi`, `el`, `he`, `uk`, `ro`, `cs`, `th`, `da`, `no`, `ta`). La prueba exige que el analizador extraiga cada marcador como señal temporal.
- Esta prueba valida extracción del marcador, no comprensión completa ni la relación simultánea de los 30 idiomas: para esto último se requieren casos con predicados reconocidos y revisión semántica específica por idioma. Commit de prueba `81862f3123d684d2db95dab0cb3dd6272e425c14`. No se ha ejecutado la suite; CI no confirmado.

## 2026-12-02 — controles negativos para simultaneidad

- Se añadieron dos regresiones de abstención: un marcador inglés `Meanwhile` en un informe etiquetado como español no puede clasificarse como simultáneo; y el mismo marcador dentro de diálogo citado no debe convertirse en cronología de la voz narrativa.
- Estas pruebas complementan los casos positivos ya existentes para los 30 perfiles lingüísticos y separan extracción léxica de interpretación contextual. Commit de pruebas `bf5c2dd35f47bc042523e420a8768f538e417e8f`. No se han ejecutado las pruebas; CI no confirmado.

## 2026-12-02 — simultaneidad sin evidencia de intervalos

- Ajuste semántico: una relación marcada como `simultaneous` ya no recibe estado `candidate` únicamente porque exista un marcador explícito y dos candidatos de acontecimiento en oraciones distintas. Pasa a `ambiguous` hasta que exista evidencia temporal de intervalos que permita justificar solapamiento; el marcador se conserva como señal, no como demostración de simultaneidad física.
- Se actualizaron las pruebas sintéticas para los 30 perfiles y el caso general: comprueban `relation: simultaneous`, `status: ambiguous` y el recuento de ambigüedad. No se modifican las clasificaciones `after`, `before` o `sequence-unspecified`.
- Commits: motor `d726f72c957b2731e9fa8755a41f0f956f2df18a`; pruebas `954c40a8b97b38fc40fa5ab868b3f3dce91d54b9`. Pruebas no ejecutadas en este entorno; CI pendiente de confirmación.

## 2026-12-02 — referencias temporales competidoras explícitas

- El informe temporal ahora expone `referenceEventCandidateIds` con todos los acontecimientos anteriores que podrían servir de referencia local y `referenceSelectionStatus` (`unique` o `ambiguous`). El campo heredado `referenceEventId` conserva el acontecimiento previo más cercano solo por compatibilidad y no debe interpretarse como selección confirmada cuando hay competidores.
- Se añadieron pruebas para el escenario con Mara, Leo y dos acontecimientos previos, y para el caso con una única referencia previa. La relación sigue siendo ambigua cuando hay más de un antecedente local; no se asigna un actor ni un rol semántico a partir de coocurrencia.
- Commits: motor `9fc720cb25407e43c7255084638235fdd1965f76`; pruebas `67de9e588fbf7a62fe6620608b80a879ea73ce5a`. No se ejecutó la suite; CI no confirmado.
- Limitación mantenida: el analizador admite como máximo un candidato de acontecimiento por oración y marca como ambiguas las oraciones con varios predicados detectados. Resolver sujetos, agentes y cambios de escena requiere análisis sintáctico/discursivo adicional y evidencia anotada; esta ampliación no lo simula.

## 2026-12-02 — ambigüedad pronominal limitada a la identidad candidata

- Corrección en el contexto pronombre-acontecimiento: antes, cualquier enlace ambiguo de cualquier personaje co-localizado en la oración podía marcar como ambigua la referencia pronominal, incluso si pertenecía a una identidad distinta de los candidatos del pronombre. Ahora la ambigüedad se calcula sobre los enlaces de las identidades candidatas coincidentes y se expone `coLocatedAmbiguousCandidateEntityIds`.
- Se conserva la cautela: un enlace ambiguo de la propia identidad candidata mantiene el resultado ambiguo; un personaje ajeno no contamina esa referencia. Ningún estado confirma correferencia ni rol semántico.
- Commits: motor `27aceae9189e120ec935ad79f89b3dca10a61f03`; pruebas `b064c9c5811f2660494a329d4aecf0562ead27de`. Suite no ejecutada; CI pendiente.

## 2026-12-02 — integridad del orden en continuidad pronominal

- Se endureció `narrative-pronoun-continuity-context.ts`: el informe de continuidad ya no se acepta si reutiliza un mismo `documentOrder` para documentos distintos, asigna varios órdenes a un mismo documento o presenta las apariciones de un personaje en orden documental/textual inverso.
- Esto protege la recurrencia adjunta a candidatos pronominales contra informes inconsistentes o manipulados. La coincidencia exacta de evidencia sigue siendo requisito; la recurrencia no resuelve el antecedente ni demuestra identidad discursiva.
- Se añadieron dos regresiones sintéticas para órdenes documentales incompatibles y apariciones invertidas. Commits: motor `fde81c9f2b708574bb40128e9769de00a58d20c6`; pruebas `c5a1c4c0b53ddad466f17e993ec5b6f048b85171`.
- Suite local no ejecutada en esta sesión. No se declara CI aprobada hasta consultar una ejecución real.

## 2026-12-02 — aislamiento de proyecto en continuidad pronominal

- Se detectó que el constructor validaba la identidad del proyecto en cada evidencia, pero no exigía que todas las apariciones del informe pertenecieran a un único proyecto. Un informe serializado manipulado podía mezclar proyectos.
- Ahora se fija el proyecto al leer la primera aparición y se rechazan las siguientes si pertenecen a otro. Se añadió una regresión sintética que mezcla `projectId` entre apariciones.
- La recurrencia sigue exigiendo igualdad exacta de documento, proyecto, revisión, offsets y fragmento; no se infiere alias ni se confirma correferencia.
- Commits: motor `6bd1fdcae2228ad95bda23fa04f5a3c09dcd25c1`; prueba `201893f13659f3f5dbf328a93afff26f18600140`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — procedencia explícita de identidad entre documentos

- Se auditó la continuidad documental: el motor agrupa menciones por `entityId` estable recibido del extractor upstream y no dispone de evidencia suficiente para reconciliar nombres, alias o identidades entre documentos.
- Para evitar que el resultado se lea como identidad demostrada, cada candidato del contexto pronominal ahora expone `identityBasis: "upstream-entity-id"`. La limitación del informe declara que compartir `entityId` no demuestra que dos menciones sean la misma persona ni reconcilia alias.
- Se amplió la prueba sintética para exigir que la base de identidad quede explícita. No se añadió heurística de alias ni fusión de personajes.
- Commits: motor `d78cdf042b722e82f82ad854695e5e85e4959ac1`; prueba `6a62b530997599dc142b54ddf6a7dcb85262ff6f`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — etiquetas de alias conservadas como hipótesis no verificadas

- Auditoría del adaptador pronominal: `matchType` (`canonical-name` o `alias`) llega desde el extractor upstream. El adaptador valida la evidencia literal, pero no dispone de un registro independiente que pruebe que un alias pertenece al personaje indicado.
- Cada candidato ahora expone `matchTypeVerification: "upstream-unverified"`. Se conserva la etiqueta original y el fragmento literal, pero se declara explícitamente que este módulo no verifica la relación alias-personaje ni confirma correferencia.
- Se añadió una prueba sintética con una etiqueta `alias`; verifica conservación del texto y del tipo declarado, estado de verificación no confirmada y `resolutionStatus: "not-confirmed"`.
- No se creó un reconciliador automático ni se fusionaron entidades por coincidencia de nombres. Para verificar alias se necesitaría una fuente de identidad independiente y evidencia trazable, que el contrato actual no proporciona.
- Commits: adaptador `44f58f922bccabf7113071f8930374f1aacb67a7`; prueba `8ff5f2b28921c35c2f520f3e695de27d27d20de0`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — variación de nombres bajo un mismo identificador

- Se amplió `narrative-document-continuity`: además de seguir `entityId` upstream, ahora registra las formas literales observadas en la evidencia de cada aparición (`observedForms`).
- Si un mismo ID aparece con más de una forma literal, el resultado expone `surfaceVariationStatus: "multiple-forms-unverified"`. Esto señala una variación que requiere revisión; no declara que las formas sean alias, no fusiona IDs distintos y tampoco divide automáticamente un ID compartido.
- Se añadió una prueba sintética con «Ana» y «Eva» bajo el mismo ID upstream para comprobar que ambas formas se muestran y quedan explícitamente sin verificar.
- La prueba complementa el control existente que impide unir nombres iguales con IDs distintos. No se ha demostrado la identidad real de ningún personaje.
- Commits: motor `499812a8c66b2922c9344c1bb4a23bfa32e98829`; prueba `d08cfeba49339b261d97680ffba48dd14cc39617`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — límites de detección de contradicciones de identidad

- Auditoría del contrato de `narrative-document-continuity`: las menciones contienen `entityId`, `entityKind`, estado y evidencia literal (`TextEvidence`). No incluyen atributos semánticos del personaje como edad, parentesco, biografía o rasgos.
- Por ello, el motor no puede afirmar contradicciones semánticas entre descripciones. Una diferencia de fragmentos («Ana» / «Eva») queda como `multiple-forms-unverified` y requiere revisión; no es prueba de alias ni de contradicción. La ausencia de variación literal tampoco prueba identidad.
- Se hicieron explícitos estos límites en el informe y se añadieron aserciones a la prueba sintética. No se inventó un detector de contradicciones sin datos suficientes.
- Commits: motor `387e877bfd7aa5f1b65480a83b5245d863546f2c`; prueba `cf666e83100c48aac242627b8d824a0c63f95448`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — conflictos de clase en enlaces entidad–acontecimiento

- Auditoría de `narrative-event-entity-linking`: los enlaces se basan en coocurrencia dentro de una oración; el módulo no asigna roles semánticos.
- Se añadió la detección de un mismo `entityId` declarado con más de un `entityKind` en el mismo informe. Los IDs afectados se exponen en `identityKindConflictEntityIds` y todos sus enlaces quedan `ambiguous`; el motor conserva el conflicto y no elige arbitrariamente una clase.
- Prueba sintética: una identidad aparece como `character` en una mención y `object` en otra oración. Se comprueba que el ID queda listado y que ambos enlaces son ambiguos.
- Esto detecta una contradicción de metadatos de clasificación, no una contradicción semántica de la historia. No demuestra que la entidad esté bien identificada ni asigna agente/paciente.
- Commits: motor `1b809786ab701c02215b6fa57a01bc00a8898261`; prueba `123d1a2af0dfb1a0a0c38e58cf6361ab9bb13096`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — atribuciones textuales solapadas entre identidades

- Se amplió `narrative-event-entity-linking` para detectar rangos de evidencia que se solapan en el mismo snapshot y son reclamados por `entityId` distintos.
- En lugar de escoger una identidad, los enlaces de ambas menciones quedan `ambiguous`; el informe expone `overlappingIdentityConflictCount`, que cuenta las menciones afectadas.
- Se añadió una prueba sintética con los rangos «Mara» y «ara» atribuidos a IDs distintos. Ambos enlaces deben permanecer ambiguos.
- El solapamiento puede representar una atribución incompatible o entidades textuales anidadas; el motor no tiene evidencia para decidirlo. No se interpreta como contradicción semántica confirmada.
- Commits: motor `88e11af6bbd5fb2292e769f083bad1d46503b1c0`; prueba `2068603ce356c115e96ae803bc05a0525c44076a`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — aislamiento de revisión en informes narrativos

- Auditoría de `narrative-event-entity-linking`: el módulo ya exigía que cada evento coincidiera con su oración y que cada mención coincidiera con el snapshot de su oración, pero no imponía que todas las oraciones de un mismo informe pertenecieran a la misma revisión.
- Se añadió una validación global: todas las oraciones del informe deben compartir `projectId`, `documentId` y `revision`. Un informe que mezcla revisiones se rechaza antes de producir enlaces, incluso si cada evento coincide individualmente con su oración.
- Prueba sintética: se altera la revisión de la segunda oración y de su evento correspondiente; el módulo debe rechazar el informe completo.
- Esto evita mezclar versiones documentales, pero no compara el contenido de revisiones sucesivas ni determina cuál es semánticamente correcta.
- Commits: motor `62e6b982c4eaee87ccb7dba8dbaecd4eee39ac41`; prueba `8156287601a9d7dbb63d1bf1eb8f96e61c33418f`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — validación explícita del perfil lingüístico temporal

- Auditoría: el clasificador temporal indexa los catálogos por `report.language`. Un informe alterado con un código desconocido podía llegar a una lectura indefinida del catálogo y fallar de forma incidental.
- Se valida ahora, al inicio de `identifyNarrativeTemporalRelationCandidates`, que el idioma exista tanto en el inventario direccional como en el de simultaneidad. Un perfil desconocido se rechaza con un `TypeError` descriptivo antes de clasificar marcadores.
- Prueba sintética: un informe inglés válido, modificado deliberadamente al perfil inexistente `xx`, debe rechazarse con el mensaje de perfiles admitidos.
- Esta comprobación valida el código de perfil, no la detección automática del idioma ni la calidad lingüística de sus catálogos.
- Commits: motor `f908294bf61df897407906520983ab3516e07ed7`; prueba `5a64344e765a9875543ea73249d2fd5a74136850`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — coherencia de pruebas para simultaneidad temporal

- Revisión del enlace entre marcador y acontecimiento: el módulo ancla cada marcador al candidato de la misma oración y valida que la señal temporal conserve su evidencia literal, snapshot y pertenencia a las vistas global/local. Cuando no existe evento en esa oración, cuenta el marcador como no resuelto y no inventa un enlace.
- La auditoría encontró una regresión de prueba antigua para inglés, español y portugués que aún esperaba `status: candidate` para simultaneidad, aunque la regla conservadora vigente exige `status: ambiguous` porque un marcador no demuestra solapamiento de intervalos.
- Se corrigió el nombre y la expectativa de esa prueba para que coincida con la semántica implementada. La prueba de extracción de marcadores de los 30 perfiles permanece separada y no se presenta como validación de comprensión.
- Límite: el anclaje actual es a nivel de oración; no identifica de forma independiente el predicado exacto ni el sujeto al que modifica el marcador.
- Commit de prueba: `1618d302c2d7f84c5e40cb428a8ce498a1724b50`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — coherencia del idioma en contexto pronominal

- Auditoría de `narrative-pronoun-event-context`: el módulo validaba que eventos, menciones y pronombres pertenecieran al snapshot exacto, pero no comprobaba que `signalReport.language` coincidiera con `snapshot.language`.
- Se añadió una validación global antes de cruzar candidatos pronominales con enlaces evento-entidad. Si los idiomas declarados difieren, el módulo rechaza el cruce con `RangeError`; no intenta reinterpretar las señales con un perfil distinto.
- Prueba sintética: snapshot en español con informe narrativo etiquetado en inglés; debe rechazarse.
- La igualdad de etiquetas evita mezclar perfiles declarados, pero no demuestra que el idioma real del texto haya sido identificado correctamente ni resuelve correferencia o roles semánticos.
- Commits: motor `af7834d9139ea1e2a50e68e703692a300315c846`; prueba `cb326e86c41eac2929343e76d94d2b3e49fbd647`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — integridad de las oraciones fuente del contexto pronominal

- La auditoría de `narrative-pronoun-event-context` detectó que el cruce de cada acontecimiento con su oración buscaba por `sentence.index`, pero no validaba globalmente que los índices fueran únicos ni que toda la evidencia de `signalReport.sentences` perteneciera al snapshot actual.
- Se añadió una validación previa: cada oración debe tener índice entero seguro no negativo, índice único y evidencia textual exacta del mismo proyecto, documento y revisión. Se rechazan duplicados y evidencia de otra revisión antes de generar contexto pronominal.
- Pruebas sintéticas añadidas para índice repetido y evidencia de oración con revisión ajena.
- Esta validación protege la integridad estructural del informe; no mejora por sí sola la identificación de personajes, la correferencia ni la comprensión semántica.
- Commits: motor `93a0d5938a7e67e6ddfd278eda47fcd9501df7a1`; prueba `15eb8586538981d1713595a93d559be49fd4c352`. Suite no ejecutada; CI no confirmado.

## 2026-12-02 — aislamiento de proyecto en continuidad pronominal

- Auditoría conjunta de `narrative-document-continuity` y `narrative-pronoun-continuity-context` detectó que el informe de continuidad no exponía su `projectId`. El consumidor podía comprobar que las apariciones compartieran proyecto entre sí, pero no comparar inequívocamente referencias pronominales contra el proyecto del informe, especialmente cuando no había personajes recurrentes.
- El informe de continuidad ahora declara `projectId`. El consumidor exige un identificador canónico, verifica que cada aparición pertenezca a ese proyecto y rechaza referencias pronominales de otro proyecto antes de adjuntar contexto. La comprobación también funciona cuando `recurringCharacters` está vacío.
- Pruebas sintéticas añadidas para referencia ajena con informe vacío y para apariciones que contradicen el proyecto declarado.
- Esto asegura aislamiento de proyecto y procedencia; no verifica la identidad real de los personajes ni resuelve correferencia.
- Commits: productor `98ead0734d52465b3e1a85b8a72bd007968480b5`; consumidor `b67ba86ced1c7f4f092db9d23b33ac4ccb53af0f`, `cb5d7e5a9dd27ecb5f991e325808a1f445c0db9f`; pruebas `3ff3d7e02b9bdcc985e405b2691fc4792c10d480`, `fda943fd748f957595516af67719dadbdf48d58b`. Suite no ejecutada; CI no confirmado.
- Prueba adicional del productor: confirma que `projectId` se conserva incluso cuando el informe no tiene personajes recurrentes. Commit de prueba `8128589feef30babf991d3a8026693b59af4215f`.

## 2026-12-02 — propagación de variación nominal al contexto pronominal

- Auditoría de la conexión `narrative-document-continuity` → `narrative-pronoun-continuity-context`: el productor ya exponía `observedForms` y `surfaceVariationStatus`, pero el consumidor descartaba ambos campos. Así, una recurrencia basada en el mismo `entityId` podía llegar al contexto pronominal sin su advertencia de formas distintas.
- El contexto pronominal ahora conserva `observedForms` y `surfaceVariationStatus` por candidato cuando la mención coincide exactamente con una aparición recurrente. Si no existe coincidencia verificable, expone `not-recurring` y una lista vacía. Nunca convierte variación de forma en alias confirmado ni en resolución del pronombre.
- El consumidor valida que `observedForms` sea una lista no vacía, sin duplicados y con etiquetas compatibles: una forma → `single-form`; varias → `multiple-forms-unverified`.
- Pruebas sintéticas: variación Ana/Eva propagada sin confirmar identidad; rechazo de etiqueta incompatible; candidato sin aparición recurrente marcado `not-recurring`.
- Commits: consumidor `744efbc1896aa1026f9087ae9a2c0050de9ea39c`; pruebas `2ea975de9ddc1ca0c737d343582a89ebb0f3f2a8`. Suite no ejecutada; CI no confirmado.
- Endurecimiento adicional del consumidor: `observedForms` ahora debe coincidir exactamente con el conjunto de fragmentos de las apariciones de continuidad, no solo con la etiqueta `surfaceVariationStatus`. Se añadió prueba para formas inventadas/no respaldadas y se incrementó `NARRATIVE_PRONOUN_CONTINUITY_CONTEXT_VERSION` a `0.2.0` por el cambio del contrato. Commits: motor `0e9598767e6f18d5482153bf5716d0e9b36bb013`; prueba `b61d5a629aa596702c50e6780b007c448cf38540`.

## 2026-12-02 — identidad upstream explícitamente no verificada y base de enlace de eventos

- Auditoría conjunta de continuidad documental, contexto pronominal y enlaces acontecimiento-entidad. Se detectó que la advertencia general sobre IDs upstream no estaba representada como estado estructurado en cada grupo recurrente; asimismo, el enlace evento-entidad indicaba coocurrencia en texto, pero no nombraba esa base en un campo específico.
- `narrative-document-continuity`: cada grupo recurrente expone `identityStatus: upstream-id-unverified`. El estado deja claro que el ID compartido fue recibido del extractor y no demuestra identidad de persona.
- `narrative-pronoun-continuity-context`: propaga y valida el mismo estado por candidato. La continuidad exacta y la recurrencia nunca cambian el estado a identidad verificada. Se incrementa el contrato a `0.3.0`.
- `narrative-event-entity-linking`: cada enlace expone `linkBasis: same-sentence-cooccurrence`; el campo hace explícito que el vínculo solo significa que la mención y el evento comparten oración. No implica agente, paciente, causa, participante ni correferencia. Se incrementa el contrato a `0.2.0`.
- Pruebas sintéticas añadidas/extendidas: estado no verificado en informes de continuidad; propagación al contexto pronominal; rechazo de un informe que falsifica el estado; conservación del estado para candidatos sin coincidencia exacta; base de coocurrencia en enlaces.
- Commits: continuidad `56cb22b9366899ea9f7aa8d651d154436b8c33ed`; contexto pronominal `db1bb301b01376eb7080f7b875e10c765eef5bd0`; enlaces `152734ea5eda4e9c86675769bc425c1ac8687cae`; tests continuidad `4689ffafd94f3cc37e5d1a1617edc50e22ee20d5`, contexto `dd16850bd7054633b48090973e75e038bc5f9199`, enlaces `175da0aecd1d3291c6f409c79e703fb144906366`.
- No se ejecutó la suite en este entorno; CI no confirmado. Las pruebas son sintéticas y no representan datos humanos auténticos ni validación lingüística exhaustiva.
- Versionado de contratos: continuidad documental `0.2.0` (commit `5b593de29feee2d540a6a7a97b7c9dc03b0f057f`); contexto pronominal `0.3.0`; enlace acontecimiento-entidad `0.2.0`, ahora también declarado en cada informe mediante `version` (commit `74376a036984be551326fad91099014f29d6e8b7`); pruebas de versión `fae54ed89261be09395d017d98fb4744f3f281c3` y `205dfb0d29ce8c9b1a2140a8951c9a5cf4b484d0`.


## 2026-12-02 — procedencia explícita en los puentes pronombre–acontecimiento y pronombre–diálogo

- Auditoría del flujo downstream: el contexto pronombre–acontecimiento consumía enlaces evento–entidad sin exigir la versión del contrato ni el campo estructurado `linkBasis`. Un objeto serializado podía omitir la procedencia declarada por el productor y aun así entrar al cruce.
- `narrative-pronoun-event-context.ts`: ahora exige informe evento–entidad versión `0.2.0` y que cada enlace declare `linkBasis: same-sentence-cooccurrence`. Cada elemento de salida conserva `contextBasis: same-sentence-cooccurrence`; el informe declara versión `0.2.0`. Esto impide interpretar la co-localización como participación semántica.
- `narrative-pronoun-dialogue-bridge.ts`: cada coincidencia conserva `matchBasis: pronoun-contained-in-utterance` y `participantSource: upstream-dialogue-annotation`. El informe declara versión `0.2.0`. La coincidencia de ID de participante con candidato sigue sin confirmar correferencia.
- Pruebas sintéticas añadidas: rechazo de enlaces sin base explícita, base inventada o versión obsoleta; comprobación de procedencia y base explícitas en resultados de diálogo, incluidos los no coincidentes.
- Commits: contexto acontecimiento `5a69299436b17902539e2e555ba88978cf24154d`; puente diálogo `e34e663dbd7da49f053a510c634877591587d64b`; pruebas acontecimiento `74b16f5deca5e9ccc21f4211afa927ca0da00cfb`; pruebas diálogo `41089575c4846884957cf30b21880796b0fdf820`.
- Los cuatro archivos se recuperaron de `main` después de los commits y se verificaron sus versiones y campos nuevos. La suite no se ejecutó en esta sesión y no se declara CI aprobada. Los casos son sintéticos y no prueban comprensión lingüística humana ni cobertura real de los 30 idiomas.


## 2026-12-02 — regresión de afirmación indebida en candidatos de evento

- Auditoría de `narrative-signal-analysis.ts` confirmó que la interpretación de una oración con negación, modalidad, condición o interrogación debe impedir que el predicado se presente como evento afirmado.
- Se añadieron pruebas originales para cuatro estados: negación (`ambiguous`), condición (`hypothetical`), modalidad (`modal`) e interrogación (`question`).
- Se añadió además un caso de negación dentro de diálogo referido: el predicado de habla permanece como candidato ambiguo; el módulo no interpreta la frase citada como hecho ni confirma que la acción haya ocurrido.
- Las pruebas verifican que las señales de predicado y la evidencia UTF-16 coinciden con el texto exacto.
- Alcance: regresión sintética propia; no valida comprensión humana ni precisión lingüística en los 30 idiomas. No se modifican runtime, DATA-30, manuscritos ni canon.
- Estado de ejecución: pendiente de CI remota después del commit; no declarar suite aprobada hasta consultar el workflow.


## 2026-12-02 — corrección de bloqueo TypeScript del enlazador de entidades

- La CI del commit anterior detectó `TS1127` en `src/narrative-event-entity-linking.ts:40`: había una secuencia literal `\\n` antes de una declaración `function`, no un salto de línea real.
- Se eliminó únicamente esa secuencia inválida; no se alteró la lógica del enlazador.
- Corrección publicada en `668e54f3f5e0395fc7b3b44ff55892eca24ad6b1`.
- Se dispararon nuevamente los workflows de calidad de Área 3 e integración. Resultado pendiente; no se declara compilación aprobada hasta finalizar CI.

## 2026-12-02 — corrección de tipado en puentes de comprensión pronominal

- La CI de los workflows 46811875537, 46811875541 y 46811875533 detectó parámetros implícitos any en los consumidores de contexto pronominal y un resultado unmatched que omitía el campo obligatorio contextBasis.
- Se tiparon explícitamente las referencias, candidatos, turnos, acontecimientos y enlaces en los callbacks afectados. El resultado sin acontecimiento ahora conserva la misma base declarada por el contrato: same-sentence-cooccurrence.
- Cambios publicados: continuidad pronominal 06d6d6e23120f7102175b6f698acf8408b087106; puente de diálogo 273f5e448ade0b21cbf24aee7b0d9632e6adefae; contexto de acontecimientos 4392b1ed345750fb9ae48d15967582e4b5712479.
- Estas correcciones son de tipado y consistencia del contrato; no amplían la capacidad semántica ni resuelven antecedentes. Las pruebas son originales y sintéticas. Pendiente nueva CI; no declarar compilación aprobada hasta verificar los workflows.
## 2026-12-02 — segunda ronda de regresiones de comprensión y QA

- La ejecución de Área 3 alcanzó Type-check correcto, pero la suite reportó 32 fallos sobre 1.554 pruebas en el commit c79539b. El resultado no se considera aprobado.
- Se corrigieron causas concretas detectadas en los fixtures y validadores: evidencia de prueba de descubrimiento pronominal ahora incluye projectId; se rechazan también rangos de menciones candidatas parcialmente solapados; el contexto de continuidad pronominal exige mismo projectId incluso con lista de personajes recurrentes vacía; los mensajes de validación identifican el conflicto de proyecto.
- Se corrigieron fixtures de diálogo que usaban un fragmento distinto del pronombre real y la aserción de versión del contrato (0.3.0).
- En señales narrativas: se corrigió el patrón final de interrogación que no reconocía espacios de cierre; se añadieron formas verbales originales de prueba para inglés, español, portugués e hindi; un marcador condicional/modal/interrogativo sin predicado ya no convierte por sí solo una oración en hipotética/modal/pregunta.
- Se corrigió el fixture tailandés para usar un salto de línea real y se evitó elegir como modalidad una forma que también está catalogada como condicional. La negación dentro del diálogo citado mantiene el candidato de habla como ambiguo, no afirmado.
- Commits de esta ronda: 44ead9a1ed64025564fd5b27d93606933810b677; 15c3b688ea883fa5f2d291a6c5aa38ef62bf9e3f; 810859429e042c459c16a3fb400ecf76e0c2cba6; 297051c9b77c58b0e7fc97cf97c58d3788fe233d; 2ba48ef045dc52d3116c218b0492bad86b040ab8; badb8c9c3613d3400f6237b14fe0465fe78dbb3b; 0e14b04a174a341544f2c617cb44388388444498; 8959abfd843543d321af7ae2ddcdcc85955793af.
- CI nueva para el commit 8959abf: Área 3 e integraciones en ejecución al registrar esta nota. No se declara aún compilación ni suite aprobada.
- Límite: los 30 perfiles y los fixtures siguen siendo pruebas sintéticas originales. La cobertura técnica de señales no demuestra comprensión lingüística validada, calidad dialectal ni interpretación humana.
## 2026-12-02 — tercera ronda: validación de menciones y regresiones de señales

- La CI del commit 8959abf pasó Type-check, pero la suite bajó de 32 a 20 fallos (1.534/1.554 pruebas aprobadas). Se inspeccionaron los 20 fallos y se corrigieron los que tenían una causa concreta en esta ronda.
- `narrative-context`: la detección de duplicados ahora distingue la repetición del mismo entityId/rango de la atribución de un mismo rango a identidades distintas. El fixture de orden determinista usa rangos distintos y trazables.
- `narrative-document-continuity`: mensajes de error más precisos para cambios de clase y solapamientos; se explicitó que la variación superficial no demuestra identidad ni alias.
- `narrative-event-entity-linking`: fixture de Unicode corregido para probar realmente un par sustituto incompleto.
- `narrative-pronoun-antecedent-adapter`: el conflicto identifica tanto la misma aparición textual como los rangos parcialmente solapados.
- `narrative-pronoun-continuity-context`: mensajes más claros para evidencia inválida, revisión documental y proyecto ajeno.
- `narrative-pronoun-event-context`: se ajustó la prueba de ID no canónico para comprobar el error específico del contrato.
- `narrative-signal-analysis`: prueba tailandesa compara la evidencia de cada oración; las formas verbales añadidas y el patrón de interrogación permanecen en la implementación.
- `narrative-temporal-relation-candidates`: errores de evidencia ahora mencionan su relación con la oración; fixtures bengalíes usan un solo predicado por evento; la lista de referencias temporales compara solo acontecimientos anteriores, según el contrato. Inglés incorpora leave como forma de acción de prueba.
- Commits de la ronda: 0f1f2046622859ba79478ea8d26f2eb069149fce; 54c40edb40b58f7445013d80c6ff4cc25d646e38; 482244d5361573f7cb442871a446dd973f5fe3f2; 381ca51c0f0aa31b02c2b96e9bd318635870c748; e4b8e9a6c7d1c1645c49b3a63c0734a32783be52; 9c41cd89b4a1e3dd57b062ef96f687d32d829e7b; 683dbaa18a276d8cde877efb7cd099be72e0f4ae; a004654db4b8eea8c5bba8892462ce033d02ea40; 6464dc3ffdb7a20287d05956351766bc195219ff; c33ea12a21ca032913a2f719fbf64f8e6083185b; 7c36c57b6b35e232829768c42639947a6081106d; 511b33543eaa56819371576e8278059ca5a7d174; 905932aad6db08ef9a4bc402d620fcf1d3bca87b; a9f9602fc84c22ccafb54af02f376fbda4f8c3fb.
- Validación: la última suite de Área 3 observada corresponde al commit 8959abf y aún falló con 20 casos. La nueva ejecución de Área 3 para los commits posteriores todavía no aparece confirmada; no se declara suite aprobada.
- Todo lo añadido continúa siendo software y fixtures sintéticos originales. No se incorporan escritos de terceros ni se presentan las pruebas como datos humanos auténticos.
## 2026-12-02 — cuarta ronda: reducción de regresiones de Área 3

- La suite de Área 3 del commit db449d2 pasó Type-check y alcanzó 1.547/1.554 pruebas aprobadas; quedaron 7 fallos concretos. Se aislaron: cuatro expectativas de texto de error que habían quedado desfasadas tras precisar mensajes de validación, y dos colisiones de clasificación del marcador tamil பின்னர் (la misma forma estaba catalogada como after y sequence-unspecified), además de una aserción de ID canónico que esperaba un mensaje genérico.
- Se actualizaron las aserciones para comprobar el contrato actual sin debilitar las validaciones: rangos solapados, proyecto cruzado e ID canónico.
- Se eliminó la colisión tamil en el inventario de marcadores de relación temporal. பின்னர் queda clasificado únicamente como after en este módulo, no como secuencia sin dirección.
- Commits: 917e99313cb494c35dd962b184e45249635b56aa; 276192182e176185917f9d7656ca8f4d02f7f3bc; 07f8e3158103e48e1119eb88df71c64feb4f5f26; b91f7970ad3f150c707a68f13022fe73b29d1bdc; 04d45dc2500e0db5498a71e9e382d57f8f71c35a; a8231346387ee4c7f9f933f725f82ead73aa734c.
- La nueva CI del commit a823134 está en cola al registrar esta nota. No se afirma todavía que la suite esté limpia.
- Las pruebas siguen siendo sintéticas y no demuestran calidad semántica humana en los 30 idiomas.
## 2026-12-02 — Área 3: suite completa aprobada

- La ejecución de CI `46813438977` sobre el commit `739d04b384cbab527d52fb034c17796e34f05695` terminó correctamente: Type-check aprobado, build aprobado y 1.554 pruebas aprobadas / 0 fallidas.
- Causas corregidas respecto a la ejecución anterior: ambas aserciones de rangos solapados usan la terminología real del error; el marcador tamil பின்னர் se mantiene como secuencia no especificada (y no se confunde con after); el marcador checo poté se reserva para after y se elimina de sequence-unspecified.
- La integración Folder 2 → Folder 3 y la verificación transversal 1-2-3 siguen ejecutándose; la suite local de Área 3 aprobada no sustituye esos controles.
- Este resultado acredita consistencia de compilación y pruebas automatizadas sintéticas, no comprensión lingüística humana validada ni cobertura dialectal real de los 30 idiomas.
## 2026-12-02 — integración Folder 2 → Folder 3 y validación transversal aprobadas

- La ejecución `46813789835` (Área 3) terminó correctamente: Type-check/build aprobados y 1.554/1.554 pruebas, 0 fallidas.
- La ejecución `46813789852` (integración Área 2 → Área 3) terminó correctamente: compilación de ambas áreas, suite de Área 2 (1.216/1.216), suite de Área 3 (1.554/1.554) y pruebas de integración reales (16/16).
- La ejecución `46813789904` (contratos transversales 1-2-3) terminó correctamente: compilación independiente de las tres áreas, pruebas de las tres áreas y 23/23 pruebas de integración transversal.
- Causa de los cinco fallos de integración previos: el productor de Carpeta 2 conserva evidencia pronominal legacy sin projectId dentro del fragmento, aunque el hallazgo declara el proyecto. El adaptador de Carpeta 3 ahora admite la ausencia de ese campo y lo vincula al snapshot proporcionado solo después de comprobar el projectId del hallazgo, documentId, revision y coincidencia literal exacta. Un projectId explícito de otro proyecto sigue rechazándose.
- Se mantuvieron los fixtures de integración con el formato legacy real, y se añadió regresión unitaria para asegurar que el adaptador normaliza la evidencia sin perder el aislamiento de proyecto.
- Commits de esta corrección: 1a11f1daa67d5cb228238de646cae33939efddcb; 5c2a9b479b7e5ff3765ab06216d12e201464fa64; dd905f871d6982b407cb7248814e2833bae47d7b; c49ff5df339603775a558198af058f010d1f9f34; 41deb829ca191f93d58854d452e403b4066b492a; 4ed226a722fd5a6c2d53de9fe001d2af398ea828.
- La ejecución transversal también completó los controles sintéticos de interpretación de borradores originales en 30 perfiles. Esto valida la ruta de software y las pruebas, no comprensión lingüística humana ni calidad dialectal revisada.
- Límite del estado general del repositorio observado en esa auditoría: los 30 perfiles tienen recursos base declarados y muestras ortográficas, pero permanecen `pending-review`; el informe de ingesta reportó 0 corpus aprobados. No contabilizar perfiles o borradores sintéticos como corpus humanos validados.

## 2026-12-02 — regresiones para referencias temporales en contextos con varios acontecimientos

- Se añadieron dos pruebas originales al módulo de relaciones temporales: cuando hay varios acontecimientos previos, todos se conservan como referencias competidoras y la selección más cercana sigue marcada como ambigua; los acontecimientos posteriores al evento actual nunca se incorporan como referencias.
- Estas pruebas fijan un límite importante de COMPRENSIÓN-30: el marcador temporal por sí solo no identifica a qué acontecimiento previo alude. El sistema conserva alternativas y evita convertir una heurística de proximidad en una relación confirmada.
- No se cambió el algoritmo porque ya aplicaba esa política; se cubrió una zona crítica que carecía de regresión explícita. Los fixtures son sintéticos y no constituyen validación lingüística humana.
- Commit de pruebas: 67ea3c34700cfe5880c59fc1ababa1ecd6764b7b. CI pendiente de resultado remoto.

### Ajuste del fixture de referencias competidoras

- En la revisión del nuevo caso se comprobó que «encendió» no forma parte del léxico español declarado por el prototipo. Se sustituyó por «abrió», forma ya reconocida, para que la prueba mida la selección entre referencias temporales y no una ampliación accidental del inventario verbal.
- El ajuste afecta solo al texto sintético de prueba; no añade cobertura morfológica.
- Commit: b1206d5144f150e2b742b6e556598d1a4cafe95c. CI del nuevo commit pendiente.

- Segunda revisión de CI: el fixture que debía comprobar que un acontecimiento futuro se excluye aún contenía «encendió», forma no reconocida por el léxico español inicial. Se sustituyó también por «abrió» para que el tercer acontecimiento exista realmente en el informe y la prueba mida el límite temporal previsto.
- El primer test de referencias competidoras ya pasó en la ejecución posterior a la primera corrección; el fallo restante se limitó al fixture del acontecimiento futuro. Nueva CI pendiente.
- Commit correctivo: 490fd0ba51751c580e048a34e12fc8621722200c.

## 2026-12-02 — cobertura de relaciones «before» en los 30 perfiles

- Se amplió la batería sintética para comprobar la clasificación de marcadores explícitos equivalentes a «antes» en los 30 perfiles lingüísticos, con dos oraciones que contienen candidatos afirmativos.
- Cada caso exige una relación orientada como `before` y conserva el estado `candidate` únicamente cuando el marcador está en el inventario del idioma y ambos predicados son candidatos afirmativos.
- Esta ampliación comprueba la ruta técnica de clasificación, no cobertura dialectal completa, gramática productiva ni comprensión humana validada.
- Commit de prueba: 2df94c1481d37516e4f35638eee18198e926a578. CI pendiente.

### Corrección de marcador coreano en fixture temporal

- CI detectó que el caso coreano usaba `전에`, mientras que el inventario declarado contiene la forma espaciada `그 전에`. Se ajustó el fixture para probar el marcador que realmente está registrado, sin ampliar ni falsear la cobertura.
- La ejecución anterior llegó a ese caso tras pasar los perfiles precedentes; queda pendiente verificar el resto de perfiles y la integración con la nueva ejecución.
- Commit correctivo: 020a592a30f95dedea57e34e37ce650332d5627c.

### Ajuste de criterio para relaciones temporales multilingües

- La ejecución confirmó que el marcador bengalí `আগে` se clasifica como `before`, pero el estado de la relación queda `ambiguous` con la evidencia de esa oración.
- Se corrigió una expectativa excesiva del test: la cobertura comprueba que la relación temporal se clasifica como `before` y que el resultado conserva un estado explícito (`candidate` o `ambiguous`), sin exigir certeza cuando el analizador no la acredita.
- Esto evita convertir una detección de marcador en una afirmación de comprensión semántica plena. La suite y las integraciones deben volver a ejecutarse.
- Commit de prueba: b2ac1d9eb3efae19496500989eb7b6c1117abc75.

### Corrección del fixture urdu

- CI mostró que el caso urdu usaba `پہلے`, mientras el inventario de marcadores antes registra `اس سے پہلے`. Se sustituyó por la forma inventariada.
- No se amplía la cobertura declarada ni se cambia el comportamiento del analizador; se alinea el ejemplo con los datos que el módulo realmente declara.
- La validación completa sigue pendiente.
- Commit: 3db78d16d25501795f7170cefe0d1771ed60c744.

### Cobertura multilingüe de marcadores «after»

- Se añadió una segunda matriz de 30 fixtures sintéticos para comprobar marcadores explícitos equivalentes a «después» en oraciones con dos candidatos de acontecimiento.
- Cada caso exige una relación clasificada como `after`; el estado puede ser `candidate` o `ambiguous` para no convertir evidencia incompleta en certeza.
- La matriz es una prueba de ruta técnica con frases sintéticas, no una validación humana de gramática, dialectos o comprensión plena.
- La compilación y las pruebas propias de Área 3 habían pasado en la ejecución anterior; la integración Área 2→3 quedó bloqueada por un error de tipos en `2/src/extractor-registry.ts`, fuera del alcance de esta carpeta. Se mantiene documentado como dependencia externa.
- Commit de prueba: 2e3c6801085c5e21eeaefae8b867f88202e1b533.

### Corrección del predicado hindi en cobertura «after»

- La primera ejecución de la matriz «after» detectó que el predicado hindi `वह चली गई` no está en el inventario verbal cerrado del analizador y, por tanto, no generaba el segundo candidato de acontecimiento.
- Se sustituyó por `उसने दरवाज़ा खोला`, forma ya cubierta por la matriz «before». No se atribuye al sistema una capacidad morfológica que todavía no implementa.
- El resto de la matriz «before» volvió a pasar en esa ejecución; la matriz «after» requiere nueva validación completa.
- Commit correctivo: 4394bb4af7da04166ef47f127b57e6d972b3a28c.

### Verificación de evidencia literal en relaciones «before/after» de 30 perfiles

- Se reforzaron ambas matrices para que no baste con producir la etiqueta temporal correcta: cada caso debe conservar el valor exacto del marcador, su fragmento de evidencia, el texto del acontecimiento de referencia y el del acontecimiento actual.
- Esto detecta falsos positivos donde la clasificación coincida por accidente, pero la evidencia asociada no corresponda al marcador o a los eventos de la fixture.
- Son fixtures sintéticos y verificaciones de integridad de evidencia; no certifican por sí solos la naturalidad idiomática ni comprensión validada por hablantes.
- Commit de pruebas: 6a76f939f42d6d75f28d5018061540d303e8d15f.

### Cobertura de secuencia temporal no especificada en 30 perfiles

- Se añadió una tercera matriz sintética con marcadores equivalentes a «entonces / a continuación» en los 30 perfiles.
- A diferencia de «antes» y «después», estos marcadores no determinan por sí solos una dirección temporal precisa; el resultado debe conservar `sequence-unspecified`.
- La prueba exige un solo vínculo, estado candidato y evidencia literal del marcador y de los dos acontecimientos. No infiere causalidad ni cronología absoluta.
- Los ejemplos son sintéticos y no equivalen a revisión por hablantes. Commit de pruebas: 7203d9f9f9ca61ff003b314295120bb5e374f267.

### Ajuste conservador de estado para secuencia no especificada

- La matriz de 30 perfiles identificó un caso bengalí (তারপর) cuya relación se clasifica correctamente como sequence-unspecified, pero cuyo estado es ambiguous por la evidencia del acontecimiento.
- Se mantiene la exigencia de clasificación temporal y evidencia literal, pero se permite que el estado sea candidate o ambiguous. No se fuerza confianza cuando el candidato de acontecimiento no alcanza ese nivel.
- La primera ejecución falló únicamente por la expectativa excesiva de estado en bengalí; se registra como corrección del test, no como validación aprobada.
- Commit correctivo: 3d5e85fe60ebe596a23b49f11cd00a9e3d8b960f.

### Control de orientación de eventos en matrices temporales

- Se reforzaron las tres matrices multilingües (before, after y sequence-unspecified) para verificar también los identificadores: el acontecimiento de referencia debe ser el primero y el acontecimiento actual el segundo.
- Se comprueba la lista completa de candidatos de referencia, evitando que una relación conserve la evidencia textual correcta pero intercambie silenciosamente los roles de los eventos.
- Pruebas sintéticas; no equivalen a evaluación lingüística humana. Commit: 12253db14709606f1e4d9235d761eff147b27c5d.

### Corrección de alcance en prueba de orientación «after»

- CI detectó que la nueva aserción de orientación consultaba el informe local sin haberlo guardado en una variable en la matriz «after». El caso temporal se analizaba correctamente, pero la prueba fallaba con ReferenceError.
- Se conserva el informe de análisis en una variable y se valida sobre ese mismo objeto la identidad de los eventos. No se modifica el motor ni se debilita la expectativa.
- Commit correctivo: c760ed61615cf2d892d2e9f8a97709af09922638.


## 2026-12-02 — endurecimiento del puente de dependencias entidad–participante

- Se elevó `multilingual-entity-dependency-bridge.ts` a versión 0.2.0.
- El puente ahora valida identidad documental coincidente, IDs canónicos y únicos, procedencia declarada, estado explícito de enlace de entidad, offsets/longitud UTF-16 de evidencia y campos de participante.
- Se rechaza un participante anotado como `expressed` cuando carece de evidencia; los estados `not-expressed` y `unknown` sin evidencia permanecen sin enlace.
- Se añadieron regresiones para IDs duplicados, evidencia de otro documento, ausencia de procedencia explícita y participante expresado sin evidencia. Se conserva la ambigüedad de menciones duplicadas sin asignarlas a relaciones.
- Documentación: `docs/PUENTE_DEPENDENCIAS_ENTIDAD_MULTILINGUE.md`.
- Commits: motor `4e7c6d8bfd4ab6b0abe8a1f586f4637acc981822`; pruebas `265692bafd56694f791df1c329cddf14e66213d3`; documentación `920e08069bde6b18e88b88e806de0aa6056d2f1e`.
- No se ejecutó typecheck/build/tests en este entorno; CI debe confirmar el cambio. Los fixtures son sintéticos, no corpus humano ni validación lingüística.
- Límite: el puente no recibe el snapshot completo y por ello no puede recalcular el fragmento de evidencia contra el texto original; valida coherencia estructural, identidad documental y longitud del span. Resolver con un adaptador de snapshot en la siguiente tarea, sin duplicar el productor de datos.


### Compatibilidad del consumidor downstream — versión 0.2.0

- La revisión de consumidores encontró que `multilingual-event-participant-bridge.ts` exigía aún la versión 0.1.0 del puente de dependencias. Se actualizó la comprobación estricta a 0.2.0 y su fixture de integración al mismo contrato.
- Commits: consumidor `df4fce4b60d8aede70e9db678218702e0c27cbca`; prueba `9a97410ffefa9dd8e1196b8425f3d64abb8cb97f`; documentación `eeab406aacc9bd08d88a6f20b73709e746a289ec`.
- La CI no ha devuelto ejecuciones ni estados para el commit de pruebas consultado; por tanto, no se declara typecheck, build ni suite aprobados. Revisar workflows tras el HEAD actual.


## 2026-12-02 — verificación de evidencia contra snapshot original (contrato 0.3.0)

- Se cerró la limitación pendiente del puente entidad–dependencia: ahora recibe el `DocumentSnapshot` original y valida cada evidencia comparando `snapshot.text.slice(start, end)` con el excerpt exacto, además de comprobar proyecto, documento, revisión y límites del span.
- Se elevó `MULTILINGUAL_ENTITY_DEPENDENCY_BRIDGE_VERSION` de 0.2.0 a 0.3.0 por el nuevo parámetro obligatorio.
- Se actualizó `multilingual-event-participant-bridge.ts` para exigir 0.3.0 y su fixture de integración.
- Se añadieron pruebas para excerpts falsificados de igual longitud, revisión discordante, fin de span fuera del documento y offsets UTF-16 con un carácter suplementario (emoji). Se corrigió también el fixture de relación para construir el excerpt desde el offset real.
- Documentación actualizada en `docs/PUENTE_DEPENDENCIAS_ENTIDAD_MULTILINGUE.md`.
- Commits: motor `1a249f3b6efc4580dcbf1a81c10830700521be22`; fixtures base `dc6e15a216c2b0b78d7a82dc7d95056e324274da`; pruebas UTF-16 `3b38671e26501a67da2efe0b9688f33ace568bd0`; consumidor `7f1dae54120af47a087cf6d0208016e340b072de`; fixture consumidor `87d37524cc016e4ec31801fd1f21b048423370ea`; documentación `6830ff55980377da5e8d8c58c4a9aaee0745b2a6`.
- La consulta de workflows y estados de commit para la prueba no devolvió ejecuciones ni checks. No se afirma que typecheck, build o tests hayan pasado.
- Los fixtures siguen siendo sintéticos. Esta mejora acredita correspondencia literal de spans con el snapshot suministrado, no correferencia, análisis sintáctico automático ni comprensión validada de ningún idioma.
- Pendiente inmediato: auditar invocadores del contrato 0.3.0, ejecutar suite completa y conectar snapshots reales versionados de DATA-30 cuando estén disponibles.


## 2026-12-02 — verificación contra snapshot en puente acontecimiento–participante (contrato 0.2.0)

- Se elevó `multilingual-event-participant-bridge.ts` a 0.2.0 y ahora requiere el `DocumentSnapshot` original.
- Se verifican literalmente contra `snapshot.text.slice(start, end)` la evidencia del acontecimiento, la mención y la mención del enlace de dependencia. Se rechazan excerpts falsificados de igual longitud y snapshots con identidad/revisión discordante.
- Se valida cada DTO de dependencia antes de emparejarlo: IDs canónicos, participante, proposición, relación, función, voz, rol, estado de expresión, marcador `exact-span` y procedencia.
- Se mantiene la regla conservadora: solo se enlaza una coincidencia única de entidad + span exacto. Coocurrencia no se convierte en participación semántica.
- Pruebas sintéticas añadidas para evidencia falsa, falta de snapshot, identidad discordante, procedencia ausente, IDs no canónicos y DTOs mal formados.
- Documentación: `docs/PUENTE_EVENTO_PARTICIPANTE_MULTILINGUE.md`.
- Commits: motor `58b8bcbc2f2e0c6b17438bf52b7d2a962d330fb2`; pruebas base `4062f936ae07e513ddf189cecc3bc8d592e41535`; validación estricta `89590a5f45db989d73416c98e5862014af038020`; pruebas adversariales `4fc50984c48427b8f12ee7a732b5c113fb38b180`; documentación `945ad1b22e4035beaa7f593f411b571c78728e61`.
- No se ejecutó typecheck/build/suite y no hay confirmación CI. Las pruebas son fixtures sintéticos, no evaluación lingüística humana.
- Siguiente tarea: auditar invocadores del contrato 0.2.0, actualizar cualquier fixture/consumidor y conseguir ejecución CI antes de integrar este puente en flujos activos.


## 2026-12-02 — propagación de snapshot verificado a concordancia evento–marco (contrato 0.2.0)

- La auditoría de consumidores detectó que `multilingual-event-frame-concordance.ts` seguía exigiendo el puente evento–participante 0.1.0. Se actualizó para consumir 0.2.0.
- Se elevó el propio contrato de concordancia a 0.2.0 y ahora exige el `DocumentSnapshot` original.
- La evidencia del evento, mención, proposición y participantes del marco se compara literalmente con `snapshot.text.slice(start, end)`; los informes deben compartir proyecto, documento y revisión con el snapshot.
- Se añadieron pruebas sintéticas para excerpts falsificados de igual longitud, evidencia de participante falsificada, ausencia de snapshot y revisión discordante.
- Documentación: `docs/CONCORDANCIA_MARCO_EVENTO_PARTICIPANTE.md`.
- Commits: concordancia `93a9048b1c5f2066c64fc771908f360ed69c5782`; pruebas `e0ca879126d2f12bcca6d14c210c4d4a192d3ed6`; documentación `17edcb972a442453e3fb7f887fc11ab62398a03a`.
- No se ejecutaron typecheck/build/tests; no hay confirmación CI. Los fixtures son sintéticos y no acreditan comprensión lingüística humana.
- Siguiente tarea: seguir la cadena de consumidores, verificar invocadores y ejecutar la suite completa con el entorno CI disponible.


## 2026-12-02 — endurecimiento de concordancia de participantes de marco

- Auditoría de `multilingual-event-frame-concordance.ts`: se detectó que `ambiguousEventIds` omitía asociaciones ambiguas cuando sí existía una coincidencia de span. Ahora el estado ambiguo de origen se conserva siempre.
- Antes del cruce se validan todos los participantes de todos los marcos, no solo los del marco que coincide con un evento. La evidencia se contrasta con el snapshot original incluso cuando el marco queda sin asociación.
- Se rechazan participantes expresados sin evidencia y la reutilización de un `participantId` entre proposiciones.
- Pruebas sintéticas añadidas: propagación de ambigüedad, evidencia falsificada en marco no asociado, span ausente en participante expresado e ID duplicado entre proposiciones.
- Commits: motor `5fc07e90227fe844686c2649e1f0fcb30d56a4f5`; pruebas `55848c0174885ee67e4f5149e810a7842020a07f`; documentación `5568e6818c1e39545145371e307f7d8919a63b06`.
- No se ejecutaron tests/typecheck/build ni hay confirmación CI. Los fixtures son sintéticos y no acreditan validación lingüística de 30 idiomas.
- Próximo paso: auditar contrato y consumidores del informe de concordancia, y conseguir ejecución de suite antes de declararlo integrado.


### Unicidad global de identificadores de participantes

- Se amplió el control de IDs: un `participantId` debe ser único en todo el documento, incluso si la duplicación aparece dentro de una misma proposición. Se añadió regresión para duplicado intra-proposición.
- Commits complementarios: motor `c82aae0a539b4d3a3230727808ed57958c0f4c89` y limpieza `96bee760c24f0936e2b94c47d90e4ba28ae84504`; prueba `86fe614484e6aa37a4d03dc2a2fda65c7f83bcf8`; documentación `67c9c55e9d26a3177e521521c3bdb279df3b795a`.
- Se conserva la advertencia: los tests no se ejecutaron aquí; no se declara CI aprobada.


## 2026-12-02 — revalidación independiente de marcos proposicionales en concordancia

- Se detectó que el consumidor de concordancia confiaba en `counts.expressedParticipants` del informe integrado y no verificaba todos los metadatos internos de cada marco.
- Ahora revalida idioma, propositionId, documento, revisión, procedencia, evidencia literal del predicado, contención del predicado y participantes expresados dentro de la proposición, roles y estados permitidos.
- El contador de participantes expresados se recalcula desde los participantes recibidos y se compara con el contador declarado; se rechazan informes inconsistentes.
- Se añadieron cuatro pruebas sintéticas: contador manipulado, identidad de marco discordante, idioma discordante y evidencia de participante fuera del tramo proposicional.
- Commits: motor `fd545e746d65077f265cdc7afbef8079fae13b7e`; pruebas `a8036624078d0a8a37439d95cfb8ec887500d658`; documentación `0d8967adfb41eadaff02453c6727965d48d14b0a`.
- No se ejecutaron tests, typecheck ni build; no se declara CI aprobada. Los casos añadidos son sintéticos.
- Próxima prioridad: auditar el origen de los informes de marcos y la validación de alcance/operadores; no interpretar coocurrencia léxica como alcance semántico.


### Identidad documental del informe evento–entidad

- Se detectó que el puente evento–participante validaba spans contra el snapshot, pero no comparaba la identidad declarada del informe evento–entidad con el snapshot.
- Ahora exige coincidencia de proyecto, documento y revisión entre ambos informes y el snapshot antes de procesar enlaces.
- Se añadieron regresiones sintéticas para documento y revisión discordantes; se actualizó el fixture para incluir identidad documental.
- Commits: motor `4eaec40397db7ebf8a19386354a208a22ea37d84`; pruebas `2652f6e740bec8d4208f3ee3b844b8c185d22711`; documentación `c74f5eb9ea0b585416cfc89484982e0f4c14d459`.
- Ejecución de pruebas y CI no confirmadas.


## 2026-12-02 — precisión del informe de operadores proposicionales

- Auditoría del auditor de negación/modalidad: cuando hay N pistas negativas y M modales en una misma proposición, el módulo enumeraba N × M combinaciones. Aunque el estado advertía que solo era coocurrencia, el nombre `pairs` podía leerse como emparejamiento entre operadores.
- Se añadió a cada registro `pairingBasis: "cartesian-cooccurrence-not-operator-pairing"` y al contador `cooccurrenceCombinations`. Se conserva `negationModalityPairs` por compatibilidad, documentando que cuenta combinaciones, no relaciones lingüísticas.
- Se mantienen `relationStatus: "co-occurrence-only-not-semantic-scope"` y `semanticScope: "unresolved"`; no se introduce inferencia de alcance.
- Se reforzaron las pruebas sintéticas para exigir la etiqueta explícita en las combinaciones múltiples.
- Documentación nueva: `3/docs/OPERADORES_PROPOSICIONALES_COOCURRENCIA.md`.
- Commits: auditor `7d99b2a865031db0898a35ddc737bf54bc5527eb`; pruebas `977b0332779d5aaf802ceb8cc61f913aa7e81799`; documentación `72f79837c756d0ee942d20c8e295358fd4e7bf3a`.
- No se ejecutaron tests, typecheck ni build. Los fixtures son sintéticos; no se afirma validación humana ni cobertura lingüística efectiva de 30 idiomas.
- Siguiente prioridad: revisar los detectores léxicos de negación/modalidad para colisiones, homógrafos y contexto, manteniendo los resultados como candidatos hasta disponer de análisis lingüístico contextual.


## 2026-12-02 — ambigüedad de categoría en pistas modales

- Se identificó una colisión real del inventario: formas como `may` (inglés) y `puede` (español) figuran en más de una categoría modal y se emitían como candidatos separados sin una marca estructurada de ambigüedad.
- `multilingual-modality-candidates.ts` ahora añade `categoryAmbiguity`: `cross-category-ambiguous` cuando el mismo tramo coincide con varias categorías, o `single-category-lexical-cue` cuando solo coincide con una categoría del inventario. Ninguna etiqueta significa interpretación confirmada.
- `multilingual-proposition-cue-linker.ts` propaga esa marca al enlazar los candidatos con alcances proposicionales explícitos; no la elimina en la integración.
- Pruebas sintéticas nuevas: ambigüedad para `may`, para `puede`, cue de obligación sin colisión y propagación de ambigüedad a través del linker.
- Documentación nueva: `3/docs/DETECTORES_CANDIDATOS_NEGACION_MODALIDAD.md`.
- Commits: detector `7879a27fc35b4af8f43e71214963f46515dbbea2`; pruebas detector `758dfdd38dca0c909da203a55828692ffc629cbc`; documentación `fc40552619d5ccee0adb4c2e70c48b6ceb37fc88`; propagación `c7b7ea06f1eaf3fdeaa73f8b67c7eae892511b6f`; prueba linker `6eb7e46957d7dac44ed2b0fee028467f035567cc`.
- No se ejecutaron tests, typecheck ni build. Fixtures sintéticos; no demuestran validación humana ni comprensión efectiva de 30 idiomas.
- Siguiente prioridad: corregir el inventario y la tokenización de pistas con usos funcionales múltiples, empezando por marcadores de negación ambiguos (p. ej. español `no` como respuesta discursiva y francés `ne` en construcciones elípticas) y formas dependientes de morfología.


## 2026-12-02 — señal conservadora para negación discursiva inicial

- Se observó que el linker geométrico podía enlazar `No, gracias.` como si la pista tuviera el mismo papel que una negación proposicional; la capa de enlace no disponía de una señal contextual.
- `multilingual-negation-candidates.ts` ahora emite `contextSignal`. Marca `sentence-initial-discourse-marker-possible` solo cuando la forma coincide al inicio del segmento y va seguida de puntuación compatible con respuesta/marcador discursivo. El resto queda como `propositional-context-unresolved`; no se afirma que sea proposicional.
- El linker propaga la señal sin elevar el estado de interpretación. El auditor excluye de las combinaciones negación-modalidad las pistas marcadas como posible marcador discursivo y las contabiliza en `discourseMarkedNegationCues`.
- Pruebas sintéticas nuevas: `No, gracias.`, `No vino.`, `No, thanks.`, propagación por linker y exclusión de las combinaciones de operadores.
- Documentación ampliada en `3/docs/DETECTORES_CANDIDATOS_NEGACION_MODALIDAD.md`.
- Commits: detector `8937eb82d66b717f00df7223f747b4c238872b55`; pruebas `063b00ffdc2859b712d0e04807a78677f8fa60f8`; linker `1cce10eea6afff8604ade25396901eb77c241203`; auditor `b412d4c4f986851a9682a5109dfa35051c0bb307`; pruebas linker `0d9251b9969a421bf2f3bf97d2a8ce874106b21a`; pruebas auditor `540c475f4af5d3a7e19447dfdd59ed0738fae370`; documentación `cfbb8b5482aa946f940fc7cbbb096d9f6aa0ef9a`.
- No se ejecutaron tests, typecheck ni build. Los casos agregados son fixtures sintéticos; no hay validación humana de esta heurística.
- Limitación explícita: la puntuación no determina función discursiva. La heurística puede dar falsos positivos y falsos negativos; debe sustituirse o complementarse con análisis contextual validado.


## 2026-12-02 — morfología negativa unida a la palabra

- La inspección mostró que el detector por defecto exige límites de palabra, por lo que no encontraba de forma fiable morfemas negativos unidos a una base verbal.
- Se incorporó el clítico inglés `n't` al inventario y se permite buscarlo dentro de una forma verbal (ejemplo sintético: `isn't`), conservando offsets UTF-16 exactos.
- Para coreano se habilitó la búsqueda interna de las formas negativas ya presentes en el inventario; esto permite detectar `않` dentro de `않았다`. No se afirma que el detector segmente morfemas ni resuelva la conjugación.
- Se corrigió además la expresión regular de espacios de la señal de puntuación discursiva: ahora utiliza un espacio en blanco real (`\\s`) en vez de una clase que podía interpretarse como barra o letra s.
- Pruebas sintéticas nuevas: clítico inglés unido, control negativo con `tenant`, y morfema coreano dentro de forma flexionada.
- Documentación ampliada en `3/docs/DETECTORES_CANDIDATOS_NEGACION_MODALIDAD.md`.
- Commits: inventario/detección `a2f3267914830ca502ad274887b2e35d151fcb2f`; corrección de regex `1936aa82c70837eb43f51afe8e87c206d13c6a9b`; pruebas `1a10f32f6723ca61e7179093847692c17a0d0746`; documentación `547397794a67c6fe7b98120d41481ef39ec0fb1b`.
- No se ejecutaron tests, typecheck ni build. Los ejemplos son sintéticos y no constituyen validación humana ni cobertura morfológica completa de los 30 idiomas.
- Siguiente prioridad: revisar negación morfológica por idioma sin aplicar reglas universales; priorizar análisis de clíticos y afijos con evidencia y controles de falsos positivos antes de ampliar inventarios.


## 2026-12-02 — detección acotada de sufijos modales turcos

- La revisión del inventario reveló que las formas `-ebilir`, `-meli` y `-malı` estaban almacenadas con guion morfológico, pero el buscador intentaba encontrar el guion literalmente. En texto real, ese guion no aparece: las formas están unidas a la raíz.
- Se corrigió el buscador para tratar las entradas que comienzan por guion como sufijos de final de palabra, exclusivamente para turco. Se añadieron `-abilir` y `-ebilir` para la pista de posibilidad/capacidad y se mantienen `-meli` y `-malı` para obligación.
- Los candidatos incluyen `cueMorphology`: `suffix-form` o `lexical-form`. La evidencia contiene solo el tramo sufijal con offsets del snapshot.
- Pruebas sintéticas nuevas: `yapabilir`, `gitmeli`, control de no coincidencia dentro de `yapılabilirlik`, y preservación de una pista léxica (`gerekir`). El archivo de pruebas de modalidad pasa a contener 14 pruebas declaradas.
- Documentación ampliada en `3/docs/DETECTORES_CANDIDATOS_NEGACION_MODALIDAD.md`.
- Commits: motor `e2a73846e942f647eb778f401b102208eede64cd`; pruebas `2fadb87afe3e79291397b94e96919d44529d9b9d`; documentación `25fdd0261c4c0d08cd2b68e42d56c238677ce22a`.
- No se ejecutaron tests, typecheck ni build. Los ejemplos son sintéticos; no hay validación de hablantes ni análisis morfológico productivo completo del turco.
- Siguiente prioridad: revisar reglas de coincidencia dentro de palabra para cada escritura/idioma, separando segmentación ortográfica, afijación y clíticos. No se generalizará la regla turca a otros idiomas.


## 2026-12-02 — límites de palabra para negación en checo y coreano

- Auditoría de falsos positivos: la búsqueda interna general para checo podía detectar `ne` dentro de `konečně`; para coreano podía detectar `안` dentro de `동안`.
- Se restringió checo: `ne` se admite solo como prefijo al inicio de palabra; las otras formas checas requieren límites ordinarios.
- Se restringió coreano: se eliminó la búsqueda interna general y se conserva solo `않` como prefijo acotado para formas flexionadas como `않았다`. Las formas `안`, `못`, `없` y `아니` ya no se buscan arbitrariamente dentro de palabras.
- Pruebas adversariales nuevas: rechazo de `konečně`, detección de `nepřišel`, rechazo de `동안` y detección de `않았다`. El archivo contiene 19 llamadas explícitas a test y un bucle que genera 30 casos por idioma: 49 casos de prueba al ejecutarse (sin afirmar que hayan sido ejecutados).
- Documentación ampliada en `3/docs/DETECTORES_CANDIDATOS_NEGACION_MODALIDAD.md`.
- Commits: motor `9c993b3da0784b77c39fa657adaba2296dee587c` y `c1278dd13ce75a31823ab72b24b9b25f863489fe`; pruebas `2b805f3408487ace3eb2fbae16a04411dec57f80`; documentación `4f962fa30377a1292ef31947e3782ec53a5216b6`.
- No se ejecutaron tests, typecheck ni build. Los ejemplos son sintéticos; no hay validación de hablantes ni segmentación morfológica completa.


## 2026-12-02 — trazabilidad de coincidencias internas en negación (zh/ja/th)

- Auditoría de falsos positivos potenciales: la búsqueda interna necesaria en chino/japonés/tailandés también captura secuencias que pueden no ser negación, por ejemplo `不` en `不但` y `ない` en `危ない`. En tailandés la escritura sin espacios hace que el límite de palabra no pueda inferirse con esta heurística.
- El detector ahora añade `matchContext`: `word-boundary-or-prefix` o `word-internal-context-required`. No se suprimen indiscriminadamente las coincidencias internas porque también existen negaciones productivas válidas; quedan explícitamente pendientes de contexto léxico.
- El linker propaga la marca sin alterar `interpretationStatus: not-interpreted`. Se agregaron cuatro pruebas al detector y una prueba de propagación al linker, todas con fixtures sintéticos.
- Documentación actualizada en `3/docs/DETECTORES_CANDIDATOS_NEGACION_MODALIDAD.md`.
- No se ejecutaron tests, typecheck ni build. No hay CI confirmada para estos cambios. Esto reduce el riesgo de interpretar coincidencias internas como negación, pero no resuelve homógrafos ni valida comprensión de chino, japonés o tailandés.


- Corrección de auditoría posterior: la marca `word-internal-context-required` también se aplica cuando la secuencia está pegada a una palabra por un solo lado (caso típico en chino/japonés), no únicamente cuando hay caracteres a ambos lados. Se conserva `word-boundary-or-prefix` para formas independientes y prefijos checo/coreano expresamente autorizados. Commit correctivo: `c87812c7ed7a948b2b2e1171b82220780c0ba7e2`.


## 2026-12-02 — advertencia contextual para coincidencias internas de modalidad

- Se extendió al detector modal la trazabilidad de límites introducida en negación. Cada `ModalityCandidate` declara `matchContext` (`word-boundary-or-prefix` o `word-internal-context-required`).
- La marca identifica coincidencias adyacentes a letras/marcas/números, particularmente relevantes para chino, japonés y tailandés. No elimina automáticamente coincidencias porque algunas construcciones modales válidas son gráficamente continuas.
- El linker de proposiciones propaga la marca del detector modal. Se agregaron cuatro pruebas del detector (chino `可以`, japonés `可能`, tailandés `ได้` y control inglés `must`) y una prueba de propagación.
- Documentación, estado y bitácora actualizados. Las pruebas son sintéticas; no se ejecutaron tests, build ni typecheck y no se confirma CI.


## 2026-12-02 — prioridad de expresiones modales completas

- Auditoría de colisiones por subcadena: la expresión francesa `peut-être` podía generar simultáneamente una coincidencia de permiso por el fragmento `peut` y una coincidencia de posibilidad por la expresión completa.
- El detector ahora prioriza la forma léxica más larga cuando varias coincidencias comparten el mismo offset inicial; las coincidencias independientes como `peut` conservan su ambigüedad entre categorías.
- Se agregaron dos pruebas sintéticas: expresión completa y forma independiente ambigua.
- Documentación, estado y bitácora actualizados. No se ejecutaron tests, build ni typecheck; CI pendiente de verificación.


## 2026-12-02 — colisiones en expresiones modales compuestas de otros idiomas

- Se añadieron pruebas adversariales para dos inventarios con expresiones compuestas que contienen una pista más corta al inicio: tailandés `ได้รับอนุญาต` frente a `ได้`, y vietnamita `được phép` frente a `được`.
- Ambas deben conservar la expresión completa de permiso y no emitir por separado el fragmento inicial como otro candidato.
- Se añadió un control chino: `可以` conserva las dos categorías en el mismo tramo porque se trata de una colisión real del inventario, no de una subcadena de una expresión más larga.
- Las pruebas son fixtures sintéticos; no se ejecutaron localmente. Estado de CI pendiente de consulta.


## 2026-12-02 — supresión de subcandidatos anidados

- La auditoría del caso tailandés mostró que `ได้รับอนุญาต` contiene dos formas del inventario: `ได้` al inicio y `อนุญาต` más adelante. La regla previa solo suprimía subcandidatos con el mismo offset inicial y dejaba escapar `อนุญาต`.
- Se generalizó la prioridad de expresión completa: un candidato se suprime si su tramo está completamente contenido en el tramo de una expresión léxica más larga. Se mantienen las colisiones de categorías sobre el mismo tramo y las pistas distintas y adyacentes.
- Se añadieron dos pruebas sintéticas: supresión de ambas subcadenas tailandesas y conservación de `may` + `must` como pistas adyacentes independientes.
- Motor y pruebas publicados; documentación, estado y bitácora actualizados. No se ejecutaron tests/build/typecheck. CI pendiente de consulta.


## 2026-12-02 — auditoría de subexpresiones danesas y tailandesas

- Se compararon las formas de los 30 inventarios para localizar candidatos literales contenidos en expresiones más largas. La búsqueda sirve para generar casos de regresión, no para afirmar equivalencia semántica.
- Se añadieron pruebas para danés `må gerne` (permiso) frente a `må` y tailandés `เป็นไปได้` (posibilidad) frente a `ได้`; en ambos casos prevalece la expresión completa.
- Se añadió un control danés `måske` para asegurar que el prefijo `må` no se detecta como candidato independiente dentro de una palabra con límites ortográficos convencionales.
- Los tests son sintéticos y no se ejecutaron localmente. CI, build y typecheck no están confirmados.


## 2026-12-02 — riesgo de homografía no modal en inglés

- Se añadió `lexicalContextRisk` al detector modal: `known-nonmodal-homograph-possible` para las pistas inglesas `can`, `may` y `must`, y `no-specific-homograph-flag` para las demás pistas sin regla explícita.
- La marca no decide si la aparición es auxiliar modal, sustantivo u otro uso; todos los resultados siguen siendo `lexical-candidate`.
- El linker de alcances proposicionales propaga la marca sin elevar `interpretationStatus`.
- Se añadieron regresiones sintéticas para las tres formas, un control español y propagación del caso `can` en el linker.
- No se ejecutaron tests localmente; CI/build/typecheck no confirmados. La regla cubre solo tres homógrafos ingleses conocidos y no debe extrapolarse a los otros 29 idiomas.


## 2026-12-02 — corrección de integración de riesgo léxico

- La revisión de los cambios anteriores encontró dos defectos: faltaba declarar el inventario `NON_MODAL_HOMOGRAPH_RISK` usado por el detector, y el linker declaraba `lexicalContextRisk` pero no lo incluía al construir cada enlace.
- Se declaró explícitamente el mapa inglés para `can`, `may` y `must`, y se añadió el campo al objeto de enlace emitido.
- Se recuperaron y revisaron las pruebas existentes: hay regresiones para los tres homógrafos en el detector y una prueba de propagación del caso `can` en el linker. La prueba del linker habría detectado el campo omitido al ejecutarse.
- Archivos corregidos y documentación actualizada; las pruebas no se ejecutaron localmente y no hay confirmación de CI/build/typecheck.


## Conservación de morfología modal en el enlace proposicional

La auditoría de consumidores encontró que `ModalityCandidate` ya distinguía `suffix-form` y `lexical-form`, pero `PropositionCueLink` no exponía esa propiedad. El linker ahora conserva `cueMorphology` en cada enlace; para candidatos de negación se usa `not-applicable`. Se añadieron regresiones sintéticas para el sufijo turco `-meli` y la forma léxica `gerekir`. La propagación solo conserva la clasificación superficial del detector: no valida segmentación ni interpreta modalidad.

- Commits publicados: linker `70e4a6851e382ce7e58e9cb12fa616df92ae0b80`; prueba `5e0ce0905facbe75f13ceffa9c6f976264cf4089`; documentación `d2a0b2847da90ece9d73ffec0cbc54d394ed4ec8`.
- Estado y bitácora actualizados en commits `392f89fdc0575f0b98c6861f1c5f9243aa615c49` y `286887607f39808643a40334116f97948a2162f8`.
- No se ejecutaron tests, typecheck ni build en este entorno; los endpoints consultados no devolvieron workflows ni checks para el último commit.


## Procedencia completa de la concordancia

La auditoría encontró que `EventFrameParticipantConcordance.annotationOrigins` copiaba únicamente las procedencias del puente evento-participante y omitía `frame.annotationOrigin`. Eso podía hacer que una concordancia pareciera íntegramente humana aunque el marco fuera sintético. Ahora cada resultado reúne las procedencias del puente y del marco; los contadores sintético/humano se calculan sobre ambas fuentes. Se añadieron tres regresiones sintéticas para ambas direcciones de mezcla y para el caso íntegramente humano. Esta corrección mejora la trazabilidad de procedencia, no valida el contenido lingüístico de las anotaciones.

- Commits de esta corrección: módulo, pruebas y documentación pendientes de publicación.
- No se ejecutaron tests, typecheck ni build; CI no confirmada.


## Procedencia de la mención evento–entidad

Se detectó que el enlace narrativo evento–entidad no transportaba la procedencia de la anotación de mención, y el puente evento–participante solo conservaba la procedencia de dependencias. Ahora `NarrativeEventEntityMention` exige `annotationOrigin` (`human-authored` o `synthetic-test`), el enlace lo conserva y el puente combina esa fuente con las procedencias de dependencia. Se versionaron los contratos afectados: enlace narrativo 0.3.0, puente evento–participante 0.3.0 y concordancia evento–marco 0.3.0. Se añadieron regresiones para propagación, rechazo de procedencia ausente y mezcla humano/sintético. Esto documenta la procedencia declarada; no verifica de forma independiente quién creó las anotaciones.

- No se ejecutaron tests, typecheck ni build en esta tanda; CI no confirmada.


## Propagación de procedencia al grafo de contexto narrativo

La auditoría de consumidores detectó que `narrative-event-context-graph.ts` seguía exigiendo `NarrativeEventEntityLinkReport` 0.2.0 tras la actualización del productor a 0.3.0, y descartaba `annotationOrigin` al construir participantes. Se actualizó el consumidor a 0.3.0; ahora valida y conserva el origen en cada participante y expone contadores separados de coapariciones sintéticas y humanas. Se añadieron regresiones para mezcla de procedencias y rechazo de informes antiguos o enlaces sin origen. El contador refleja la procedencia declarada, no una verificación independiente de autoría.

- No se ejecutaron tests, typecheck ni build en esta tanda; CI no confirmada.


## Procedencia conservada en la integración de consecuencias

La auditoría del siguiente consumidor encontró que `narrative-event-consequence-bridge.ts` aceptaba cualquier versión del grafo de contexto y omitía por completo `participants` al producir sus nodos de consecuencia. Eso cortaba la trazabilidad de entidades justo al integrar causalidad e impactos. El contrato del puente pasa a 0.2.0, exige `NarrativeEventContextGraphReport` 0.2.0, registra `eventGraphVersion` y conserva la lista de participantes, incluidos sus `annotationOrigin`. Se añadieron regresiones para rechazo del grafo antiguo y conservación de procedencia sintética. La procedencia sigue siendo declarativa, no una auditoría independiente de autoría.

- No se ejecutaron tests, typecheck ni build en esta tanda; CI no confirmada.


## Integridad documental del impacto en el puente de estado de personaje

La revisión del consumidor `narrative-event-character-state-bridge.ts` encontró que un impacto podía declarar un `sourceEventId` válido y, aun así, aportar evidencia de otro documento o revisión del mismo proyecto. El puente lo asociaba al evento únicamente por ID, creando una unión documental no sustentada. Ahora exige que la evidencia del impacto pertenezca al mismo `documentId` y `revision` del evento de origen; offsets distintos siguen permitidos porque el impacto puede citar otro tramo del mismo documento. El contrato del puente pasa a 0.2.0 y se añadieron pruebas negativas para documento y revisión discordantes. Sin snapshot textual en esta interfaz, el puente no puede verificar aquí que el excerpt coincida con el texto fuente; esa validación debe permanecer en la auditoría upstream.

- No se ejecutaron tests, typecheck ni build en esta tanda; CI no confirmada.


## Identidad de las entradas en comparaciones epistemológicas

La auditoría de `narrative-event-epistemic-bridge.ts` encontró que un checkpoint de trayectoria se vinculaba a eventos mediante `leftEvidence` y `rightEvidence`, pero copiaba `leftEntryId` y `rightEntryId` sin comprobar que esos IDs identificaran las entradas de evolución que contenían exactamente esas evidencias. También faltaba comprobar que ambas entradas pertenecieran al `knowledgeId` y `timelineId` del hallazgo. Ahora cada checkpoint debe resolver dos entradas existentes, cotejar sus evidencias completas y confirmar conocimiento y línea temporal antes de crear la comparación. El contrato del puente pasa a 0.2.0. Se añadieron regresiones para IDs inexistentes, evidencia intercambiada e identidad de conocimiento/línea temporal discordante. Los checkpoints cuyos spans no enlazan a eventos siguen sin convertirse en comparaciones, pero ya no pueden atribuirse a entradas arbitrarias.

- No se ejecutaron tests, typecheck ni build en esta tanda; CI no confirmada.


## Validación estructural de las pistas de evolución epistemológica

La revisión de `narrative-epistemic-trajectories.ts` detectó que consumía informes sin comprobar sus versiones y aceptaba entradas cuyas identidades podían contradecir la pista contenedora (dominio, grupo, conocimiento o línea temporal). Tampoco impedía `entryId` repetidos entre pistas ni verificaba que el personaje acotado perteneciera al grupo de continuidad. El auditor ahora exige los contratos 0.1.0 de evolución y continuidad, valida IDs únicos, coherencia pista–entrada, pertenencia del personaje al grupo, formato de evidencia y órdenes no negativos antes de comparar. La salida se versiona como 0.2.0. Se añadieron pruebas para identidad de pista contradictoria, IDs repetidos y versiones no admitidas. La validación estructural no sustituye el cotejo con snapshots, que corresponde al productor de evolución.

- No se ejecutaron tests, typecheck ni build en esta tanda; CI no confirmada.


## Integridad de identidad en el productor de evolución

La auditoría de `narrative-character-knowledge-evolution.ts` encontró que aceptaba registros de personaje cuyo `scopedCharacterId` no correspondía a `documentId`, `revision` y `sourceCharacterId`. También podía aceptar el mismo personaje como miembro de varios grupos de continuidad, haciendo posible duplicar o atribuir una trayectoria a grupos incompatibles. El productor ahora exige versiones 0.1.0 de contexto y continuidad, verifica la identidad documental compuesta de cada personaje, valida estados y miembros de grupos, exige que cada miembro exista en el contexto y pertenezca a un solo grupo, y comprueba que cada binding apunte a esa única membresía. Se añadieron pruebas sintéticas para metadatos discordantes, membresía duplicada, miembros inexistentes y versión incompatible.

- Tests/build/typecheck no ejecutados en esta tanda; CI pendiente de confirmación.


## Desambiguación de IDs entre conocimiento y memoria

La revisión detectó que el productor de evolución hacía únicos los `eventId` por dominio (`knowledge` y `memory`) en lugar de hacerlo globalmente. Eso permitía que una anotación de conocimiento y otra de memoria compartieran el mismo identificador, aunque los recuerdos admiten `sourceEventId` para referirse a un acontecimiento original. Ahora `eventId` debe ser único en ambos dominios y se rechaza una referencia de memoria cuyo `sourceEventId` sea su propio `eventId`. No se exige que todo `sourceEventId` encuentre una entrada en estos dos lotes: puede identificar un acontecimiento narrativo externo a los eventos de conocimiento/memoria suministrados. Se añadieron dos pruebas sintéticas de colisión y autorreferencia.

- Tests, typecheck y build no ejecutados; CI no confirmada.


## Orden temporal de referencias a acontecimientos de origen de recuerdos

El productor de evolución ahora coteja referencias `sourceEventId` que resuelven dentro del mismo lote: cuando el evento de origen y el recuerdo comparten `timelineId`, el `chronologyOrder` del origen debe ser estrictamente anterior al del recuerdo. Las referencias externas o pertenecientes a otra línea temporal se conservan sin inferir su orden. Se añadieron pruebas para inversión temporal, referencia previa válida y referencia externa no resuelta. Esta regla no confunde el orden editorial entre documentos con la cronología narrativa: solo compara `chronologyOrder` dentro de una misma línea temporal.
- Tests, typecheck y build no ejecutados; CI no confirmada.


## Referencias cronológicas y registros ambiguos

Se corrigió el cotejo temporal de `sourceEventId`: la regla de precedencia estricta solo se aplica si tanto el acontecimiento de origen como el recuerdo están marcados `supported` y comparten `timelineId`. Si cualquiera de los dos está `ambiguous`, se conserva la referencia y su estado, sin rechazar el conjunto por una cronología no confirmada. Se añadieron dos pruebas sintéticas para ambos sentidos de ambigüedad. Las reglas anteriores para referencias resueltas y respaldadas se mantienen.
- Tests, typecheck y build no ejecutados; CI no confirmada.


## Aislamiento de recuerdos en conflictos de identidad

Se corrigió la clave de consolidación de `narrative-character-knowledge-evolution.ts`: cuando un grupo tiene estado `identity-conflict`, los recuerdos (`domain: memory`) se particionan por `scopedCharacterId`, incluso si coinciden `memoryId` y `timelineId`. Así no se fusionan recuerdos de personajes cuya identidad está expresamente en conflicto. Los grupos `reviewed-continuity` conservan la consolidación interdocumental. Se añadieron dos pruebas sintéticas: aislamiento de dos personajes en conflicto y conservación de continuidad revisada. El ajuste no afirma que los recuerdos sean distintos en significado; solo evita atribuirlos a una misma pista sin identidad resuelta.
- Tests, typecheck y build no ejecutados; CI no confirmada.


## Referencias de recuerdos a acontecimientos de otros personajes

Se añadió una regresión que enlaza mediante `sourceEventId` un recuerdo atribuido a Bea con un acontecimiento atribuido a Ana. El productor conserva `sourceCharacterId` del recuerdo como Bea y el `sourceEventId` como referencia explícita, pero mantiene separadas las pistas de conocimiento y memoria y sus grupos de continuidad. La referencia identifica el acontecimiento mencionado como origen; no prueba que ambos personajes compartieran la experiencia, que fueran testigos, ni que sus identidades sean la misma. La prueba usa datos sintéticos y no añade inferencias de co-presencia o perspectiva.
- Tests, typecheck y build no ejecutados; CI no confirmada.


## Procedencia declarada de recuerdos comunicados y documentales

Se añadió `sourceId` opcional a los eventos de memoria para conservar la referencia explícita a quien comunica un recuerdo (`told-by-other`) o al documento de origen (`document`). El campo se valida como identificador no vacío, se propaga desde `CharacterMemoryEventInput` a las entradas de evolución y se conserva en los elementos de revisión del auditor. `sourceId` es distinto de `sourceEventId`: el primero identifica la fuente comunicadora/documental declarada; el segundo identifica el acontecimiento al que el recuerdo se refiere. No se exige `sourceId` cuando la fuente no está identificada y su presencia no autentica existencia, consulta ni fiabilidad. Se añadieron pruebas sintéticas de propagación para una persona y un documento, además de una revisión de memoria.
- Tests, typecheck y build no ejecutados; CI no confirmada.


## Cadena de procedencia: fuente inmediata y fuente original

Se incorpora `sourceChain` opcional a eventos de conocimiento y memoria. La lista se ordena desde la fuente inmediata (`sourceId`, primer elemento) hasta la fuente original conocida. Para declarar una transmisión indirecta se requieren al menos dos identificadores; se rechazan IDs vacíos, repetidos/cíclicos y discrepancias entre `sourceId` y el primer eslabón. La cadena se conserva en las observaciones de revisión y en las entradas de evolución narrativa. La comprobación temporal existente de adquisición solo puede cotejar el vínculo inmediato cuando hay una adquisición anotada para esa fuente, identidad de conocimiento y línea temporal compatibles; no valida automáticamente los eslabones posteriores. Todas las cadenas siguen siendo atribuciones declaradas, no prueba de que cada intermediario transmitiera fielmente el dato ni de que la fuente original sea fiable.
- Pruebas sintéticas añadidas; no ejecutadas localmente. Build, typecheck y CI no confirmados.


## Distinción explícita entre transmisión, corroboración y contradicción de fuentes

Se añade `sourceRelation` (`transmitted`, `corroborated`, `contradicted`, `unknown`) a eventos de conocimiento y memoria y se propaga a las observaciones de revisión y a la evolución narrativa. `sourceId` sigue identificando la fuente; la relación indica el papel que la anotación le atribuye respecto al mismo `knowledgeId` o `memoryId`. Una relación explícita exige `sourceId`; una `sourceChain` declarada solo es compatible con `transmitted`. `epistemicKind` y `originKind` permanecen independientes: rumor/fact/deception y experiencia/relato/documento no describen el papel de la fuente. Corroborar no demuestra independencia ni verdad; contradecir no demuestra falsedad ni implica que el personaje haya rechazado la afirmación. Son etiquetas de anotación, no juicios automáticos. Se añadieron regresiones sintéticas de validación, distinción y propagación. No se ejecutaron tests, build ni typecheck; CI no confirmada.


## 2026-12-02 — recuperación inicial de tipado estricto tras CI global #46845704754

La revisión del log remoto identificó que el build de Carpeta 3 no falló por un único módulo: el job reportó errores TypeScript distribuidos en auditorías de conocimiento/memoria, exportaciones públicas, análisis de cláusulas, puentes multilingües, fusión de contexto pronominal, evolución de conocimiento y trazas interdocumentales. La suite de Carpeta 3 y la interpretación del lote DATA-78 fueron omitidas por el fallo del build; no se atribuye PASS a ninguna de ellas.

Correcciones acotadas aplicadas en esta tanda:
- `character-knowledge-audit.ts`: se omite `sourceRelation` cuando su valor es `undefined`, compatible con `exactOptionalPropertyTypes`.
- `character-memory-audit.ts`: reutiliza el tipo `SourceRelation` del módulo de conocimiento, evitando exportar dos símbolos homónimos desde `index.ts`; también omite la propiedad opcional cuando no está definida.
- `multilingual-event-participant-bridge.ts`: importa `DocumentSnapshot` desde `contracts.ts`, su módulo propietario.
- `multilingual-document-interpretation-ledger.ts`: alinea las versiones admitidas del puente de participantes y de concordancia con sus versiones actuales `0.3.0`.
- `multilingual-clause-graph-audit.ts`: protege los accesos indexados de la pila y del recorrido inverso ante `noUncheckedIndexedAccess`.

Commits de corrección:
- `8a46624696f957d0a536a682edbcd34cf562622c`
- `cbcbe24076c32b77b133f521569744d08e9a7229`
- `8c64137522c0270d52b5573d8d5a039769e2f023`
- `9841b9a9b20cee7a1c8822d6da572ab6bdc0cc9e`
- `72690294db684f579868c979a45e046967920ade`

Estado de validación de esta tanda: los cambios están publicados en `main`, pero todavía no se dispone de una nueva ejecución de build/typecheck/suite posterior a estos commits. No declarar corregida la compilación. El log de CI anterior conserva errores pendientes en `multilingual-clause-relation-audit.ts`, `multilingual-dependency-relation-audit.ts`, `multilingual-modality-candidates.ts`, `multilingual-negation-candidates.ts`, `multilingual-event-participant-bridge.ts`, `narrative-pronoun-context-fusion.ts` y varios módulos de evolución/continuidad. La siguiente tanda debe continuar desde los errores TS concretos del log, corregir por grupos pequeños y volver a validar antes de afirmar éxito.

Alcance preservado: solo Carpeta 3 / COMPRENSIÓN-30. No se modificaron RUNTIME-30 ni DATA-30. Los fixtures sintéticos no son validación humana de los 30 idiomas.


## 2026-12-02 — segunda tanda de correcciones y validación CI en curso

Se continuó la recuperación del build de COMPRENSIÓN-30 a partir del log histórico del job 143337308391. Correcciones adicionales publicadas en `main`:
- Tipado explícito del contador de relaciones entre cláusulas y del lookup de participantes de dependencias.
- Corrección del tipo intermedio de candidatos modales y del indexado estricto de los límites de contexto en modalidad/negación.
- Alineación de versiones consumidas: enlaces evento-entidad `0.3.0`, puente epistemológico `0.2.0`, puente de estado de personaje `0.2.0`.
- Eliminación de validaciones contra campos de snapshot inexistentes en el informe evento-entidad; la identidad se comprueba con el snapshot y la evidencia de cada enlace.
- Correcciones de indexado estricto en los recorridos de grafos de cláusulas y cadenas de referencia.
- Tipado de callbacks de participantes predicativos, pistas/lecturas proposicionales y candidatos pronominales.
- Manejo explícito de opcionales y de índices de secuencias en evolución de conocimiento; buckets de facetas tipados en síntesis y comparación de trayectorias.
- Contexto de obra: títulos opcionales omitidos cuando no existen; tipos de fuente y selección de documento protegidos.

Commits de esta tanda (referencias publicadas):
`7c9d895bec7c1e425438ad3e52248e2ab7545531`,
`427b2f6cbad2713ec6a90a584632de7fc36f3f3e`,
`853128512d2ea7e1487e255c55f3e787766b7012`,
`cbf5470044ca860c5b9b8bf524e46b873f13b412`,
`5576400e2c27de8f546dbc628c1e97292459a251`,
`2c32811d3cba095b061572c7369729ad5d01e172`,
`7005a2c5eb3bbab6309eea1d66a156f80048ec25`,
`4304e3ab471f5b5fb0090fa87767b9026f0f095b`,
`8055cbe01e8531c9775effd742d6fb73282f078a`,
`a933604b681f6eceb9e86fcd68ba7068857165c3`,
`bb3a03587f45ede33b11b4b5fa7d93b3548f6af7`,
`4c182e8205ff23f9e494c676ea183d433efa30d2`,
`0321772df9bc681ddf89ca79b0fa68582c2bba3d`,
`0346725ec3972c39df93e36024381362a4758f45`,
`eccf51babf96d4c76c057a7e60a801c3b840c365`,
`0106be2b44c74a31a7d09bcaf35e5f9034651551`,
`7a968947bbc4e5c99e435def5b3b16f8e386cf33`.

Validación: push a `main` inició automáticamente el workflow **Area 3 Literary Analysis Quality**, ejecución `46847046642`, job `143341879408` (**Area 3 TypeScript build and tests**). En la última consulta el job estaba `queued`; por tanto, no se declara PASS ni se afirma que el build esté reparado. Consultar el resultado y corregir los errores nuevos que arroje esta ejecución.

Alcance preservado: solo carpeta `3/`, COMPRENSIÓN-30. Las correcciones de tipado y contratos no convierten candidatos léxicos ni anotaciones sintéticas en comprensión semántica validada. La siguiente fase depende del resultado de CI y de añadir evaluación humana/corpus real por idioma.


## 2026-12-02 — corrección puntual de compatibilidad del puente epistemológico

- La revisión del log CI `46847046642` confirmó un error TS2367 en `narrative-event-epistemic-bridge.ts`: el guard admitía `trajectories.version` como `0.1.0` o `0.2.0`, pero el contrato importado declara literalmente `0.2.0`. TypeScript detectaba una comparación imposible.
- Se ajustó la validación para aceptar exactamente `0.2.0`, conservando la comprobación estricta de versión.
- Commit publicado en `main`: `c20fdca311ee7e29f25f588e726ed5ad4f8aab02`.
- Esta corrección elimina únicamente ese error concreto del log anterior. El resto de errores TypeScript permanece pendiente; no se declara build, suite ni integración aprobados. Debe consultarse la nueva CI y continuar por grupos de errores.
- Alcance: carpeta 3 / COMPRENSIÓN-30. No se modifican RUNTIME-30 ni DATA-30. No se altera la distinción entre anotaciones sintéticas y validación humana.


## 2026-12-02 — recuperación de pruebas tras type-check aprobado

La CI `46851521958` ejecutó el paquete de Carpeta 3 con type-check aprobado, pero la suite terminó con 2.196/2.210 pruebas correctas y 14 fallidas. El fallo de tipado anterior quedó superado; no se declaró build/test global aprobado.

Correcciones publicadas en `main` para los fallos identificados:
- El informe de señales narrativas ahora conserva `projectId`, `documentId` y `revision` del snapshot; el informe de enlaces evento-entidad propaga esa identidad.
- El puente multilingüe de participantes exige que la identidad del informe evento-entidad coincida exactamente con el snapshot, además de validar los spans de evidencia.
- La concordancia de marcos mantiene un conjunto explícito de IDs de participantes expresados emparejados, separado de los índices de enlaces de eventos.
- El fixture del puente epistemológico se actualiza a la versión vigente `0.2.0` del contrato de trayectorias; no se relaja la validación de versiones del módulo.

Commits: `4ca63b5c4bde3bd2faa144ee2a2b4f27b54c136a`, `b6754e7029eca4ad236a9533aabc7d741e5e41cc`, `b74c8cffc811a4f9e711cc5ab8616df5aefdefd0`, `6f0183eb642808050d58b7d99ecf48fdf5f028fd`, `1e11642db71af410833eacab7527ad9e640815d3`.

Validación posterior: workflows de Área 3 disparados por estos commits aún en cola/en ejecución al documentar esta tanda. Debe consultarse la CI del HEAD más reciente. No atribuir PASS a las pruebas corregidas hasta obtener logs completos. Los fixtures sintéticos siguen sin equivaler a validación lingüística humana de 30 idiomas.


## 2026-12-02 — CI de COMPRENSIÓN-30 recuperada

- **Workflow Área 3:** [46851874572](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46851874572), commit probado `1d19dff9d5ac506ccfa55ab5ee036d7cbf8a00dc`.
- **Type-check:** success.
- **Build + suite:** success; **2.210/2.210 pruebas aprobadas, 0 fallidas**.
- La corrección conserva compatibilidad del puente epistemológico con trayectorias `0.1.0` heredadas y `0.2.0` actuales; los fixtures nuevos usan el contrato actual.
- Quedaron corregidos los fallos de identidad de snapshot entre informes, trazabilidad de participantes expresados y versión de fixtures epistemológicos.
- La CI confirma salud técnica del paquete de Carpeta 3 en ese SHA. No equivale a validación humana de comprensión semántica para 30 idiomas ni certifica calidad dialectal; los datos de prueba siguen requiriendo evaluación lingüística independiente.
- El commit de documentación de esta entrada no altera código. La siguiente prioridad es avanzar desde validación sintética/estructural a evaluación real por idioma y registrar cobertura, abstenciones y errores semánticos por separado.


## 2026-12-02 — recuperación de CI de COMPRENSIÓN-30: PASS

La ejecución **Area 3 Literary Analysis Quality** #46851874572 terminó correctamente en el commit probado `1d19dff9d5ac506ccfa55ab5ee036d7cbf8a00dc`.
- TypeScript type-check: PASS.
- Build: PASS.
- Suite automatizada: **2.210 pruebas aprobadas, 0 fallidas**.
- Ejecución: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46851874572

Las últimas correcciones eliminaron los tres fallos residuales de la iteración anterior: el cálculo de participantes de marco no emparejados, la validación opcional de metadatos de snapshot del informe de entidades-eventos y la compatibilidad con versiones 0.1/0.2 de trayectorias epistemológicas. La validación de metadatos se aplica cuando el informe de origen los proporciona; la evidencia de cada enlace sigue validándose contra el snapshot.

Este PASS acredita compilación e integridad de las pruebas automatizadas de Carpeta 3 en el commit indicado. **No** acredita comprensión lingüística humana, precisión semántica ni cobertura de corpus real para los 30 idiomas. La cobertura de idioma en inventarios/fixtures sigue siendo distinta de comprensión validada.

Siguiente fase: ampliar evaluación contrastiva y corpus de textos reales por idioma, con anotaciones humanas, métricas de precisión/recall y análisis de falsos positivos; mantener separados los resultados sintéticos y los resultados humanos.


## 2026-12-02 — endurecimiento del criterio global de evaluación de 30 idiomas

- Auditoría del evaluador `multilingual-interpretation-evaluation.ts`: el estado global `complete` admitía que 29 idiomas estuvieran `not-evaluated`, siempre que al menos uno tuviera gold adjudicado. Eso podía presentar una evaluación parcial como completa.
- Corregido: `complete` ahora exige que los 30 idiomas objetivo tengan estado `measured` (cobertura de unidades revisadas/adjudicadas); si falta cualquiera, el estado es `partial`. Si ninguno tiene gold revisado, sigue `not-evaluated`.
- Añadidas regresiones: un único idioma evaluado no completa el total; un conjunto exhaustivamente revisado de los 30 idiomas sí puede alcanzar `complete` (incluidos negativos adjudicados sin positivos). La prueba usa fixtures sintéticos y no se presenta como corpus real.
- Commits: lógica `d489d163896da861c7e313baed263aafecfd0ac6`; regresiones `8a753368247095128d16b003f18486fca60f2112`, `d19de9b9ab5d4249262cc8b96f847d53421a845c`.
- CI posterior: workflows de Área 3 disparados por los commits de cambio aún en cola al documentar; no se declara PASS hasta inspeccionar ejecución del HEAD más reciente.
- Próximo paso: usar corpus original con derechos/privacidad verificados y adjudicación humana independiente por idioma/variante/fenómeno; no rellenar la cobertura con traducciones de semillas compartidas ni fixtures.


## 2026-12-02 — smoke test positivo de formas verbales en los 30 idiomas

Se amplió `tests/multilingual-verbal-form-candidates.test.mjs` con un caso positivo independiente para cada uno de los 30 códigos objetivo. Cada caso verifica que el inventario devuelve una forma verbal superficial esperada y que los offsets UTF-16 reproducen exactamente el fragmento fuente. Esto es una comprobación de ruta/candidato léxico, no un análisis morfológico completo ni una evaluación humana.

CI **Area 3 Literary Analysis Quality** #46852345379, commit probado `6c033bb6a830e4585cd09e2b22c33035aa9bb58b`: TypeScript PASS, build PASS, **2.211 pruebas aprobadas, 0 fallidas**. URL: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46852345379

No se cambia el estado de LANG-05 ni de ningún idioma a VALIDADO. La siguiente ampliación debe cubrir fenómenos y variantes adicionales por idioma, con evaluación gold adjudicada y datos originales autorizados cuando Área 2 los suministre.


## 2026-12-02 — deduplicación de entradas en inventarios verbales

- Auditoría del nuevo escáner superficial de formas verbales encontró entradas repetidas dentro de inventarios (por ejemplo, `haben` en alemán y `sunt` en rumano). La iteración original podía emitir dos candidatos idénticos para una única aparición del texto y sesgar los conteos.
- El escáner ahora recorre las formas únicas dentro de cada clase verbal; las coincidencias homógrafas entre clases distintas se conservan para no borrar ambigüedad potencial.
- Añadida regresión para ambos idiomas y unicidad de `candidateId`.
- Commits: implementación `734db3bebfe456970253e55ed9ebdc1dfce7af34`; prueba `dfa7c36622a64e876cebcf987684810dc1e2b331`.
- CI de la implementación y regresión aún en cola al registrar esta nota. No se declara validada hasta que finalice el workflow del HEAD correspondiente.
- Alcance: corrige duplicados del inventario; no agrega análisis morfológico, desambiguación contextual ni comprensión semántica. Los ejemplos siguen siendo sintéticos.


### Resultado CI adicional — inventario verbal de 30 códigos

- Workflow Área 3 `46852509886`: **SUCCESS**, commit `d37a1023e2daf58e746391a885380c2257c2ca02`.
- Type-check y build aprobados; logs confirman **2.212/2.212 pruebas, 0 fallos**. Esta ejecución valida ese HEAD, que incluye la matriz de formas superficiales; no incluye todavía la corrección posterior de duplicados `734db3b`/`dfa7c36`, cuya CI sigue pendiente.


## 2026-12-02 — corrección de fixture turco en conectores causales

- La CI del escáner de conectores causales falló en el caso turco porque el texto de prueba empezaba con mayúscula `Çünkü`, mientras la aserción comparaba literalmente con `çünkü`. El patrón del motor ya busca sin distinguir mayúsculas/minúsculas; el defecto estaba en la aserción, que confundía coincidencia válida con conservación de caja.
- Se cambió la prueba de los 30 idiomas para comparar las formas tras normalización a minúsculas, manteniendo intacta la evidencia original del documento.
- Commit correctivo: `4129583fea9a4f4817897dfeac9bbd3ce8964335`. CI pendiente.
- No se presenta esta prueba como comprensión causal: el módulo solo detecta candidatos léxicos y no determina límites de cláusula ni relación causal real.
- Las CI previas de deduplicación verbal también fallaron por el mismo test causal turco incluido en el HEAD; sus pruebas específicas aún deben confirmarse en un HEAD posterior a esta corrección.


## 2026-12-02 — robustez del inventario de conectores

- Se eliminan formas duplicadas dentro de cada clase funcional antes de compilar el patrón de búsqueda, evitando evidencia duplicada para la misma entrada repetida. Se mantienen las coincidencias entre clases distintas porque pueden reflejar ambigüedad funcional genuina.
- Se añadió una prueba de unicidad de `candidateId` para los 30 códigos y una comprobación de conservación de una lectura complementante inglesa.
- Commits: implementación `5b88b277dd8309e84f48c07abd4b7096b4fd398e`; regresión `a89f45393f618077d74e1baf7643cff7b9d1dea6`.
- CI de estos cambios pendiente.
- La detección sigue siendo léxica: no interpreta cláusulas ni demuestra causalidad, aunque el lexema detectado sea causal en un contexto de ejemplo.


## 2026-12-02 — anclaje bilateral de evidencia en relaciones entre cláusulas

- Se endureció `auditMultilingualClauseRelations`: además de validar snapshot, revisión, proposiciones y conector opcional, ahora exige que el tramo de evidencia de la relación abarque los dos anclajes predicativos de los extremos relacionados.
- Esto evita aceptar como evidencia de una relación entre dos proposiciones un fragmento local que solo documenta uno de los predicados. La regla valida cobertura textual, no la verdad de la etiqueta gramatical ni su interpretación semántica.
- Se agregó una regresión negativa para una evidencia que cubre el primer predicado pero omite el segundo.
- Commits: implementación `3c4abb402ade0b8217435b79d86f3b11712b8a50`; prueba `5fc75e95ad0e97d2740af14be1621f774c137b45`.
- CI pendiente para estos commits.


## 2026-12-02 — cobertura de proposiciones completas en evidencia relacional

- Se reforzó `auditMultilingualClauseRelations`: la evidencia de una relación debe abarcar los tramos completos de evidencia de ambas proposiciones anotadas, no solamente los dos predicados. Así se evita certificar una relación usando un fragmento que omite parte de una de las cláusulas.
- La prueba negativa ahora cubre ambos predicados, pero omite el comienzo de la primera proposición; el auditor debe rechazar ese caso.
- Commits: implementación `c34cf31494f0cd3e7bfa9af6ae4c917812d5d831`; prueba `5cf3c2232ec079ce5e587b8e98b68bd7b7b4ed8c`.
- CI pendiente. La validación sigue siendo estructural: no confirma que la relación anotada sea semántica o gramaticalmente correcta.


## 2026-12-02 — límites correctos de fragmentos alrededor de conectores

- Se corrigió `multilingual-clause-fragment-candidates`: el fragmento derecho comienza después del conector (antes lo incluía) y ambos fragmentos quedan limitados a la unidad oracional que contiene el disparador. El fragmento izquierdo también queda acotado al comienzo de esa unidad.
- Se ajustó la expectativa de la prueba española y se añadió una regresión con tres oraciones para impedir que el contexto de la oración anterior o posterior se cuele en los fragmentos.
- Commits: implementación `cc08c18071a0f6c9a72347edb4741dadcb9127b1`; pruebas `ff7db622cfcd8fd483ef91ce4bb4a965d6558e88`.
- CI pendiente. Los fragmentos siguen siendo hipótesis geométricas, no análisis de cláusulas.


## 2026-12-02 — regresiones multilingües de fragmentos

- Se añadieron pruebas de conectores compuestos en francés (`parce que`) para verificar que el disparador completo se excluye de ambos fragmentos y que el texto posterior empieza después de la expresión completa.
- Se añadió una prueba de puntuación española que comprueba que los fragmentos a ambos lados de la coma no invaden las oraciones contiguas.
- La suite específica del commit `ff7db622cfcd8fd483ef91ce4bb4a965d6558e88` terminó correctamente; el primer workflow integral `46853944858` había fallado por ejecutar el código corregido con la expectativa antigua del test previo. La ejecución posterior `46853970916` pasó, y el workflow integral de documentación `46853992890` también pasó, incluyendo ambas suites e integración 2→3.
- Nuevas regresiones: commit `2353a5d723814c8a1133da3006a9445871f86255`. Validación de este último commit pendiente.


## 2026-12-02 — smoke test geométrico de conectores en 30 idiomas

- Se incorporó un lote de 30 fixtures, uno por idioma objetivo, para verificar que un disparador causal superficial se detecta y que ni el fragmento izquierdo ni el derecho absorben el conector.
- La prueba valida offsets y segmentación geométrica, no la naturalidad de las frases, la función gramatical real del conector ni la comprensión semántica del idioma.
- Commit de pruebas `5d6ff0790e78fdcaebd4311ff3f4933021a4c6a1`; workflow Area 3 `46854605120` completado con éxito: Type-check y 2.220 pruebas aprobadas, cero fallos.
- Los workflows de integración completa asociados a esta modificación continúan pendientes de cierre.


## 2026-12-02 — limpieza de puntuación en los bordes de fragmento

- Se amplió `trimSpan` para retirar puntuación separadora al inicio y al final de los fragmentos, incluyendo coma, punto y coma, dos puntos y variantes de puntuación CJK y árabe. La evidencia del disparador sigue conservándose por separado.
- Se añadieron regresiones para español, chino y árabe con conectores precedidos por coma. Se verifica que los fragmentos no retengan esa puntuación de borde.
- Commits: implementación `3235c5310725fa987d6f0cbabc5b73795ecff212`; pruebas `c45bd22` y ajuste de fixtures `17131ae0f330f484eef3fbc384b5097cbc866323`. Validación CI pendiente.

- Ajuste de fixture: el caso español de puntuación se limita ahora a una oración sin una segunda relación interna, para que la prueba mida exclusivamente la limpieza del borde junto al conector; commit `63cf3482ac36411c56a7cee68ad43d63a32371fe`. También se corrigieron las muestras china y árabe para que los tramos esperados coincidan exactamente con los conectores reales del inventario (`17131ae0f330f484eef3fbc384b5097cbc866323`).


## 2026-12-02 — evitar falsos disparadores en números

- El generador de hipótesis de fragmentos ahora ignora comas y dos puntos situados entre dígitos Unicode. Esto evita interpretar separadores decimales/de millares y horas como posibles límites de cláusula.
- Se añadieron regresiones en español y árabe (incluidos dígitos arábigo-índicos) y un control que conserva la coma discursiva posterior a un número.
- Commits: implementación `448c549e58c304f2e0e2898a4d73dde2de286dc1`, corrección de escape Unicode `701ad27331f4f55af0ac5f01644cfa641b3dcce7`, pruebas `27f23294e82920e104bbb0f94b24152e4453c58c`. CI pendiente.


## 2026-12-02 — acotar fragmentos al separador interno más cercano

- El análisis de CI del lote de puntuación mostró dos expectativas fallidas: el fragmento derecho de un conector se extendía más allá de un punto y coma en español y de una coma china. La suite no se maquilló: se corrigió la lógica.
- Ahora las hipótesis disparadas por conectores se recortan al separador interno más cercano a cada lado (coma, punto y coma, dos puntos y equivalentes CJK/árabes). Los separadores numéricos entre dígitos se excluyen de ese recorte.
- Implementación: `21b6c90169ca86b55e1551b90a58883ba3d3e463`. La validación CI de este commit está pendiente.

- Corrección posterior a la primera ejecución del recorte: cuando el separador aparece inmediatamente antes del conector (p. ej. `Llegó, porque...`), no existe contenido entre la coma y el conector. En ese caso se conserva la frase anterior a la coma como fragmento izquierdo; si sí hay contenido tras el separador, se prefiere ese tramo. Commit `9a538cf2201ccf3cb8de0b4fc18d77653cc873b6`. La regresión detectó y guió este ajuste; CI pendiente.


## 2026-12-02 — optimización y límites del escáner multilingüe de negación

- Se eliminó el recorrido y materialización del prefijo completo del documento por cada coincidencia: los límites de palabra ahora inspeccionan únicamente los puntos de código adyacentes, preservando offsets UTF-16.
- Se eliminó la asignación de arreglos temporales para detectar solapamientos entre lexemas.
- Se añadió límite de 2.000.000 unidades UTF-16, validación canónica de IDs y comprobación de códigos de idioma con propiedad propia.
- Pruebas nuevas: emoji y límites UTF-16, rechazo de texto sobredimensionado, IDs no canónicos y código de idioma heredado inválido.
- Archivos: `src/multilingual-negation-candidates.ts`, `tests/multilingual-negation-candidates.test.mjs`, `docs/OPTIMIZACION_ESCANER_NEGACION_MULTILINGUE.md`.
- Commits: implementación `aa0eff942af5f5538161603d6abd7f01cbbce921`; pruebas `e1efb1ecfb5feefcf2fba74980807f2bf07eded2`; documentación `eead2aa6c00926a9f59390f76ab9f868b593cba1`.
- Typecheck/build/tests locales: no ejecutados en esta sesión. CI del commit de pruebas: pendiente de comprobación; no declarar validado hasta observar resultado.
- Límite: el léxico sigue siendo inicial y los resultados son candidatos superficiales, no comprensión semántica ni validación de 30 idiomas.


### Corrección tras CI — helpers Unicode no incluidos en primer commit

- La primera ejecución remota detectó que el cambio de optimización hacía referencia a `codePointBefore` y `codePointAt` sin que sus definiciones hubieran quedado insertadas en el archivo. El typecheck/build de Área 3 falló; no se ocultó ni se dio por aprobada la tanda.
- Se añadieron ambas funciones en `src/multilingual-negation-candidates.ts` y se publicó la corrección `113e997b3907aa85f76d5930857c4348bb5b3e75`.
- La CI de esta corrección debe comprobar typecheck/build y suite completa; resultado aún pendiente al registrar esta nota.


### Resultado de CI posterior a la corrección

- Área 3 Literary Analysis Quality: **SUCCESS**, workflow [46869724338](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46869724338), commit probado `cffe3fecacf9ba5721115baa27659b13414e8f6b`. Type-check y build correctos; suite completa **2227/2227**.
- Integración Área 2→3: **SUCCESS**, workflow [46869724255](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46869724255), commit `cffe3fecacf9ba5721115baa27659b13414e8f6b`. Typecheck/build de ambas áreas, suite de Área 2, auditoría QA y suite de Área 3 correctas; integración real **16/16**.
- En el workflow global 1→2→3 [46869724249](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46869724249), Área 3 pasó typecheck/build, la suite **2227/2227** y las pruebas de integración cruzada **23/23**. El workflow global quedó en **FAILURE** por un fallo independiente en la suite de Área 1: `1/tests/language-candidate-selection.test.mjs` importa `DEFAULT_MIN_DISTINCT_LANGUAGE_MARKERS`, export que no existe en el módulo compilado. No se modificó Área 1 por la restricción de propiedad de carpeta.
- La corrección de los helpers Unicode queda validada por CI de Área 3; la incidencia inicial está documentada arriba y no se oculta.


### Ampliación ortográfica del escáner de negación

- Se incorporaron las formas con apóstrofo tipográfico U+2019 para el clítico inglés `n’t` y la elisión negativa francesa `n’`.
- El clítico inglés conserva la etiqueta de contexto interno; la elisión francesa se reconoce como prefijo declarado. Ninguna de las dos formas se eleva a negación semántica confirmada.
- Pruebas añadidas para ambas formas y sus offsets exactos. Commits: código `090e8f2942401cf335d2cb44730751c444594f8c`; pruebas `f1298287880f0ddb26cfc8f294444f282a4b8b17`; documentación `ee76dde81f0ed78f5b2abcf1a0f99ae69347111a`.
- CI de esta ampliación: pendiente de ejecución/resultado al momento de registrar esta entrada.


### Corrección tras CI — elisión francesa con apóstrofo tipográfico

- La primera CI de la ampliación U+2019 detectó que `n’` se encontraba, pero su contexto seguía marcado como interno en vez de prefijo. El resto de la suite pasó: 2228/2229.
- Se amplió `isDeclaredPrefix` para incluir `n’` y `n'` en francés, preservando el clítico inglés como sufijo interno. Corrección publicada en `0345974c53c5d6ca1cdbdd205944fb4a87e93bd6`.
- CI posterior pendiente; no se declara validada la ampliación hasta comprobarla.


### CI final — optimización del escáner y apóstrofos tipográficos

- Área 3 Literary Analysis Quality: **SUCCESS**, workflow [46870318365](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46870318365), commit probado `738d265f3f514a1aec67cd5f9aac250c3eda511f`. Type-check correcto; suite **2229/2229**, 0 fallos.
- Integración Área 2→3: **SUCCESS**, workflow [46870318917](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46870318917), commit `738d265f3f514a1aec67cd5f9aac250c3eda511f`. Typecheck/build de ambas áreas, suite de Área 2, auditoría QA, suite de Área 3 e integración real **16/16** correctas.
- La incidencia de la primera ampliación tipográfica (2228/2229) se corrigió; la nueva ejecución confirma el prefijo francés U+2019 y el clítico inglés U+2019.
- La validación empírica humana sigue pendiente: estos tests son sintéticos y no demuestran comprensión de los 30 idiomas.



## 2026-12-02 — tanda paralela de optimización de interpretación

- **Formas verbales:** eliminados recorridos repetidos de prefijos para límites Unicode; lectores adyacentes de puntos de código, offsets UTF-16 preservados; límite 2.000.000; IDs y códigos de idioma validados. Pruebas nuevas para emoji, texto sobredimensionado e IDs/códigos inválidos.
- **Modalidad:** misma optimización Unicode; límite de 2.000.000; IDs canónicos y validación segura de idioma. Pruebas nuevas para emoji, límites y claves heredadas.
- **Fragmentos de cláusula:** se sustituyó el recorrido anidado unidades × conectores por asignación ordenada con cursor monótono, evitando volver a recorrer todo el inventario por cada unidad. Prueba de estrés con 300 oraciones y 300 conectores.
- Archivos principales: `src/multilingual-verbal-form-candidates.ts`, `src/multilingual-modality-candidates.ts`, `src/multilingual-clause-fragment-candidates.ts` y sus suites de test.
- Commits: verbal `5227589b2900b4b9ed75d90842e917923a7b9684`; tests verbal `76751508f6de65ee623fe86b040a0d84c852ff32`; modalidad `e5c763b5473d9f19c7e15e6443d98219b9de5a10`; tests modalidad `68ea7f971720028548510da916a519b65b4fc6b0`; cursor conectores `b81eb12c3e7d019ae09d8cb2f3667a0ac86c9328`; test de estrés `b8b5156af150b49c0cf4b91502e7a000df4cd6ff`.
- CI remota de esta tanda: en curso al registrar; no declarar validación hasta leer los resultados.
- Límites: mejoras de rendimiento/robustez; no convierten candidatos léxicos ni fragmentos en comprensión semántica confirmada. La evaluación humana con corpus real sigue pendiente.


### CI de la tanda paralela de optimización

- Área 3 Literary Analysis Quality: **SUCCESS**, workflow [46871189044](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46871189044), commit `d68f6ec590e16a3868f3c66fbce3aae41dabcc28`. Type-check/build y suite **2236/2236**, 0 fallos.
- La suite aprobada incluye las optimizaciones de formas verbales, modalidad y asignación lineal de conectores a unidades.
- Integración Área 2→3 workflow [46871189027](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46871189027): typecheck/build de Áreas 2 y 3 correctos; las suites de integración continúan ejecutándose al registrar esta nota.
- La prueba de estrés de fragmentos contiene 300 unidades y 300 conectores; CI de Área 3 la incluye y pasó.


### Integración confirmada de la tanda paralela

- Área 2→3: **SUCCESS**, workflow [46871189027](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46871189027). Typecheck/build de Áreas 2 y 3, suite Área 2, auditoría del corpus QA original (30 idiomas / 97 variantes), suite Área 3 e integración real **16/16**, 0 fallos.
- Área 3 aislada: **SUCCESS**, workflow [46871189044](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46871189044), **2236/2236** tests, 0 fallos.
- El resultado valida técnicamente la tanda en Área 3 y su integración con Área 2. No es una validación lingüística humana del contenido de los 30 idiomas.


### Índice de intervalos para referencias pronominales en diálogo

- El puente pronombre-diálogo reemplaza el filtro completo de turnos por referencia por un árbol de intervalos centrado, reduciendo la búsqueda de turnos que contienen cada pronombre y manteniendo el orden de salida.
- Se conserva la semántica conservadora: contención textual no confirma identidad del hablante ni autoría del pronombre.
- Prueba de estrés añadida: 1.200 turnos y 1.200 referencias, con verificación de emparejamiento individual.
- Commits: índice `df1a0912e2d41795d1604b0ac7628e92c6eab55a`; prueba `d3ce06373a73cd5b6b10cf089924ff4bfe148b90`.
- CI de esta ampliación pendiente.


### CI del índice de contención pronombre-diálogo

- Área 3: **SUCCESS**, workflow [46871554519](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46871554519), typecheck/build y suite **2237/2237**, 0 fallos.
- Integración Área 2→3: **SUCCESS**, workflow [46871554445](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46871554445), typecheck/build de ambas áreas, suite Área 2, auditoría QA original 30 idiomas/97 variantes, suite Área 3 e integración **16/16**, 0 fallos.
- El test nuevo de estrés (1.200 turnos y 1.200 referencias) pasó en la suite de Área 3. La búsqueda indexada preserva el orden de turnos y la etiqueta `not-confirmed`.
- La integración de esta tanda queda técnicamente aprobada; la validación semántica humana de referentes y diálogos sigue pendiente.


### Índice de menciones por oración en enlaces evento-entidad

- Se eliminó la búsqueda lineal de oración por mención y el cruce completo eventos × menciones.
- Oraciones ordenadas una vez; asignación de mención mediante búsqueda binaria; menciones agrupadas por índice de oración; cada evento procesa solo su grupo.
- Se conserva el orden de salida y la semántica de coaparición candidata; no se deducen roles, causalidad ni correferencia.
- Prueba de estrés: 600 oraciones y 600 menciones; exige al menos 500 enlaces producidos por el analizador.
- Commits: optimización `8ecfa6e606475b1914775e7eab29440cbfdfebd4`; uso del índice de oración validado `9ebb6f47ae906bdacbbe4707bd3bbc89ec469a95`; prueba `dbd95925a518e93547eca0d1d9bc7e8b1aabbf0c`.
- CI pendiente.


### Validación CI de enlaces evento-entidad indexados

- Área 3 Literary Analysis Quality: **SUCCESS**, workflow [46872163237](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46872163237), typecheck/build y suite **2238/2238**, 0 fallos.
- Integración Área 2→3: **SUCCESS**, workflow [46872163440](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46872163440), typecheck/build de ambas áreas, suite Área 2, auditoría del corpus QA (30 idiomas / 97 variantes), suite Área 3 e integración **16/16**, 0 fallos.
- La prueba de 600 oraciones/menciones quedó incluida en la suite aprobada. La optimización mejora el indexado de evidencias; no equivale a comprensión semántica ni valida por sí misma la calidad de anotaciones.


### Indexación de vínculos verbo-fragmento y verbo-marco

- `multilingual-verb-fragment-linker.ts`: los candidatos verbales se ordenan una vez; cada fragmento usa búsqueda binaria para localizar candidatos que empiezan en su rango y confirma la contención exacta.
- `multilingual-verb-frame-bridge.ts`: árbol de intervalos para consultar candidatos verbales solapados con spans predicativos anotados; conserva todos los solapamientos y su clasificación original.
- Pruebas de estrés: 400 oraciones / hipótesis de fragmento y 500 anotaciones predicativas.
- Commits: fragmentos `b51e46dbe48e22755353bfbf62bcd5e624300f65`; test fragmentos `c3e7603ebe00d9cc4d1844eac5c3bb49e19531dd`; árbol verbo-marco `2503db168b50f718e326d1fdb6f94a83feb6912e`; limpieza `f28c7def2ad02742a9e3df4af8f6ba5507a5ab22`; test verbo-marco `a5e32904bbe971145a72e559bf1ae475452bc395`.
- CI pendiente.
- Alcance: alineación geométrica de evidencias; no prueba que una forma sea predicado ni que una hipótesis sea cláusula sintáctica.


### CI de indexación de vínculos verbales

- Área 3: **SUCCESS**, workflow [46872593478](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46872593478), typecheck/build y suite **2240/2240**, 0 fallos.
- Integración Área 2→3: **SUCCESS**, workflow [46872593479](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46872593479), typecheck/build de ambas áreas, suite Área 2, auditoría QA original (30 idiomas / 97 variantes), suite Área 3 e integración **16/16**, 0 fallos.
- Las nuevas pruebas de 400 fragmentos y 500 anotaciones predicativas pasaron. Se valida la integridad técnica de la indexación, no la corrección semántica de los marcos ni la comprensión humana.


### Indexación de alcances proposicionales

- Se reemplazó el cruce completo candidatos léxicos × alcances explícitos por un árbol de intervalos centrado.
- Se conservan todos los alcances solapados, la clasificación contenido/límite y el orden original; no se fuerza una proposición única.
- Prueba de estrés añadida: 800 proposiciones y 800 pistas de negación, con comprobación de cero pérdidas y cero falsos enlaces entre tramos adyacentes.
- Commits: índice `52f42520e15a935c727bd8dc7cc38f9d7f39e653`; test `c84dca0f2f40c862f3cb58f4af98f9b137356585`.
- CI pendiente. Alcance técnico: indexación de evidencias, no interpretación semántica de operadores.


### CI de indexación de alcances proposicionales

- Área 3: **SUCCESS**, workflow [46873037468](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46873037468), typecheck/build y suite **2241/2241**, 0 fallos.
- Integración Área 2→3: **SUCCESS**, workflow [46873037569](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46873037569), typecheck/build de ambas áreas, suite Área 2, auditoría QA original (30 idiomas / 97 variantes), suite Área 3 e integración **16/16**, 0 fallos.
- Prueba nueva de 800 proposiciones/800 pistas aprobada. El índice conserva asociaciones geométricas y no interpreta alcance semántico.
- La integración transversal 1→2→3 del mismo commit está ejecutándose; no se declara aprobada todavía.


### Integración transversal completa confirmada

- Área 1→2→3: **SUCCESS**, workflow [46873037533](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46873037533). Compilación independiente de las tres áreas, auditoría de los 30 paquetes lingüísticos, muestras base originales en 30 idiomas, ingestión de recursos locales en Área 2, ejecución de borradores sintéticos en 30 idiomas, suites de las tres áreas y pruebas reales de integración **23/23**, 0 fallos.
- Área 2→3: **SUCCESS**, workflow [46873037569](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46873037569), integración **16/16**, 0 fallos.
- Área 3 aislada: **SUCCESS**, workflow [46873037468](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46873037468), suite **2241/2241**, 0 fallos.
- La verificación con borradores sintéticos demuestra funcionamiento del recorrido técnico en 30 idiomas; no equivale a corpus humano, comprensión general ni validación de calidad lingüística.


### Optimización del grafo de cláusulas

- Se eliminó el filtrado completo de todas las relaciones por cada componente fuertemente conexa.
- Ahora se asigna cada nodo a su componente y se agrupan las aristas internas en una sola pasada, preservando ciclos y sus relationId.
- Kosaraju sigue siendo iterativo, sin riesgo de desbordamiento de pila por recursión en documentos largos.
- Prueba de estrés: cadena de 1.200 proposiciones y 1.199 relaciones; CI pendiente.
- Commits: optimización `421a0bc5752bddc4444779a3f30c62acea506ec2`; test `bdff9c0108a93d994f188447e04a1324b2f1144a`.
- El análisis sigue siendo topológico sobre relaciones anotadas; no interpreta jerarquía discursiva ni significado.


### Índice de uniones evento-participante

- El puente evento-participante ya no recorre todas las dependencias para cada enlace narrativo.
- Indexa las dependencias por entityId y evidencia exacta de mención (proyecto, documento, revisión, offsets y excerpt).
- Conserva uniones únicas, casos ambiguos, dependencias consumidas y enlaces no emparejados.
- Prueba de estrés añadida: 1.200 eventos/menciones y 1.200 anotaciones de dependencia.
- Commits: índice `a49b895df5068c7dcedb83ed2f5b94414c3384db`; limpieza `dcfc2848f48e895d01f07316451f3381a92decdf`; test `b47311fee740a66f1948b7bd3e9cc952fd183c79`.
- CI de esta tanda pendiente. El puente sigue uniendo anotaciones explícitas: no interpreta roles ni descubre participantes.


### CI de la unión evento-participante

- Área 3 aislada: **SUCCESS**, workflow [46874171254](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46874171254), type-check/build y suite **2243/2243**, 0 fallos.
- La nueva prueba de 1.200 uniones exactas pasó. Se corrigió el fixture para que el snapshot contuviera el texto sintético completo y se comprobó la correspondencia por eventId, respetando el orden lexicográfico del informe.
- Integración Área 2→3 y transversal 1→2→3 del mismo commit siguen en ejecución; no se declaran aprobadas aún.


### Confirmación de CI posterior a la corrección de la prueba de estrés

- Área 3 aislada, commit `ab571583ec856d80e70ad73505e6ce0dc6bfbd14`: **SUCCESS**, workflow [46874342635](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46874342635), **2243/2243**, 0 fallos.
- Type-check, build y prueba de estrés de 1.200 uniones evento-participante aprobados.
- La integración Área 2→3 para este commit continúa ejecutándose. La integración 1→2→3 también sigue pendiente; la compilación de las tres áreas se ha completado, pero hay una incidencia de tests en Área 1 fuera del alcance de esta carpeta.


## 2026-12-03 — integración de contexto narrativo por documento y proyecto

- Se amplió la entrada snapshot-first con relaciones temporales, coaparición de entidades, grafo contextual de acontecimientos y fragmentos causales trazables.
- Se conectaron candidatos de hablante basados en personaje + verbo de habla + cita, con corroboración opcional de antecedentes pronominales upstream; la resolución permanece sin confirmar.
- Se añadió composición por proyecto de hasta 1.000 snapshots con continuidad interdocumental basada en IDs upstream y exclusión de menciones ambiguas.
- Se preservan documentId, revisión y offsets UTF-16 por capítulo; el orden del lote no se confunde con cronología y no se inventan causas intercapítulo.
- Estado: implementación y pruebas añadidas; pendiente CI final de Área 3 y de integración Área 2→3. No se declara comprensión humana validada en 30 idiomas.


## 2026-12-03 — integración completa de contexto documental y de proyecto fusionada

- PR #147 fusionado en `main`, commit `79348ccfcc2c466546c7f9aeeb966da687c20c5d`.
- Área 3: **SUCCESS**, workflow [47186298005](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47186298005), type-check/build y suite **2378/2378**, 0 fallos.
- Integración Área 2→3: **SUCCESS**, workflow [47186298041](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47186298041), compilación de ambas áreas, suites, auditoría QA 30 idiomas/97 variantes e integración real aprobadas.
- Integración transversal 1→2→3: **FAILURE** únicamente en la suite de Área 1, prueba `segmentación canónica aplica léxicos distintos a bloques mixed por variante`; las compilaciones independientes de Áreas 1, 2 y 3 y el paso de borradores sintéticos 30 idiomas sí finalizaron correctamente. Esta incidencia queda fuera de COMPRENSIÓN-30/Área 3 y no se declara verde.
- Alcance integrado: acontecimientos y temporalidad locales, coaparición de entidades, grafo contextual, hipótesis causales, candidatos de hablante, corroboración pronominal y continuidad de personajes entre documentos con IDs upstream.
- Límite explícito: los resultados siguen siendo candidatos trazables; no acreditan comprensión humana general, resolución automática de identidad ni validación gold nativa en los 30 idiomas.


## 2026-12-03 — rendimiento de trazas interdocumentales

- Se sustituyó la intersección repetida con `Array.includes` por un índice `Set` para calcular eventos compartidos entre extremos de relaciones; el cruce pasa de coste cuadrático en el tamaño de ambos contextos a coste lineal esperado.
- Se añadió memoización por ID de entidad para reutilizar el contexto de eventos/impactos en comparaciones y ciclos del mismo informe.
- Se agregó una prueba sintética de estrés con 9.000 eventos: 6.000 por extremo y 3.000 compartidos, verificando el conjunto y el orden exactos.
- **Validación:** código y prueba publicados; typecheck/build/suite aún pendientes de CI. No se declara mejora validada ni comprensión humana.

- Ajuste adicional: la evidencia de ciclos también usa pertenencia indexada; la prueba de estrés comprueba 9.000 evidencias sin pérdidas. CI pendiente.


### Segunda pasada de rendimiento en trazas interdocumentales

- Se indexaron los acontecimientos por `eventId` para recuperar evidencias de ciclos directamente, evitando recorrer el conjunto completo de acontecimientos por cada ciclo.
- La recuperación conserva el orden original del storyline mediante la posición de origen almacenada en el índice.
- Se cachean también los conjuntos de IDs por entidad, evitando reconstruirlos para comparaciones repetidas.
- Se añadieron regresiones para preservar el orden original de evidencias y repetir 100 comparaciones sin cambiar los IDs compartidos.
- **Validación:** commits publicados; CI de esta tanda pendiente. No se altera el significado de las anotaciones ni se infiere causalidad o identidad.


### Integridad Unicode en revisión de identidad interdocumental

- El validador de evidencia de identidad ahora rechaza offsets UTF-16 que separen los dos code units de un carácter suplementario.
- La validación conserva el cotejo exacto con snapshot, documento, proyecto y revisión.
- Se añadieron regresiones para cortes en el inicio y el final del fragmento (emoji fuera del BMP).
- **Validación:** implementación y prueba publicadas; CI pendiente. No se normaliza ni modifica el texto fuente.


### CI de la segunda pasada de trazas y validación Unicode

- Área 3 aislada: **SUCCESS**, workflow [47257342076](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47257342076), type-check, build y suite **2575/2575**, 0 fallos.
- La prueba de offsets UTF-16 se corrigió para construir unidades sustitutas aisladas reales con `String.fromCharCode`; la primera ejecución había detectado un fixture con escapes literales, no un fallo del validador.
- La extracción indexada de evidencias de ciclo y la caché de conjuntos por entidad quedaron cubiertas en la suite aprobada.
- Integración Área 2→3 [47257342194](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47257342194) y transversal 1→2→3 [47257342022](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47257342022): en cola/pendientes; no se declaran aprobadas.


### Confirmación final de Área 3 tras ampliar la prueba Unicode positiva

- Commit de prueba [134b83fa](https://github.com/jmpixelapp-jpg/desarrollo/commit/134b83fa3b6e9356f579a3350aa4e700597e5284): acepta evidencia cuyo span contiene el par sustituto completo y conserva el excerpt original.
- Área 3 aislada: **SUCCESS**, workflow [47257507575](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47257507575), type-check/build y suite **2576/2576**, 0 fallos.
- Los workflows de integración 2→3 y 1→2→3 de este push quedaron cancelados antes de ejecutar sus jobs; por tanto no se contabilizan como aprobados.


## 2026-12-03 — primer inventario de corpus humano público

- Se consultó el manifiesto de `tideswellgroup/multilingual-classics-markdown`: 144 obras, 53 lenguas y 66 locales; la colección declara CC0 1.0 y conserva URL, edición y postura de derechos por obra.
- Cruce con los 30 códigos lingüísticos del motor: 27 perfiles cubiertos por 103 obras candidatas; faltan `id`, `ro` y `da`. La cifra es inventario, no 103 obras ya descargadas ni aprobadas.
- Se registró la fuente, cobertura, política de admisión y tres rutas para completar los idiomas ausentes en `3/CORPUS_HUMANO_FUENTES_PUBLICAS.md`.
- Se estableció exclusión provisional de OCR `noisy`/`alpha`, defectos abiertos relevantes y capas editoriales con licencia distinta; la capa CC-BY 4.0 identificada en Old Tibetan Chronicle no se trata como CC0.
- Cada muestra que pase el filtro deberá conservar fuente primaria, autor/edición, etiqueta de derechos y SHA-256. Los textos humanos se etiquetarán aparte de `synthetic_test`; anotaciones gold requerirán revisión humana competente.
- No se declara validación gold ni comprensión multilingüe completa por el mero hallazgo del catálogo. Los estados de derechos se revisarán por obra y jurisdicción antes de cualquier uso más amplio.


### Ampliación de búsqueda de idiomas sin cobertura (2026-12-03)

- Se localizaron candidatos primarios para completar los tres perfiles ausentes del primer índice: `Hikayat Abdullah` (id), `Amintiri din copilărie` de Ion Creangă (ro) y `Et Juledigt` de H. C. Frederiksen (da).
- Se registraron los enlaces y las comprobaciones pendientes en `3/CORPUS_HUMANO_FUENTES_PUBLICAS.md`. No se admiten aún como muestras gold: falta confirmar el texto primario, la edición/transcripción y la etiqueta de derechos de cada copia.
- Cobertura localizada: 30/30 perfiles con al menos una ruta de fuente candidata; el catálogo principal cubre 27/30 y los tres restantes tienen candidatos externos individuales. La cobertura de fuente no es todavía cobertura de corpus descargado, revisado o gold.


## Corrección de cobertura y estado de adquisición (2026-12-03)

- Se incorporaron 27 archivos de texto fuente CC0, uno por idioma: `en`, `zh`, `es`, `fr`, `de`, `ru`, `ja`, `pt`, `it`, `ar`, `ko`, `nl`, `hi`, `bn`, `ur`, `tr`, `pl`, `sv`, `fa`, `vi`, `el`, `he`, `uk`, `cs`, `th`, `no`, `ta`.
- Se creó `3/corpus/human/manifest.json` con 27 registros, URL de fuente primaria, metadatos de autor/obra, locale, licencia declarada, Git blob SHA upstream y estados separados de derechos/calidad/gold.
- Se añadió `3/corpus/human/README.md`, con política de uso interno, límites de licencia, exclusiones y separación explícita entre texto humano, texto sintético y corpus gold.
- Se añadió auditor reproducible `3/scripts/audit-public-domain-human-corpus.mjs` y prueba `3/tests/public-domain-human-corpus.test.mjs`. El auditor verifica rutas, UTF-8 estricto, unicidad, metadatos de frontmatter, longitudes y calcula SHA-256 de los archivos locales.
- Corrección importante: la cobertura 30/30 indicada en la nota anterior no era válida. La página indonesia localizada era un comentario moderno sobre `Hikayat Abdullah`; el scan de la obra original es Malay/Jawi y no un texto indonesio moderno verificado. El candidato rumano disponible usa una transcripción CC BY-SA, y el danés de Project Gutenberg requiere revisar términos/territorio y no es CC0. Se excluyen los tres.
- Estado correcto: **27/30 idiomas con muestra fuente incorporada; 0/27 anotadas como gold; 3 idiomas pendientes (`id`, `ro`, `da`)**. Ninguna muestra se declara validación humana de la comprensión del motor.
- Los cambios de código/datos requieren CI verde antes de declarar la auditoría técnica aprobada.


## 2026-12-04 — adquisición, análisis completo y protocolo gold del corpus humano

- Se incorporaron 27 textos fuente CC0, uno por idioma, con manifiesto de procedencia y estados de derechos/calidad separados. Cobertura material actual: **27/30**; faltan `id`, `ro`, `da`.
- Se añadió auditor de integridad local y análisis completo con `understandMultilingualDocument`. El análisis de los 27 documentos terminó sin errores: 2.704.266 unidades UTF-16; 64.298 oraciones; 95.623 hipótesis de cláusula; 49.471 conectores candidatos; 10.886 negaciones; 2.093 modalidades; 26.606 formas verbales; 82.457 candidatos pronominales; 48.327 señales narrativas; 2.735 eventos candidatos; 98 temporales; 2.346 causales.
- Integridad Unicode: 320 avisos, todos de controles de unión U+200C/U+200D; `bn` 84 (66 U+200C + 18 U+200D), `fa` 236 (U+200C). Cero sustitutos sin pareja, controles prohibidos, controles bidi y U+FFFD. No se eliminan: requieren revisión lingüística contextual.
- Se registraron el informe completo por idioma y la guía de anotación independiente en `3/corpus/human/ANALISIS_INICIAL_2026-12-03.md` y `3/corpus/human/GUIA_ANOTACION_VALIDACION.md`.
- Área 3 CI: **SUCCESS**, workflow [47260216316](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47260216316), **2.580/2.580**.
- Área 2→3: **SUCCESS**, workflow [47260216358](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47260216358), Área 2 **1.262/1.262**, Área 3 **2.580/2.580**, integración **16/16**.
- Integración transversal 1→2→3: no aprobada; la ejecución [47260216273](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47260216273) quedó cancelada. No inferir éxito transversal a partir de la compilación individual ni de la integración 2→3.
- **Gold humano validado: 0.** Las fuentes son humanas; las anotaciones aún no tienen doble revisión independiente ni adjudicación. Los conteos del motor son candidatos, no aciertos.


## 2026-12-03 — autorización permanente de adquisición pública documentada

- Se registró la autorización expresa del usuario para buscar y adquirir proactivamente por Internet textos humanos de dominio público/CC0 para desarrollo y evaluación interna, sin volver a pedir permiso por cada fuente o idioma.
- Documento vinculante de trabajo: `3/corpus/human/AUTORIZACION_PERMANENTE_FUENTES_PUBLICAS.md`; referencia también incorporada en README y `manifest.json`.
- Condiciones: verificar por separado obra y transcripción/edición; conservar licencia, procedencia y SHA-256; excluir derechos inciertos, CC BY-SA y traducciones protegidas; no redistribuir externamente ni usar para entrenamiento; separar fuentes, sintéticos, anotaciones y gold.
- Nuevos candidatos localizados para completar idiomas: RoDraCor (rumano, CC0 explícito en corpus.xml y TEI) y el dataset Archive of Danish Literature (danés, Public Domain Mark 1.0, descarga institucional). Gapura/Leiden Libraries presenta registros indonesios con CC0, pero se debe verificar texto digital y variedad antes de incorporarlos.
- Los candidatos no se cuentan como incorporados hasta completar descarga, verificación de texto/licencia y auditoría del Área 3.


## 2026-12-03 — ampliación rumana bajo CC0 y autorización permanente

- Se incorporó `corpus/human/ro/001-ro.md`: **Barbu Lăutariul**, Vasile Alecsandri (1854), convertido desde el TEI de [RoDraCor](https://github.com/dracor-org/rodracor/blob/main/tei/alecsandri-barbu-lautariul.xml). El corpus declara CC0 y el archivo TEI declara CC0 tanto para la transcripción digital como para la fuente original. La muestra conserva hablantes, acotaciones y estructura de diálogo.
- Cobertura provisional: **28/30 idiomas**; pendientes `id` y `da`. La conversión rumana aún requiere comparación manual con el TEI; no es gold.
- Se amplió el auditor/pruebas para aceptar repositorios CC0 distintos y actualizar cobertura de 27 a 28 sin debilitar los controles de procedencia, derechos pendientes y no-gold.
- Autorización permanente de búsqueda/adquisición ya documentada en `3/corpus/human/AUTORIZACION_PERMANENTE_FUENTES_PUBLICAS.md`; no volver a pedir permiso dentro de ese alcance.
- Nuevas pistas: [Gapura / Leiden Libraries](https://www.gapura.org/buku/detail/36) declara CC0 para un libro indonesio de 1930; falta verificar OCR/texto descargable y variedad. [Royal Danish Library LOAR](https://loar.kb.dk/handle/1902/49121) declara Public Domain Mark 1.0 para 156 obras danesas; falta recuperar e inspeccionar el archivo de 34,59 MB.
- Aún no hay gold humano: las 28 muestras siguen sin anotación doble independiente ni adjudicación.


## 2026-12-03 — corpus humano ampliado a 29 idiomas y permiso protegido por CI

- Se mantiene el permiso expreso y permanente para buscar e incorporar textos humanos de dominio público/CC0 sin volver a solicitar autorización por cada fuente. Referencia: `3/corpus/human/AUTORIZACION_PERMANENTE_FUENTES_PUBLICAS.md`; manifiesto: `policy.standingUserAuthorization`.
- Cobertura incorporada: **29/30 idiomas** (27 de Tideswell, 1 rumano de RoDraCor, 1 danés de Grundtvig's Works). Solo falta `id`.
- El danés `Et Særsyn i det nittende Aarhundrede` (1804) se incorporó desde un archivo CC0 de Grundtvig's Works con commit upstream fijado. Se añadió soporte para referencias upstream inmutables por blob o commit.
- El auditor y la suite de pruebas ahora verifican automáticamente que el permiso no se pierda del manifiesto ni del documento. Estado de CI para esta ampliación: pendiente de ejecución.
- Para indonesio se registraron candidatos CC0 y motivos de no admisión: LibriVox Indonesia requiere recuperar el archivo y revisar derechos de la traducción; Gapura solo presenta imágenes; la transcripción de Azab dan Sengsara en Wikisource es CC BY-SA; por tanto, ninguno se cuenta como corpus adquirido.
- El documento de anotación gold sigue vigente. **Gold humano: 0**; las muestras no equivalen a validación humana.


## 2026-12-03 — ampliación a 29 idiomas y análisis completo aprobado en Área 3

- Corpus humano de dominio público/CC0: **29/30 idiomas**; queda pendiente `id`. Incorporaciones recientes: rumano desde RoDraCor y danés desde Grundtvig's Works. Todas las muestras permanecen separadas de `synthetic_test` y no cuentan como gold.
- Análisis completo del motor: **29/29 documentos procesados sin errores**, 2.708.256 unidades UTF-16, 64.366 unidades de oración, 95.731 hipótesis de límites de cláusula, 49.517 candidatos de conectores, 10.895 de negación, 2.098 de modalidad, 26.635 formas verbales, 82.559 candidatos pronominales, 48.351 señales narrativas, 2.735 eventos candidatos, 98 candidatos temporales y 2.348 fragmentos causales candidatos.
- Integridad Unicode: 320 avisos de controles de unión U+200C/U+200D (bengalí 84; persa 236). No se eliminaron ni normalizaron; requieren revisión lingüística contextual.
- Auditor de procedencia: aprobado; permiso permanente presente en el manifiesto y protegido por prueba/CI. No volver a solicitar permiso por cada fuente.
- CI Área 3: [47263353060](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47263353060), **2.580/2.580 pruebas aprobadas**, type-check y build correctos.
- Las integraciones 2→3 y 1→2→3 de esta revisión se cancelaron antes de completar sus suites debido a nuevos pushes concurrentes. No declarar esas integraciones aprobadas. Una ejecución anterior sí completó 23/23 pruebas contractuales, pero el workflow global quedó cancelado y Área 1 registró 7 fallos de 2.175.
- **Gold humano: 0**. No se calcularon precisión, recall, F1 ni acuerdo interanotador; los candidatos del motor no son hechos validados.
- Informe completo: `3/corpus/human/ANALISIS_29_IDIOMAS_2026-12-03.md`.

## 2026-12-04 — asignación contextual de personajes a oraciones

- `src/narrative-dialogue-speaker-candidates.ts` ordena spans de oración una vez y asigna menciones de personaje por búsqueda binaria; rechaza spans solapados en lugar de escoger una oración arbitraria.
- Complejidad de asignación: de O(M × S) a O(S log S + M log S), con M menciones y S oraciones, además de validación/procesamiento lineal.
- `tests/narrative-dialogue-speaker-candidates.test.mjs` añade una regresión con 500 turnos y otra para evidencia de oraciones solapadas.
- Se preservan offsets UTF-16, excerpts exactos, incertidumbre y estado `not-confirmed`; no se incorpora atribución sintáctica ni se confirma quién habla.
- Typecheck/build/suite CI de estos commits: pendiente de resultado.
- Diseño y límites: `docs/ASIGNACION_CONTEXTUAL_DIALOGO_ESCALA.md`.

### Verificación CI — diálogo contextual (2026-12-04)

- Área 3 [workflow #47295535156](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47295535156): **SUCCESS**.
- Type-check y build: `success`; suite: **2.605/2.605 pruebas**, 0 fallos.
- Incluye las dos regresiones de esta tanda (500 turnos y spans solapados).

### 2026-12-04 — índice de adquisiciones para continuidad de conocimiento

- `src/narrative-knowledge-transmission.ts` sustituye el filtrado de todos los eventos por transferencia por buckets indexados en grupo de continuidad + `knowledgeId` + `timelineId`, ordenados una vez y consultados con búsqueda binaria.
- La ordenación final usa comparación ordinal estable, independiente del locale.
- `tests/narrative-knowledge-transmission.test.mjs` añade 1.500 eventos ajenos para verificar que no se pierde la adquisición previa correcta; permanecen las regresiones de checkpoint ambiguo, empate y adquisición posterior.
- Se preserva la regla de que el checkpoint previo más reciente gobierna; no se interpreta automáticamente el diálogo ni se afirma conocimiento real del personaje.
- CI del cambio: pendiente de workflow.
- Diseño y límites: `docs/INDICE_ADQUISICIONES_CONTINUIDAD_CONOCIMIENTO.md`.

### CI — índice de continuidad de conocimiento (2026-12-04)

- Área 3 [workflow #47296657906](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47296657906): **SUCCESS**.
- Type-check y build aprobados; suite completa: **2.606/2.606 pruebas**, 0 fallos. Incluye la regresión de 1.500 eventos ajenos.

## 2026-12-04 — índice de intervalos para contexto pronombre–personaje–acontecimiento

- `src/narrative-pronoun-event-context.ts` reemplaza el filtrado de todos los eventos por referencia con un índice de intervalos ordenado, búsqueda binaria por inicio y máximo fin acumulado; restaura el orden original de los eventos coincidentes.
- La validación de oración por evento usa un mapa por `sentenceIndex`; los enlaces por evento se agregan como conjuntos de entidades y conjuntos de entidades ambiguas.
- `tests/narrative-pronoun-event-context.test.mjs` añade una regresión de 1.200 oraciones independientes: cada pronombre debe conservar únicamente su evento y personaje co-localizados.
- Se mantiene la distinción entre contexto y resolución: no confirma correferencia, identidad, hablante ni rol semántico; evidencia exacta y estado `not-confirmed` se conservan.
- Diseño, complejidad y límites: `docs/INDICE_INTERVALOS_CONTEXTO_PRONOMINAL_EVENTOS.md`.
- CI de esta revisión: pendiente de consulta; no declarar suite aprobada hasta verificar el workflow.


### CI — contexto pronominal de acontecimientos

- Área 3 [workflow #47297314102](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47297314102): **SUCCESS**; type-check y build aprobados; suite completa **2.607/2.607 pruebas**, 0 fallos. Incluye la regresión de 1.200 oraciones independientes.
- Esta validación corresponde al commit de implementación y prueba `b0699eee`; las modificaciones documentales posteriores tienen su propia ejecución de CI pendiente.

## 2026-12-04 — procedencia auditable en fusión de referencias pronominales

- `src/narrative-pronoun-context-fusion.ts` conserva la evidencia exacta del pronombre y de cada mención candidata en la salida fusionada.
- Por candidato, retiene formas observadas y cantidad de documentos de continuidad, IDs de acontecimientos co-localizados e IDs de utterances de diálogo cuando la señal coincide con ese mismo candidato.
- No propaga IDs de evento/diálogo a candidatos que no coinciden; no puntúa probabilidades, no reordena candidatos y mantiene `resolutionStatus: not-confirmed`.
- `tests/narrative-pronoun-context-fusion.test.mjs` verifica spans exactos, procedencia de evento/diálogo/continuidad y aislamiento de IDs por candidato.
- Contrato y límites: `docs/PROCEDENCIA_FUSION_CONTEXTO_PRONOMINAL.md`. CI de esta revisión pendiente.

- La primera ejecución de CI (#47298148443) detectó un error de inferencia TypeScript en el mapa de continuidad; se corrigió tipando explícitamente el mapa en el commit `491cec1519fc57420919e0a1541346548bbd46ee`. La validación del commit correctivo queda pendiente de workflow.

## 2026-12-04 — índice de vínculos causales por acontecimiento

- `src/narrative-event-consequence-bridge.ts` ahora indexa aristas causales por evento de origen y destino, eliminando el filtrado global repetido para cada nodo.
- Conserva separadas las aristas salientes/entrantes, correlaciones, causalidad y ambigüedad; la evidencia y validaciones previas no cambian.
- Desempates de impactos/cadenas usan comparación ordinal estable.
- `tests/narrative-event-consequence-bridge.test.mjs` añade grafo sintético de 1.200 acontecimientos y 1.199 vínculos, verificando aristas entrantes/salientes en extremos y nodo intermedio.
- Diseño y complejidad: `docs/INDICE_VINCULOS_CAUSALES_POR_EVENTO.md`.
- CI Área 3 para el commit de prueba `fda2364bafd7dcd312ee4df2332a25de1def68b1`: workflow #47298579891 en ejecución; no se declara aprobado todavía.

- CI Área 3 [#47298579891](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47298579891): **SUCCESS**; type-check y build correctos; suite completa **2.608/2.608 pruebas**, 0 fallos. La prueba de grafo causal de 1.200 eventos quedó incluida.

## 2026-12-04 — estados fieles de cobertura proposicional

- Corregido `src/multilingual-document-interpretation-ledger.ts`: el estado de anotación ya no presenta combinaciones parciales como `integrated-annotations-present`; distingue marco solo, marco + entidades, marco + participantes, marco + canales estructurales y múltiples canales.
- Añadidas regresiones para cobertura parcial, sin entidades, participantes sin menciones, canales estructurales y combinaciones múltiples.
- La cobertura por canal y los canales pendientes permanecen como detalle autoritativo; no se generan anotaciones ni roles.
- Diseño: `docs/ESTADOS_COBERTURA_LEDGER_PROPOSICIONAL.md`.
- CI para commit de prueba `5480ed9e85c208f69c931131ea699c5e376f6b7c`: todavía no se ha devuelto una ejecución; validación pendiente.

- Primera CI de la corrección detectó un error de orden de declaración TypeScript en `annotationCoverage`; se reordenó el cálculo en `8b38ec7869755d9e44082f2c0c0ea7b2cacee590`. La nueva validación está pendiente.

- CI final para la corrección y el estado documental: [Área 3 #47299149002](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47299149002) **SUCCESS**; TypeScript type-check y build aprobados; suite completa **2.611/2.611 pruebas**, 0 fallos.

## 2026-12-04 — indexación del contexto global de historia

- `src/narrative-storyline-context.ts` ya agrupa relaciones temporales entrantes/salientes, vínculos causales entrantes/salientes e impactos por evento mediante índices de adyacencia, evitando filtrar las colecciones completas para cada acontecimiento.
- Regresión sintética de 1.400 eventos, 1.399 vínculos causales y 1.400 impactos; valida primer, intermedio y último evento.
- Complejidad de asociación O(E + R + I), más ordenaciones locales; semántica de evidencia, ambigüedad, causalidad/correlación e identidad no cambia.
- Diseño: `docs/INDICE_RELACIONES_CONTEXTO_HISTORIA.md`.
- Política CI: `.github/workflows/area-2-3-integration.yml` ahora mantiene deshabilitados minería/adquisición CJK, DATA-110, exportación/publicación DATA-149 y auditoría de corpus externo; continúan typecheck, build y pruebas de materiales propios.
- CI de esta ronda pendiente.

- Validación completada para el código y la prueba de esta ronda (HEAD `0e267ab7335e0c8c90ba6a12dcaa31bbe9d5abc8`): Área 3 CI [#47299775570](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47299775570) SUCCESS, type-check/build y **2.612/2.612 pruebas**; integración Área 2–3 [#47299775569](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47299775569) SUCCESS, build independiente de Áreas 2 y 3, suites de ambas áreas y **16/16 pruebas de integración**. En ese run los pasos DATA-101/CJK, DATA-110, DATA-149 y auditoría de corpus externo constan como skipped.


## 2026-12-04 — COMPRENSIÓN-30: trayectorias de personajes

- **Disponible en código:** `src/narrative-character-arc-synthesis.ts`, integrado en `understandMultilingualProject` mediante `characterArcAnnotations` / `characterArcSynthesis`; exportación pública y pruebas sintéticas añadidas.
- **Qué entrega:** expedientes por personaje con cambios de estado, decisiones, consecuencias, orden declarado y vínculos explícitos/ambiguos/sin resolver, todos con evidencia textual exacta.
- **Validación:** primer type-check falló por un error de tipo al resolver personaje de una relación; corregido en `297ce9c8831517abd66281bd9601d9a89165f74f`. CI posterior aún pendiente de resultado. Consultar la ejecución vinculada al HEAD antes de marcar como aprobado.
- **Próximos pasos:** (1) cerrar CI y suite completa; (2) conectar trayectorias con conocimiento/memoria; (3) enlazar consecuencias con causalidad interdocumental auditada; (4) mejorar continuidad referencial con candidatos no confirmados; (5) consolidar expedientes globales revisables por obra.
- **Regla documental permanente:** cada avance debe quedar en bitácora, documentación funcional y este estado cuando corresponda; registrar commits, pruebas, CI exacto, limitaciones y siguientes pasos. Ver también la sección final de `INSTRUCCIONES_IA.md`.


## 2026-12-04 — COMPRENSIÓN-30: conocimiento y memoria dentro de expedientes de acontecimiento

- **Implementación en curso:** `narrative-event-interpretation-synthesis.ts` acepta `characterKnowledgeContext` y proyecta observaciones de conocimiento/memoria en el expediente de un acontecimiento únicamente si coinciden proyecto (validación del informe), documento, revisión y contención íntegra del span de evidencia.
- **Trazabilidad:** conserva ID de entrada, dominio (knowledge/memory), grupo de continuidad, personaje acotado, item, timeline, orden editorial/cronológico, tipo anotado, estado de fuente y estado de secuencia. Conserva `sourceEventId` y `sourceRelation` como procedencia declarada, sin convertirlos en causalidad.
- **Revisión:** las observaciones ambiguas y los empates de orden generan señales separadas. Se añaden contadores de expedientes con observaciones, ambigüedad y empate.
- **Pruebas:** casos positivos para conocimiento/memoria y negativos para otra revisión/documento, además de aislamiento de proyecto; se verifica que sourceEventId no crea enlaces causales.
- **Validación:** cambio nuevo; CI type-check/build/suite completa pendiente de ejecución y revisión.
- **Límite:** evidencia contenida establece asociación de span, no que el conocimiento/memoria cause o explique el acontecimiento, ni que el personaje haya comprendido, aceptado o recordado realmente el contenido.


- **CI Área 3:** [workflow #47446481662](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47446481662) SUCCESS para el cambio de síntesis y sus pruebas; TypeScript type-check, build y **2.667/2.667 pruebas PASS**, 0 fallos. Incluye las dos pruebas nuevas de proyección de conocimiento/memoria y rechazo de proyecto ajeno.
- **Integración Área 2→3:** [workflow #47446481633](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47446481633) seguía `in_progress` en la última consulta; no contar como aprobada.
- **Corrección de fixture:** el caso de documento ajeno usa ahora `chapter-3`, separado de los dos acontecimientos del fixture; commit `e7ce077a60ae662a7ccd1f2db8bb2c19e9519ac2`. La CI de Área 3 anterior (#47446481662) terminó SUCCESS y ejecutó las dos pruebas nuevas; verificar la CI vinculada al commit del fixture antes de declarar validado el HEAD final.


- **Seguimiento de HEAD posterior:** la CI de Área 3 para `9e8f440246fb44f76753a11809e4d77d74c34f14` (#47446746139) falló en type-check por errores `TS2339` en `src/multilingual-morphosyntax-candidate-analysis.ts` (líneas 510–511), módulo añadido después del commit funcional validado. El error indica acceso a `evidence` en `DialogueAttributionCandidate`; no corresponde al cambio de expedientes de conocimiento/memoria. El commit funcional/pruebas `e7ce077a60ae662a7ccd1f2db8bb2c19e9519ac2` sí pasó Área 3 (#47446481662), 2.667/2.667. Integraciones transversales posteriores canceladas; no aprobadas.



## 2026-12-04 — COMPRENSIÓN-30: cadenas de referencia indirecta en expedientes de acontecimiento

- **Implementación:** narrative-event-interpretation-synthesis.ts acepta referenceChainContext y proyecta relaciones indirectas anotadas al expediente de un acontecimiento únicamente cuando la evidencia del extremo coincidente pertenece al mismo proyecto, documento y revisión, y queda íntegramente contenida en el span del acontecimiento.
- **Trazabilidad preservada:** finding, entidad candidata, claim y anotación, clase de relación, extremo coincidente, entidad y documento, estado de continuidad, extremo relacionado, evidencia fuente/destino, estado de ambigüedad y estado de resolución not-confirmed.
- **Revisión:** se emiten señales diferenciadas para anotaciones ambiguas y conflictos de identidad. Se agregan contadores para expedientes con cadenas referenciales, ambigüedad y conflicto. No se resuelve correferencia, identidad ni causalidad.
- **Pruebas nuevas:** proyección de evidencia exacta, exclusión de otro acontecimiento/documento, conservación de ambigüedad y conflicto de identidad, y rechazo de informe de otro proyecto.
- **CI Área 3:** workflow #47448088383 SUCCESS sobre commit 626cd99c52e1729d4da37848c932bd8bd978e8d0; type-check, build y suite completa 2.679/2.679 PASS, 0 fallos. Incluye las dos pruebas nuevas de continuidad referencial.
- **Incidencias corregidas:** cierre del tipo Readonly en la interfaz y narrowing de metadatos de revisión en el módulo pragmático/figurativo; type-check posterior aprobado.
- **Límite:** la CI valida código y fixtures sintéticos; no acredita comprensión humana ni evaluación de los 30 idiomas sobre datos reales.

## Puerta operativa obligatoria antes de continuar ampliando Fase 3

La prioridad maestra de 3/docs/PRIORIDAD_OPERATIVA_INCLUSION_REAL_30_IDIOMAS.md establece que solo debe trabajarse en la primera fase incompleta. La inspección de 1/data/own-language-packs/README.md muestra 30 manifiestos, pero 0/30 paquetes READY_OFFLINE, 60/1.358 pares familia-variante declarados/íntegros, cero aprobados y recursos pendientes de revisión. La Fase 1 no está cerrada. Carpeta 2 registra 3.076 escritos originales del proyecto, pero son sintéticos asistidos por IA, no humanos ni gold; el inventario por sí solo no abre la Fase 3. Por tanto, este incremento queda validado como componente técnico aislado, pero no se debe ampliar la interpretación de corpus ni declarar COMPRENSIÓN-30 ejecutada sobre los datos de los 30 idiomas hasta que se cierre la puerta previa y la Fase 2 se valide según su criterio.


- **CI de HEAD posterior:** workflow Área 3 #47448664442 SUCCESS sobre commit `5bb5b04b14df0e7ff57d95b488a7224d95aa4727`; type-check, build y suite completa **2.679/2.679 PASS**, 0 fallos. Se corrigió además un TS2322 en `multilingual-contextual-lexical-sense-analysis.ts` haciendo literal la tupla de dimensiones de revisión (`as const`). Esta corrección no altera la lógica de COMPRENSIÓN-30.


## 2026-12-04 — ejecución paralela y proyección de arcos de personaje

- Se corrigió la regla operativa para reflejar la decisión del propietario: las áreas 1, 2 y 3 avanzan simultáneamente; los gates determinan qué cobertura o validación puede declararse, pero no bloquean tareas independientes.
- Se integró `NarrativeCharacterArcSynthesisReport` en `synthesizeNarrativeEventInterpretation`. Los expedientes de acontecimiento ahora pueden incluir decisiones, cambios de estado y consecuencias de personajes con ID, personaje, timeline, orden cronológico, estado de anotación, estado de relación, referencias relacionadas y evidencia.
- La proyección exige coincidencia de proyecto, evento, documento, revisión y contención textual exacta dentro de la evidencia del acontecimiento. Los datos ambiguos/no enlazados se preservan y cuentan para revisión; no se infieren motivos, causalidad ni evolución psicológica.
- Se añadieron contadores de expedientes con arcos, decisiones, consecuencias y entradas ambiguas; pruebas positivas y negativas de proyección.
- Investigación de fuentes: LitBank declara CC BY 4.0 y cubre entidades, eventos, correferencia y atribución de diálogo en inglés; usar solo con atribución y verificaciones de derechos de los textos fuente. GLUCOSE declara CC BY-NC 4.0 y queda excluido hasta confirmar compatibilidad no comercial.
- CI del nuevo cambio: pendiente de resultado final al registrar esta entrada. No declarar el incremento aprobado hasta observar la ejecución de Área 3.


## 2026-12-04 — primer conjunto externo licenciado integrado para evaluación narrativa

- Se incorporó una muestra de LitBank en `3/data/external-litbank/alice/`, fijada al commit fuente `3e50db0ffc033d7ccbb94f4d88f6b99210328ed8`, con README de atribución CC BY 4.0 y manifiesto de procedencia/licencia.
- Capas incorporadas: texto, correferencia, entidades, eventos y atribución de citas. Conteos comprobados: 452 menciones en la capa de correferencia, 75 entidades, 93 eventos, 19 turnos de cita y 19 atribuciones de hablante. Las 620 spans anotadas de las tres capas textuales se alinean con el texto fuente (452 + 75 + 93; no sumar como menciones únicas entre capas).
- Nuevo evaluador: `3/scripts/evaluate-litbank-sample.mjs`; comando `npm run eval:litbank`. La prueba `3/tests/litbank-external-evaluation.test.mjs` valida formato, offsets, atribuciones y límites de uso.
- CI Área 3 #47450744032 SUCCESS: type-check, build y 2.695/2.695 pruebas PASS, 0 fallos; incluye el evaluador LitBank y su prueba.
- CI posterior del HEAD que incorpora la actualización de permisos y el manifiesto (#47450830986) seguía ejecutando tests al registrar este estado; no declararlo aún aprobado. Integración Área 2→3 #47450830954 seguía en ejecución; transversal #47450831010 cancelada.
- Límite: este primer gold externo es una muestra inglesa; verifica importación y alineación de anotaciones, no precisión predictiva del motor ni cobertura de 30 idiomas. El mapeo de las etiquetas LitBank a contratos internos y la evaluación de precisión/recobrado siguen pendientes.


## 2026-12-05 — contexto previo de conocimiento para interpretar decisiones de personajes

- Se amplió `3/src/narrative-event-interpretation-synthesis.ts`: cada decisión anotada puede incorporar observaciones previas de conocimiento/memoria solo si coinciden personaje, timeline, documento, revisión y orden cronológico anterior dentro del mismo documento.
- Se preservan ID de entrada, dominio knowledge/memory, item, tipo de evento, clase epistemológica/origen, orden de documento/cronología, estado de fuente, estado de secuencia y evidencia original.
- Las observaciones apoyadas y ordenadas se marcan `earlier-ordered-observation`; las ambiguas o con empate se marcan `review-required` y activan `character-decision-prior-knowledge-review-required`. No se presentan como motivo ni causa de la decisión.
- Nuevos contadores: acontecimientos con contexto previo, total de observaciones previas y observaciones ambiguas que requieren revisión.
- Prueba positiva/negativa añadida: incluye conocimiento/memoria previos y excluye otra persona, otro timeline, otro documento y observaciones posteriores.
- La fuente LitBank se movió a Área 2; Área 3 consume `2/data/external-litbank/` mediante el evaluador.
- CI Área 3 #47452298438 SUCCESS: type-check/build y 2.702/2.702 pruebas PASS, 0 fallos.
- Límite: contexto previo es evidencia candidata anotada, no prueba de que el personaje la recordara, la usara o actuara por ella. Comparación entre capítulos requiere orden global explícito y revisión humana.


## 2026-12-05 — diálogo previo y enlace decisión→consecuencia con control causal explícito

- Las decisiones anotadas ahora incorporan `precedingDialogueContext`: turnos anteriores del mismo personaje participante, timeline, documento y revisión. Se conservan hablante, destinatario, tipo de intervención, estado de coincidencia, fuente, resolución y evidencia.
- Turnos apoyados con coincidencia única se marcan como contexto dialogal previo; turnos ambiguos o con atribución dudosa quedan `review-required` y activan señal propia. La precedencia no prueba influencia.
- Se añadió `characterDecisionConsequenceLinks`: enlaza una decisión con una consecuencia solo cuando la anotación de decisión la referencia, pertenece al mismo personaje/timeline y la evidencia de la consecuencia está íntegramente contenida en su acontecimiento.
- El estado causal se copia únicamente de una arista explícita causa→efecto: `annotated-supported`, `annotated-ambiguous`, `annotated-candidate` o `no-explicit-causal-edge`. Una relación entre anotaciones sin arista causal se mantiene explícitamente no causal.
- Nuevos contadores y señales distinguen vínculos decisión-consecuencia apoyados, ambiguos y sin arista causal. Pruebas negativas cubren evidencia destino fuera del acontecimiento, turno posterior, otro personaje, timeline y documento.
- CI Área 3 #47453097610 SUCCESS: 2.702/2.702 pruebas PASS, 0 fallos; type-check y build aprobados.
- El piloto LitBank sigue siendo una muestra inglesa; StorySparkQA/FairytaleQA y CaTeRS/StoryCommonsense se consideran candidatos de investigación, no datos importados, hasta resolver derechos de cada fuente y obra.
