## 2026-12-01 — CI aprobado para el primer motor COMPRENSIÓN-30

- Workflow Área 3 [46778793681](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46778793681), commit `6f0a120547c6f356c53a235b26f99195cb1eb36d`: **SUCCESS**.
- Type-check, build y suite completa aprobados.
- La primera ejecución detectó que la prueba esperaba la forma con mayúscula inicial del marcador temporal; se corrigió el analizador para conservar el fragmento literal original como valor, no la forma del lexicón. La ejecución posterior quedó verde.
- Integraciones cruzadas aún en ejecución en el momento de esta anotación; no se les atribuye éxito.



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


## 2026-12-02 — matriz ejecutable de cinco señales para los 30 idiomas

- Se añadió `tests/narrative-signal-lexicon-coverage.test.mjs`, que ejecuta el analizador narrativo real sobre los 30 perfiles léxicos y comprueba acción, habla, temporalidad, negación y pronombres en cada idioma.
- Para cada una de las 150 comprobaciones, la prueba exige la familia y el término esperados, offsets UTF-16 exactos y conservación de proyecto, documento y revisión.
- Los textos de control se componen exclusivamente con términos ya escritos en los catálogos propios del repositorio. No se descargó ni incorporó corpus, código o contenido de terceros.
- Diseño y límites: `docs/MATRIZ_EJECUTABLE_SENALES_NARRATIVAS_30_IDIOMAS.md`.
- Commits de los dos archivos: `51081369dbedf0807b25c714c44d91642fdbe4bb` (prueba) y `747ce974df2fe4618f27cbd2f4bff994ccc29030` (documentación).
- La prueba aún no se ha ejecutado en un entorno Node.js de este trabajo; por tanto, su resultado queda **pendiente de CI**. Aunque pase, solo acredita la ejecución de términos declarados, no comprensión morfológica, semántica, pragmática ni validación humana de los 30 idiomas.


## 2026-12-01 — endurecimiento de evidencia en enlaces evento-entidad

- La revisión detectó que el enlace verificaba el fragmento contra la oración solo cuando la mención ya coincidía con un evento. Una mención mal ubicada entre oraciones podía quedar sin enlace sin que su pertenencia al snapshot narrativo se validara de forma suficiente.
- Ahora cada mención debe estar contenida en una oración reportada y su fragmento debe reconstruirse exactamente desde la evidencia de esa oración antes de intentar cualquier enlace.
- Se añadieron regresiones para rechazar una mención situada en el espacio entre oraciones y otra cuyo texto no coincide con el rango declarado. Se conserva la regla de no asignar roles semánticos por coocurrencia.
- Commits: `4ab57ae7236c56ae0ace38ec8f6bbce770fe5bdd` (validación), `9edfd6c24426bb64e52498abde9ada0a5d21286e` (pruebas) y `5e1f17d494885534b48a965aba2ea232737a9b0b` (ajuste del fixture para aislar el caso de evidencia alterada).
- La suite no se ha ejecutado localmente ni se ha observado aún un resultado CI asociado; estado de validación: **pendiente**.


## 2026-12-01 — integridad del vínculo entre acontecimiento y oración fuente

- Se endureció `narrative-event-entity-linking.ts`: antes de enlazar menciones, cada candidato de acontecimiento debe referenciar un índice de oración existente y su evidencia completa (proyecto, documento, revisión, offsets y fragmento literal) debe coincidir exactamente con esa oración.
- Se rechazan índices de oración duplicados, acontecimientos mal formados e identificadores de acontecimiento repetidos, para evitar enlaces ambiguos o evidencia desacoplada del texto fuente.
- Se añadieron regresiones sintéticas para evidencia de acontecimiento alterada y colisión de identificadores. Se mantiene la abstención semántica: coocurrencia no asigna agente, paciente ni correferencia.
- Validación local/CI de estos cambios: pendiente; no se declara aprobada.


## 2026-12-01 — unicidad de referencias pronominales adaptadas

- Se reforzó `narrative-pronoun-antecedent-adapter.ts` para rechazar identificadores de hallazgo repetidos dentro de una misma respuesta y rangos pronominales duplicados en el mismo proyecto/documento/revisión.
- Esta validación evita que dos registros compitan por representar la misma aparición textual o que un identificador repetido haga indistinguibles los hallazgos al consumir el resultado.
- Se añadieron regresiones sintéticas para ambas colisiones. No se elige antecedente: los candidatos únicos siguen siendo no confirmados y los ambiguos/no resueltos se conservan.
- Validación local/CI pendiente; no se declara aprobada.


## 2026-12-02 — alcance explícito de la distancia en antecedentes pronominales

- Se precisó el contrato de salida de `narrative-pronoun-antecedent-adapter.ts`: `distanceInUtf16` mide únicamente el hueco literal entre el final de la mención y el inicio del pronombre, en unidades UTF-16.
- El informe ahora declara expresamente que esa medida no es distancia entre oraciones/párrafos ni distancia discursiva. También deja constancia de que el adaptador no evalúa límites de oración, concordancia, función sintáctica, saliencia ni continuidad de personaje porque el contrato upstream actual no aporta evidencia estructurada suficiente para hacerlo sin inventar inferencias.
- Se añadió una regresión sintética que verifica el cálculo literal y la presencia de ambas limitaciones. Se mantienen candidatos únicos sin confirmar y ambigüedades sin resolver.
- Textos sintéticos propios. No se afirma comprensión pronominal plena ni cobertura lingüística validada de 30 idiomas. Ejecución local/CI pendiente.


## 2026-12-02 — identidad de proyecto y límites Unicode en evidencia pronominal

- Se endureció `adaptEvidence` para exigir que cada fragmento upstream declare el mismo `projectId`, además de documento y revisión. Antes el adaptador reconstruía el proyecto desde el snapshot y podía ocultar una evidencia que omitiera o declarara otro proyecto.
- Se añadió la misma protección de límites UTF-16 que ya existe en el adaptador de menciones: los offsets no pueden dividir un par sustituto de un carácter Unicode suplementario. Esto evita aceptar fragmentos parciales de caracteres representados por dos unidades UTF-16.
- Los fixtures sintéticos ahora incluyen explícitamente `projectId`; se agregaron regresiones para proyecto ajeno, identidad ausente y corte de par sustituto.
- No se cambia el estado epistemológico: candidatos siguen sin confirmar y la compatibilidad gramatical permanece `not-assessed`. Textos sintéticos propios. Ejecución local/CI pendiente.


## 2026-12-02 — integridad de menciones para continuidad de personajes

- Se reforzó `narrative-context.ts`, que agrupa recurrencias de entidades previamente identificadas: ahora rechaza que una misma aparición textual (mismo proyecto, documento, revisión y rango) se atribuya a dos hallazgos distintos, aunque tengan IDs de entidad diferentes. Evita que la recurrencia consolide silenciosamente una colisión de identidad.
- El analizador también rechaza offsets que dividen pares sustitutos UTF-16, incluso cuando se invoca directamente y no a través del adaptador upstream.
- Se agregaron dos regresiones sintéticas: rango idéntico asignado a dos personajes y evidencia que corta un carácter suplementario.
- La recurrencia sigue describiendo menciones ya resueltas; no confirma identidad, correferencia ni continuidad narrativa. Fixtures originales; ejecución local/CI pendiente.


## 2026-12-02 — continuidad de personajes entre documentos

- Nuevo `3/src/narrative-document-continuity.ts`: agrega menciones ya resueltas de varios documentos del mismo proyecto y detecta IDs de personaje presentes en al menos dos documentos.
- La secuencia respeta el orden de documentos recibido; cada aparición conserva documento, revisión, rango y fragmento exacto. Se excluyen menciones ambiguas y se rechazan documentos repetidos, proyectos ajenos, colisiones de rango, cambios de clase de entidad y offsets que corten pares sustitutos UTF-16.
- El módulo no reconcilia nombres ni alias entre capítulos: requiere IDs estables upstream. La igualdad de ID se trata como identidad previamente aportada, no como correferencia probada. Tampoco infiere cronología, evolución psicológica ni coherencia de trama.
- Exportado desde `3/src/index.ts`. Pruebas sintéticas originales en `3/tests/narrative-document-continuity.test.mjs`.
- Validación local y CI pendientes; no se declara comprensión longitudinal validada.


## 2026-12-02 — tipado estricto del informe de continuidad de personajes

- Se detectó una incoherencia de contrato: el informe se denomina continuidad de personajes, pero aceptaba cualquier `entityKind` y podía incluir objetos o lugares en `recurringCharacters`.
- El módulo ahora exige `entityKind: character` en cada mención, antes de agruparla. Se añadió una regresión sintética para impedir que una entidad no-personaje se presente como personaje recurrente.
- No se amplía la resolución de identidad: los IDs siguen siendo aportados por el extractor upstream. Validación local/CI pendiente.



## 2026-12-02 — contexto de continuidad para candidatos pronominales

- Nuevo `3/src/narrative-pronoun-continuity-context.ts`: conecta candidatos del adaptador pronominal con el informe de continuidad documental.
- Solo adjunta recurrencia cuando la mención nominal del candidato coincide exactamente en proyecto, documento, revisión, offsets y fragmento con una aparición del informe de continuidad.
- Conserva candidatos ambiguos y referencias sin resolver. La salida mantiene `resolutionStatus: not-confirmed`; recurrencia no equivale a correferencia ni selecciona antecedente.
- Añade cinco pruebas sintéticas para coincidencia exacta, evidencia no coincidente, ambigüedad, referencias no resueltas, proyectos ajenos e identidades duplicadas. Exportado desde `3/src/index.ts`.
- Commits: módulo `f5622f8`, pruebas `61144e7`, export `c77aac0`. Validación de build/tests y CI pendiente de confirmación.


## 2026-12-02 — puente de candidatos pronominales y turnos de diálogo

- Nuevo `3/src/narrative-pronoun-dialogue-bridge.ts`: contrasta referencias pronominales ya adaptadas con turnos conversacionales previamente anotados.
- Solo considera turnos cuya evidencia literal contiene el rango exacto del pronombre y cuyos datos pertenecen al mismo proyecto, documento y revisión.
- Para referencias de rol `speaker` compara el ID candidato con `speakerId`; para `addressee`, con `recipientId`. El resultado informa coincidencia o discrepancia, nunca confirma correferencia ni reescribe la atribución del diálogo.
- Si más de un turno contiene el pronombre o el turno es ambiguo, el resultado queda ambiguo. Las referencias sin turno y los pronombres no resueltos se conservan.
- Se añadieron seis pruebas sintéticas originales y se exportó el módulo desde `3/src/index.ts`.
- Commits: motor `e978012`, pruebas `c1ea93e`, exportación `9581f56`. Build, tests y CI pendientes de confirmación.


## 2026-12-01 — contexto de acontecimientos para candidatos pronominales

- Nuevo `3/src/narrative-pronoun-event-context.ts`: conecta referencias pronominales adaptadas con acontecimientos del analizador narrativo y menciones ya enlazadas al mismo acontecimiento.
- Exige que la evidencia del pronombre, las oraciones, los acontecimientos y las menciones coincidan exactamente con el snapshot (proyecto, documento, revisión, offsets y fragmentos); también valida que el fragmento literal corresponda al pronombre declarado.
- Informa candidatos de personaje co-localizados dentro de la evidencia de un acontecimiento, pero no selecciona antecedentes, no confirma correferencia y mantiene `semanticRole: not-assessed`. Conserva estados ambiguos, no resueltos y sin acontecimiento.
- Se añadieron pruebas sintéticas originales para contexto coincidente, ausencia de acontecimiento, múltiples acontecimientos, enlaces ambiguos, referencias no resueltas y evidencia/snapshot inválidos. El módulo se exporta desde `3/src/index.ts`.
- Commits: módulo inicial `0826a7f`, pruebas `72411a9`, validación literal `366346a`, fixtures `f56782b`, exportación `07f48ba`.
- No se incorporaron datos ni código de terceros. Build, ejecución local de pruebas y CI quedan pendientes de verificación; no se declara comprensión de correferencia validada.


- Revisión de robustez posterior: el puente ahora valida la estructura de la lista de oraciones, rechaza acontecimientos nulos/mal formados o con IDs repetidos y exige que cada enlace aporte una entidad de clase `character` con identificador válido. Se añadieron regresiones para acontecimientos nulos y enlaces de entidades de otra clase.
- Commits correctivos: motor `d7d7494`, endurecimiento `f4374be`, pruebas `ae0b254` y `5c998c9`. Los archivos fueron recuperados de GitHub tras los commits; la ejecución de `npm test` y CI sigue sin confirmarse (la consulta de workflows para el commit de pruebas devolvió una lista vacía).


## 2026-12-01 — integridad de evidencia en relaciones temporales

- Se reforzó `3/src/narrative-temporal-relation-candidates.ts`: ahora exige la lista de oraciones, índices únicos, acontecimientos con identificadores únicos y evidencia exactamente igual a la oración de origen.
- Las señales temporales deben tener identificadores únicos, valor textual y evidencia dentro de la oración correspondiente; el valor debe coincidir literalmente con el fragmento de evidencia (normalización NFC y minúsculas, sin alterar el texto fuente).
- Se añadieron regresiones para señales temporales manipuladas o asignadas a otra oración, IDs de acontecimientos duplicados y evidencia de evento alterada.
- Esto protege la procedencia de los candidatos de orden temporal; no mejora por sí mismo la cobertura de marcadores ni valida cronologías semánticas. Las relaciones siguen siendo locales y no prueban causalidad.
- Commits: motor `c323e42`, pruebas `2b8a1b3`. No se incorporó material de terceros. Build, `npm test` y CI siguen pendientes de ejecución/verificación.

- Endurecimiento adicional: los registros de eventos y señales se validan antes de ordenarse, de modo que entradas nulas o mal formadas no provocan accesos prematuros durante la ordenación. Se añadió una regresión para un evento nulo. Commits adicionales: motor `ae07ad4` y `f5178f3`, pruebas `015e3ab`.


## 2026-12-01 — consistencia de señales globales y evidencia por oración

- La revisión del consumidor de relaciones temporales encontró que el informe exponía cada señal en dos vistas (report.signals y sentence.signals), pero el consumidor solo comprobaba la vista global. Un informe manipulado podía presentar fragmentos distintos entre ambas vistas.
- Ahora se validan IDs globales únicos, pertenencia de cada señal a su oración, evidencia literal dentro de esa oración y correspondencia estructural completa entre las listas global y local. También se rechazan señales omitidas de la vista local o repetidas entre oraciones.
- Se añadieron regresiones sintéticas para divergencia de evidencia local/global, omisión local y valor global alterado.
- Commits: motor 67a5adc1; pruebas 974358fc.
- El cambio protege la integridad del informe consumido; no amplía el léxico ni acredita comprensión lingüística. Ejecución de pruebas y CI pendiente de confirmación.

## 2026-12-02 — ampliación de señales temporales relacionales en 30 perfiles

- Se creó un catálogo interno de marcadores temporales relacionales adicionales por idioma y se conectó a la extracción de señales temporales.
- La cobertura de extracción se prueba con dos formas explícitas por cada uno de los 30 perfiles (60 casos sintéticos); los offsets y fragmentos continúan procediendo del snapshot.
- Se amplió el clasificador con términos adicionales conservadores. Los términos que no estén clasificados inequívocamente se mantienen como unresolved en lugar de forzar before/after.
- Commits: d526f3c, effe0a1, 56b215d, 85b093d.
- Pendiente: typecheck, build, suite completa y CI remota. No afirmar éxito hasta comprobarlo.
- Pruebas sintéticas originales; no son corpus humano ni evaluación gold. No aumenta el contador de COMPRENSIÓN-30 validada.
## 2026-12-02 — pruebas de clasificación temporal posterior en los 30 idiomas

- Se agregaron 30 escenarios sintéticos con eventos en ambas oraciones y un marcador explícito de posterioridad en la oración actual.
- La prueba verifica la relación `after`, su estado candidato y la vinculación al evento previo del texto, para los 30 perfiles.
- Commit: 36ea9b7.
- No se ha ejecutado la suite en este entorno; la consulta de estados de CI no devolvió estados. Mantener el resultado como pendiente hasta ejecutar npm test y revisar fallos.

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


## 2026-12-02 — rechazo de rangos nominales en colisión dentro de candidatos pronominales

- Se añadió una protección de integridad al adaptador de antecedentes: candidatos con IDs diferentes ya no pueden atribuirse la misma aparición textual exacta en el mismo hallazgo.
- La regla detecta una colisión de identidad en la evidencia de origen; no elige cuál identidad es correcta ni transforma el hallazgo en una resolución.
- Se incorporó un caso sintético original que reproduce la colisión. Commits: `3006548` (motor) y `c9a533b` (regresión).
- Pruebas locales y CI pendientes de ejecución/verificación.


## 2026-12-02 — controles de integridad en contexto pronominal de acontecimientos

- El consumidor de contexto de acontecimientos ahora no confía ciegamente en las referencias que recibe: vuelve a comprobar cardinalidad/estado, rol, evidencia de mención del mismo snapshot y coincidencia entre fragmento y forma nominal.
- La mención candidata debe preceder al pronombre en el texto. Esto es una condición estructural conservadora, no una prueba de antecedencia ni correferencia.
- Se añadieron regresiones sintéticas para estados incompatibles con el número de candidatos y evidencia/formas alteradas. Commits: `ef729a8` (motor), `abbdd3d` (pruebas). Validación automatizada pendiente.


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



## 2026-12-02 — corrección de integridad en contexto pronominal de acontecimientos

- Auditoría del módulo `narrative-pronoun-event-context.ts` encontró cinco secuencias de escape `\\n` escritas literalmente en el fuente. Se sustituyeron por saltos de línea reales para restaurar la sintaxis TypeScript.
- La suite ya contenía una regresión que espera el rechazo de enlaces evento-entidad duplicados, pero el módulo solo los acumulaba. Se añadió detección de duplicados usando evento, entidad y evidencia/rango de mención; además, `link.eventId` y `link.entityId` deben ser IDs canónicos.
- Commit de corrección: `d8630e375ee9d6eb3c62ac76dfd275481cec7207`. Los casos de prueba son sintéticos y originales. No se declara ejecución de pruebas ni CI verde hasta verificar el resultado remoto.



## 2026-12-02 — cierre de validación canónica de IDs de eventos

- Se detectó que el contexto pronominal aceptaba IDs de acontecimiento con espacios exteriores, aunque aplicaba la regla canónica a IDs de snapshot, referencias, enlaces y candidatos. Esto permitía un identificador formalmente no canónico en el índice `eventById`.
- Se incorporó `requireCanonicalId(event.id, "event.id")` y se alineó la regresión sintética preexistente con el mensaje de error esperado. Commits: motor `79112e08fc01e76fe7a99592ead4a743176aab9f`; prueba `a296b3973cd52f6c46b06479709009b9feb3bd00`.
- Los fixtures siguen siendo originales y sintéticos. La publicación no demuestra que la suite se haya ejecutado ni que la CI haya terminado correctamente.



## 2026-12-02 — auditoría de integridad de recurrencia pronominal

- Hallazgo: el contexto pronominal aceptaba informes de continuidad cuyo `documentCount` o `occurrenceCount` podía contradecir los registros reales. Tampoco exigía que `occurrence.documentId` coincidiera con `occurrence.evidence.documentId`, y algunos IDs y candidatos posteriores al pronombre no se verificaban suficientemente.
- Corrección: validación estructural de recuentos y documentos únicos; coherencia de documento/evidencia; IDs canónicos en recurrencias, referencias y candidatos; precedencia temporal textual del candidato respecto del pronombre; y coincidencia documental reforzada al adjuntar recurrencia.
- Pruebas nuevas con fixtures inventados para regresión. No son corpus humanos ni datos externos. Commits: `cb86fc59cb1a44b8ce511783c50cc3db75f4fd27`, `321cd4e30f03dfb306c29c912220835278d61b2a`, `0130f5ec08154d77aba009293ef89ec8f01fcc13`. No se declara ejecución ni aprobación CI.



## 2026-12-02 — colisión de identidades en una misma mención textual

- Auditoría: el enlazador podía emitir dos enlaces `candidate` cuando dos IDs de personaje diferentes reclamaban exactamente el mismo rango de texto. La coocurrencia no permite decidir cuál ID es correcto.
- Corrección: las reclamaciones de identidades distintas sobre el mismo rango se mantienen como enlaces `ambiguous`; los registros exactamente duplicados se rechazan. Se endureció también la forma canónica de IDs de acontecimiento y entidad.
- Pruebas de regresión con texto sintético creado para el proyecto; no representan anotaciones humanas ni datos externos. Commits: `0dfc23bc2c21a98457155159b4fe2baf6e9101a5`, `946652dbd55b9b86491841c00f429e3317c09ac9`, `1d413953d435b71bb9c9cffb5fa8e68c96792c64`. No se declara ejecución ni aprobación CI.



## 2026-12-02 — evitar candidatos pronominales sin apoyo co-localizado

- Hallazgo: el contexto de evento podía devolver estado `candidate` aun cuando el único candidato pronominal no coincidía con ninguna identidad de personaje enlazada al acontecimiento. La presencia del pronombre dentro de una oración-evento no aporta evidencia de que ese candidato participe en ella.
- Corrección: el estado pasa a `ambiguous` si la intersección entre candidatos y entidades enlazadas está vacía. Se mantiene `resolutionStatus: not-confirmed`, `semanticRole: not-assessed` y la lista de candidatos original. Se documentó expresamente la limitación y se añadió un caso de regresión sintético.
- Commits: `4213733d5afe9a24cd1abc2bbe185524039e48d9`, `74c33086807716ce6be84e007d0f8672f0902996`. Sin ejecución de pruebas ni CI confirmado.



## 2026-12-02 — discrepancia de identidad en referencias de diálogo

- Auditoría del puente entre pronombres y turnos de diálogo: se calculaba `participantCandidateMatch`, pero el estado podía seguir siendo `candidate` aunque el participante no coincidiera con ningún candidato antecedente. Esto hacía que el resultado pareciera respaldar una asociación que los propios IDs contradecían.
- Corrección: `candidate` ahora exige coincidencia única de participante/candidato, un solo turno contenedor, turno no ambiguo y un único candidato antecedente. Si falta coincidencia, el resultado es `ambiguous`; los candidatos no se sustituyen y la resolución permanece `not-confirmed`.
- Prueba sintética actualizada. Commits: `3e506557dd9b7b2729a1aab94bce1421f658927b`, `322d63b5e9b3ab2ae6eb54e43f7aa4af59004299`. No hay ejecución de pruebas ni CI confirmado.



## 2026-12-02 — normalización estricta de IDs en puente de diálogo

- La auditoría encontró que el puente validaba que IDs de turnos y participantes fueran strings no vacíos, pero no rechazaba espacios exteriores. Esto permitía que `ana` y ` ana` fueran tratados como entidades diferentes, creando discrepancias silenciosas entre módulos.
- Se incorporó `requireCanonicalId` para IDs de turno, hablante, destinatario, hallazgo pronominal y candidatos. No se normalizan silenciosamente los IDs: se rechazan para conservar integridad referencial. Se añadió prueba sintética para los cinco campos.
- Commits: `ba40b1022129d37aa54b77823db14fc425cc2c9c`, `93a7173c46949c0bbfbbbb1461546c565af3abad`. No se ejecutaron pruebas ni se confirmó CI.



## 2026-12-02 — límites Unicode seguros en evidencias de diálogo

- Auditoría de offsets: `validEvidence` comprobaba límites enteros y coincidencia exacta con `String.slice`, pero no impedía que `start` o `end` cortaran un par sustituto UTF-16. Un rango de media unidad de un carácter suplementario no representa un límite de carácter válido.
- Corrección: se detecta si cada límite cae entre un sustituto alto y uno bajo; en tal caso la evidencia se rechaza. Se incorporó una prueba sintética con emoji para cubrir el límite de cierre.
- Commits: `0c8723cde37945d217aac20d981001b98420fab9`, `4f5edaefa9bbcb5cb9331b66c99d4a6b6b69df86`. Sin ejecución de pruebas ni CI confirmado.



## 2026-12-02 — validación de identidad del snapshot en puente pronominal-diálogo

- La auditoría detectó que el puente comprobaba que las evidencias coincidieran con los campos del snapshot, pero no validaba la forma canónica de `projectId`/`documentId` ni el dominio numérico de `revision`.
- Corrección: IDs canónicos no vacíos, sin espacios exteriores y de hasta 256 unidades; revisión como entero seguro no negativo. Se agregaron casos sintéticos para espacios exteriores, valores negativos, fraccionarios y fuera del rango seguro.
- Commits: `a16eb5feb408f3cabe8e4ea0f3dc559573d1e433`, `fc112e942354b6a33b5c9f6205389b94e1e82000`. Pruebas no ejecutadas; CI no confirmado.



## 2026-12-02 — validación de revisión y límites Unicode en contexto de acontecimientos

- Auditoría de `narrative-pronoun-event-context.ts`: la validación de evidencias ya protegía los límites UTF-16 frente a cortes de pares sustitutos, pero el snapshot no rechazaba revisiones negativas, fraccionarias o fuera del rango entero seguro.
- Se añadió la validación de `snapshot.revision` y se documentaron regresiones sintéticas para los tres casos inválidos y para límites Unicode partidos. La prueba Unicode protege una garantía ya existente.
- Commits: `d871ee3a07ae3ce9f7c1103f38afae5c6865259a`, `8e5d4ba3b93749cfbeaa34920c56935d37cb6013`. Sin ejecución local ni CI confirmado.



## 2026-12-02 — integridad de offsets y fragmentos en contexto de continuidad pronominal

- La revisión detectó que el contexto de continuidad comprobaba que las evidencias tuvieran offsets enteros y fragmentos no vacíos, pero no que la longitud UTF-16 del fragmento coincidiera con el intervalo declarado. Tampoco validaba de forma completa el rango y el texto de `pronounEvidence`.
- Corrección: validación de revisión/rango/fragmento pronominal, coincidencia NFC y minúsculas con el pronombre, y `excerpt.length === end - start` para pronombre, mención candidata y aparición recurrente. Se agregaron pruebas sintéticas para los tres puntos de entrada.
- Commits: `e99c442a4f69fc64846c87ef4fdcdb24ec252b29`, `e120714b21d7c30bfe9281d17b70e501ca506404`. No se ejecutaron pruebas ni se confirmó CI.



## 2026-12-02 — endurecimiento de identidad y revisión del snapshot pronominal

- Se cerró una inconsistencia en `narrative-pronoun-antecedent-adapter.ts`: `snapshot.projectId` y `snapshot.documentId` solo exigían texto no vacío, a diferencia de los demás identificadores canónicos. Se sustituyó esa comprobación por `requireCanonicalId`.
- Se agregaron casos de regresión para `revision` negativa, fraccionaria y fuera del rango de enteros seguros. La revisión del adaptador mantiene el principio de no confirmar correferencia ni seleccionar candidatos ambiguos.
- Commits: `3971f51eb79d26f906dd1919e429cb0a8b3dd827`, `eb279ce2ae8d15697d238ebebd35bbc6e353a3012`. Pruebas no ejecutadas; CI no confirmado.



## 2026-12-02 — validación Unicode de menciones en enlaces evento-entidad

- La auditoría del enlace por coocurrencia detectó que los offsets de menciones podían dividir un par sustituto UTF-16 dentro de la oración. También se exigió que los IDs de proyecto y documento de la evidencia no contengan espacios exteriores ni excedan 256 unidades.
- El enlace continúa siendo solo `co-occurs-in-sentence`: no asigna agente/paciente ni confirma identidad o correferencia. Se añadieron regresiones sintéticas para offsets Unicode inválidos y metadatos no canónicos.
- Commits: `8ca2b95aba60e1793781baafdda54fd4d56f8492`, `c30aee3c75169f8806be2b822ab2a69627a2467f`, `ea423c7098aa203a0e45dc591c5ab42618d22930`. Pruebas no ejecutadas; CI no confirmado.



## 2026-12-02 — validación estricta de evidencia temporal

- La auditoría de `narrative-temporal-relation-candidates.ts` encontró que la vista de oraciones aceptaba evidencias sin validar la longitud exacta de fragmento, revisión documental y coherencia de snapshot. Se añadió validación común para IDs canónicos, revisión segura, offsets, fragmentos y rechazo de límites Unicode que dividen pares sustitutos.
- Se exige que las oraciones del informe pertenezcan al mismo proyecto/documento/revisión. Se añadieron pruebas sintéticas de evidencia truncada, revisión negativa y límite Unicode inválido. No se cambia la política conservadora: marcadores múltiples, diálogo citado y negación no se elevan a hechos confirmados.
- Commits: `343088c2ee9dc99b6e7d443182b8db9dcb7bfd0b`, `2eeceb902380edf9c7fddd6e764c598a0a524fcf`, `5c27fce5973651220954ac81987d49a80d12d146`. Pruebas no ejecutadas; CI no confirmado.



## 2026-12-02 — integridad de identidad en análisis narrativo inicial

- La auditoría de `narrative-signal-analysis.ts` detectó que el snapshot aceptaba IDs con espacios exteriores y el `requestId` no aplicaba una regla canónica. Ahora los tres identificadores se validan de forma estricta, sin normalizarlos silenciosamente, y se limita su longitud a 256 unidades.
- Se redujeron búsquedas repetidas del catálogo temporal dentro de cada oración: la lista de coincidencias se calcula una vez y se conserva la selección de coincidencias máximas para evitar señales redundantes de subfrases.
- Se añadieron regresiones con entradas sintéticas. Este cambio refuerza integridad y eficiencia; no amplía por sí solo la comprensión lingüística. Commits: `26cdb05536933038495cd900f058a84c39042a33`, `3f3fbeae8afcaa12cfc64ae7fbbb26f39eacdfa9`. Pruebas no ejecutadas; CI no confirmado.



## 2026-12-02 — primera capa de condicionalidad para los 30 idiomas

- Se amplió el análisis narrativo con una categoría de señal `conditional` y el estado de interpretación `hypothetical`. Se añadieron marcadores explícitos iniciales para inglés, chino, español, francés, alemán, ruso, japonés, portugués, italiano, árabe, coreano, neerlandés, hindi, bengalí, urdu, turco, polaco, sueco, persa, indonesio, vietnamita, griego, hebreo, ucraniano, rumano, checo, tailandés, danés, noruego y tamil.
- Política conservadora: si se detecta un marcador, los candidatos de predicado de esa oración quedan hipotéticos; no se confirma su ocurrencia. La implementación aún no delimita subordinadas ni maneja morfología, alcance de negación o condicionales contrafácticos complejos. Los marcadores son un léxico de arranque, no validación lingüística exhaustiva.
- Se añadieron pruebas sintéticas iterativas para los 30 perfiles y una regresión en español. Commits: `7158ce492fa0328ee093ba653642dd913d005649`, `84df824acd8075190d6233ee9481cb158c9333f6`. Pruebas no ejecutadas; CI no confirmado.



## 2026-12-02 — interpretación modal explícita

- Se incorporó una segunda dimensión de no-afirmación: posibilidad e incertidumbre. El catálogo `NARRATIVE_MODALITY_MARKERS` define formas iniciales por cada uno de los 30 idiomas; `modality` se conserva como señal trazable y los candidatos exponen `modalitySignals` y estado `modal`.
- La precedencia es deliberadamente conservadora: si hay marcador condicional y modal en la misma oración, la interpretación queda `hypothetical`; si solo hay marcador modal, queda `modal`. En ambos casos el predicado no se presenta como hecho confirmado.
- Se añadieron pruebas sintéticas para todos los idiomas y para la precedencia. No se interpreta el alcance modal, no se separan sentidos de posibilidad/capacidad/permiso/cortesía y los marcadores pueden producir falsos positivos en usos no modales. Commits: motor `a0bbcdc71d4753c0003e6dad5544ae1fa5825d40`; pruebas `97b5917b29585ebbd8f004570c794f6abacc5504`. Ejecución de pruebas pendiente; CI no confirmado.



## 2026-12-02 — señales de interrogación en los 30 idiomas

- El motor ahora registra una señal `interrogative` respaldada por el signo final `?`, `؟` o `？`, y asigna `question` a los candidatos de predicado de esa oración. Se amplió el segmentador para reconocer el signo de ancho completo utilizado, entre otros, en chino y japonés.
- La regla evita tratar automáticamente una pregunta como un acontecimiento afirmado. Orden de precedencia: condicional > modalidad > interrogación > controles de negación/ambigüedad. Pruebas sintéticas recorren los 30 idiomas y cubren la precedencia.
- Alcance deliberadamente limitado: puntuación explícita, no comprensión de interrogativas indirectas, retóricas, presuposiciones o preguntas sin signo. Commits: `8e8e3e3afa463b8ea2c36af8d35113e441c195d0`, `7402106058d653aa8b29b7171229af09b2f34b70`. Pruebas no ejecutadas; CI no confirmado.



## 2026-12-02 — las relaciones temporales respetan el estatus del evento

- La capa temporal ya no puede elevar a relación candidata una pareja donde el evento anterior o el actual no sea afirmativo. Los estados hipotético, modal, interrogativo y ambiguo fuerzan `status: ambiguous`; se conserva el marcador temporal y su etiqueta tentativa, pero no se afirma que los eventos ocurrieron.
- Se añadieron seis escenarios sintéticos para probar hipótesis/modalidad/pregunta en ambos extremos de la relación, más un caso afirmativo de control. Esta mejora conecta las capas COMPRENSIÓN-30: interpretación de oración y razonamiento temporal.
- La regla no resuelve alcance sintáctico, cronología absoluta ni causalidad. Commits `71c0331bdfc1c9d4011f800c1c7bfbb89fdb3c74` y `144ee09e260029110234cc10802281a0d9ec46a9`. Ejecución de pruebas pendiente; CI no confirmado.

## 2026-12-02 — ambigüedad del acontecimiento de referencia

- La selección del acontecimiento anterior más cercano sigue siendo una heurística local. Si el texto contiene más de un acontecimiento previo, el módulo registra la relación con el antecedente más cercano como referencia provisional y la marca ambigua. No afirma que el marcador se refiera necesariamente a ese antecedente.
- Prueba sintética añadida para dos antecedentes previos y un evento posterior. No resuelve referencias entre capítulos, recuerdos, líneas temporales múltiples ni relaciones discursivas de largo alcance. Commits `7fdf80047da2172181d0c35e5b3355bf7ac92e76` y `9382839f7aacb76f90f79622a3084bb03d1f9993`. Ejecución de pruebas pendiente; CI no confirmado.

## 2026-12-02 — señales temporales sin anclaje de acontecimiento

- Se corrigió una omisión de observabilidad: las señales temporales de oraciones sin evento candidato se descartaban del recuento de no resueltas. Ahora incrementan `unresolvedCueCount`, sin crear relaciones ni asociarlas artificialmente al evento previo.
- Se agregó una regresión sintética para una frase temporal contextual («Later, in the evening.») sin predicado de acción detectado. Esto separa la detección de un marcador de la existencia de una relación temporal interpretable. Commits `7f3ae02d7ed438794b062fc38d4ad3c09d847524` y `080e5974307dc8a2d2a0ca07cca1a21066181e6d`. Ejecución de pruebas pendiente; CI no confirmado.

## 2026-12-02 — observabilidad diferenciada de relaciones temporales ambiguas

- El informe ahora expone `ambiguousRelationCount` aparte de `unresolvedCueCount`. El primer contador informa cuántas relaciones tentativas fueron emitidas pero permanecen ambiguas por diálogo citado, varios marcadores, negación, eventos no afirmativos o antecedentes competidores. El segundo conserva el recuento de señales temporales sin una relación interpretable.
- Se añadieron aserciones sintéticas para comprobar que un marcador no resuelto con antecedente puede producir una relación ambigua, mientras que un marcador sin evento ancla no produce relación ambigua. Commits `fc1502eec636d806578afa9d0439060dfab4f944` y `fe762ce1983a029dd53af4ee46e4145901e83533`. Ejecución de pruebas pendiente; CI no confirmado.

## 2026-12-02 — contrato de evidencia de oración en el análisis temporal

- Se eliminó la validación parcial de la evidencia de oración y se reutilizó `validEvidence`, que verifica IDs canónicos, revisión, offsets, correspondencia exacta entre longitud y fragmento, y límites Unicode. La validación ocurre antes de relacionar eventos, evitando aceptar snapshots cuyas oraciones tengan offsets incompatibles con su texto.
- Pruebas sintéticas nuevas: rechazo de `projectId` con espacios exteriores y de un `end` que no corresponde a la longitud del fragmento. Commits `d7150e456d4a24f059cbf08478c0e53d4ac2a619` y `2b17f76aaf183cda2f248c6cb05d8ef6661fdb17`. Ejecución de pruebas pendiente; CI no confirmado.

## 2026-12-02 — orden documental verificable en relaciones temporales

- Se detectó que la lógica de antecedentes temporales compara `sentenceIndex`, mientras que los acontecimientos también llevan offsets de origen. Para impedir que un informe inconsistente haga que ambas referencias discrepen, se añadió una validación de orden creciente de `evidence.start` al recorrer oraciones por índice.
- La comprobación permite huecos entre oraciones y no presupone que sus offsets sean contiguos. Se agregó una prueba sintética de offsets retrocedidos. Commits `e35bea482373f636d3fd256040b548f8236d87bf` y `d76358d0ed146bd1dd2329ecee7874cc190f6546`. Ejecución de pruebas pendiente; CI no confirmado.

## 2026-12-02 — integridad de límites entre oraciones para relaciones temporales

- Se detectó un segundo caso de inconsistencia documental: dos oraciones podían tener offsets iniciales ordenados y aun así compartir parte de su evidencia. La validación ahora requiere que `next.start >= previous.end`, además de mantener el orden por índice. No exige contigüidad, por lo que los espacios y separadores permanecen permitidos.
- Se añadió prueba sintética de rechazo de spans solapados. Commits `324e2dd143d6abca2ab59c9fd6a4417b87655e60` y `26bc991af83825db0dc66e234cd68544f9bb5302`. Ejecución de pruebas pendiente; CI no confirmado.

## 2026-12-02 — aislamiento por idioma del clasificador temporal

- Se corrigió una debilidad de `classifyCue`: consultaba un conjunto combinado de marcadores de los idiomas y podía asignar una relación por coincidencia léxica ajena al idioma del documento. Ahora recibe `report.language`, filtra por `NARRATIVE_RELATION_TEMPORAL_MARKERS[language]` y limita la simultaneidad a `NARRATIVE_SIMULTANEOUS_MARKERS[language]`.
- La clasificación sigue siendo conservadora: coincidencias ausentes o con varias orientaciones se mantienen como `unresolved`; la forma española `después` conserva su tratamiento ambiguo. Se añadió regresión sintética con informe inglés etiquetado como español. Commits: `11c6838e7d028b29f9fa1416fc73aef271b9be20`, `8b59309e771615332213c5256fb948ed6fdc3448`. No se afirma ejecución de pruebas.

## 2026-12-02 — marcadores de secuencia explícita para los 30 perfiles

- Se identificaron formas temporales presentes en los catálogos lingüísticos que no tenían categoría en `CUES`. Se incorporaron marcadores de secuencia no direccional para los perfiles correspondientes, evitando atribuirles `before` o `after` cuando la forma solo expresa continuación u orden narrativo.
- Se incorporó una prueba sintética parametrizada con un caso por cada uno de los 30 idiomas. Se exige una relación `sequence-unspecified` con estado candidato. Los ejemplos son originales y sintéticos. La ejecución de pruebas queda pendiente; no se declara validación humana.
- Commits: `e76b6d9c0e240e6e45f2b04c7c6629992479a53a`, `3b80ba8af050c3eadbda234f42dd0bbbdb36e8d8`, `599846865c3b825a9ca7206121c4e48cbb20b86d`.

## 2026-12-02 — asignación direccional de marcadores temporales por idioma

- Auditoría de `NARRATIVE_RELATION_TEMPORAL_MARKERS` frente a `CUES` detectó marcadores que el analizador sí extraía, pero que la capa relacional no podía clasificar como anterioridad o posterioridad. Se amplió el inventario de `after` y `before` con formas localizadas que ya figuran en los perfiles lingüísticos.
- Se mantuvo la política conservadora: el marcador debe estar en el catálogo del idioma del informe; si aparece en varias categorías o su dirección no es inequívoca, el resultado sigue siendo `unresolved`. Se agregaron casos sintéticos para portugués, griego, danés, noruego, inglés y español.
- Commits: `237f7328ea29f66799d245a9de25db25a64a0363`, `fef829055882224f1b8715124c5c85466f255dde`, `f91c4da25258fe2bc7b5546d3c41d4983ab6ca1c`, `d8cff15d623a605c58d0e3133271da5bde26dd6d`. Ejecución de pruebas pendiente; no se declara validación humana.

## 2026-12-02 — cierre del cableado de clasificación temporal por idioma

- La revisión de la ruta de ejecución reveló una discrepancia entre la firma de `classifyCue(value, language)` y su invocación: faltaba el segundo argumento. Esto podía impedir la compilación estricta o dejar incompleta la nueva restricción por idioma. La llamada ahora entrega `report.language`.
- Se añadió una prueba de regresión que mezcla un marcador inglés con un informe español y exige abstención. Commits: `162da51251a5f67e33fbfa641c190a5f76d2afa2` y `fb8c56edcfe2d9505e0fa41fe1c54b2d98d173ec`. No se afirma que la suite se haya ejecutado.

## 2026-12-02 — corrección de la ruta de simultaneidad

- Se comparó la lista de términos que la extracción considera temporal (`temporal + simultaneidad + direccionales`) con la puerta de entrada del clasificador. La puerta solo admitía los direccionales, por lo que rechazaba los marcadores simultáneos válidos aunque ya estuvieran extraídos y catalogados por idioma.
- La clasificación ahora admite explícitamente el catálogo simultáneo del idioma; no se amplía la clasificación con términos de otros idiomas. Se añadieron tres casos sintéticos (inglés, español y portugués) para evitar la regresión. Commits: `530867576ee76457a74bf3a2832394d220cedf68` y `f68c297c4db3244a590092a2b25b15d2f41914c5`. Ejecución pendiente.

## 2026-12-02 — cobertura de extracción simultánea en 30 perfiles

- Se agregó una prueba sintética con un marcador simultáneo por perfil lingüístico. La aserción comprueba que cada forma configurada aparece en `report.signals` como señal `temporal`; no presupone que la extracción léxica por sí sola comprenda el alcance, el evento paralelo o la cronología.
- La validación de relaciones simultáneas con acontecimientos reales sintéticos en todos los perfiles sigue pendiente. Commit `81862f3123d684d2db95dab0cb3dd6272e425c14`. Pruebas no ejecutadas.

## 2026-12-02 — abstención ante simultaneidad fuera de idioma o en diálogo

- Se añadieron pruebas negativas para evitar que un marcador de simultaneidad de otro perfil lingüístico o una expresión dentro de diálogo citado se interpreten como cronología narrativa. El motor ya aplica el filtro por idioma y la detección de diálogo; las pruebas fijan ambos comportamientos como contrato.
- Commit `bf5c2dd35f47bc042523e420a8768f538e417e8f`. Ejecución de suite pendiente; no se afirma validación humana.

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

- No se ejecutaron tests, typecheck ni build en este entorno; no hay CI confirmada.

- Commits publicados en esta tanda: linker `70e4a6851e382ce7e58e9cb12fa616df92ae0b80`; regresiones `5e0ce0905facbe75f13ceffa9c6f976264cf4089`; documentación `d2a0b2847da90ece9d73ffec0cbc54d394ed4ec8`; estado `392f89fdc0575f0b98c6861f1c5f9243aa615c49` y cierre de bitácora `286887607f39808643a40334116f97948a2162f8`.


## Procedencia completa de la concordancia

La auditoría encontró que `EventFrameParticipantConcordance.annotationOrigins` copiaba únicamente las procedencias del puente evento-participante y omitía `frame.annotationOrigin`. Eso podía hacer que una concordancia pareciera íntegramente humana aunque el marco fuera sintético. Ahora cada resultado reúne las procedencias del puente y del marco; los contadores sintético/humano se calculan sobre ambas fuentes. Se añadieron tres regresiones sintéticas para ambas direcciones de mezcla y para el caso íntegramente humano. Esta corrección mejora la trazabilidad de procedencia, no valida el contenido lingüístico de las anotaciones.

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
- Commit de código: `c20fdca311ee7e29f25f588e726ed5ad4f8aab02`; actualización del estado: `9a9854b05a463108b448ce15737891aa6b85f37d`.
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


## 2026-12-02 — CI PASS de Carpeta 3

Ejecución **Area 3 Literary Analysis Quality** #46851874572, commit probado `1d19dff9d5ac506ccfa55ab5ee036d7cbf8a00dc`: TypeScript PASS, build PASS, **2.210 pruebas PASS / 0 FAIL**. URL: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46851874572

Correcciones finales de la ronda: unmatched frame participant IDs ahora excluye participantes ya emparejados; el puente evento-entidad/dependencias valida metadatos de snapshot opcionales cuando están presentes; el puente epistemológico admite reportes de trayectoria 0.1.0 y 0.2.0 y conserva la validación de IDs/evidencias de checkpoints. Las pruebas cubren además fixtures de 30 códigos lingüísticos, pero siguen siendo sintéticas donde así se declara.

No interpretar el PASS como validación lingüística real. Queda pendiente la evaluación humana/corpus real por idioma, con métricas de calidad y separación estricta entre datos sintéticos y humanos.


## 2026-12-02 — endurecimiento del criterio global de evaluación de 30 idiomas

- Auditoría del evaluador `multilingual-interpretation-evaluation.ts`: el estado global `complete` admitía que 29 idiomas estuvieran `not-evaluated`, siempre que al menos uno tuviera gold adjudicado. Eso podía presentar una evaluación parcial como completa.
- Corregido: `complete` ahora exige que los 30 idiomas objetivo tengan estado `measured` (cobertura de unidades revisadas/adjudicadas); si falta cualquiera, el estado es `partial`. Si ninguno tiene gold revisado, sigue `not-evaluated`.
- Añadidas regresiones: un único idioma evaluado no completa el total; un conjunto exhaustivamente revisado de los 30 idiomas sí puede alcanzar `complete` (incluidos negativos adjudicados sin positivos). La prueba usa fixtures sintéticos y no se presenta como corpus real.
- Commits: lógica `d489d163896da861c7e313baed263aafecfd0ac6`; regresiones `8a753368247095128d16b003f18486fca60f2112`, `d19de9b9ab5d4249262cc8b96f847d53421a845c`.
- CI posterior: workflows de Área 3 disparados por los commits de cambio aún en cola al documentar; no se declara PASS hasta inspeccionar ejecución del HEAD más reciente.
- Próximo paso: usar corpus original con derechos/privacidad verificados y adjudicación humana independiente por idioma/variante/fenómeno; no rellenar la cobertura con traducciones de semillas compartidas ni fixtures.


## 2026-12-02 — cobertura positiva sintética de formas verbales en 30 códigos

Se añadió un fixture positivo por cada idioma en `tests/multilingual-verbal-form-candidates.test.mjs`; cada uno comprueba detección de una forma superficial concreta y exactitud de offsets UTF-16. La prueba no afirma que se haya identificado el predicado ni que se cubra toda la morfología del idioma.

CI **Area 3 Literary Analysis Quality** #46852345379, SHA `6c033bb6a830e4585cd09e2b22c33035aa9bb58b`: TypeScript PASS, build PASS, **2.211/2.211 tests PASS, 0 FAIL**. https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46852345379

Mantener los 30 idiomas como cobertura de smoke test, no como idiomas validados. La evaluación real sigue pendiente de corpus autorizado, gold doblemente revisado y métricas por idioma/fenómeno.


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


## 2026-12-02 — identificadores sin colisiones en parejas de pistas proposicionales

- El auditor de coocurrencia negación–modalidad construía `pairId` concatenando tres identificadores con `:`. Como los identificadores admiten ese carácter, dos tuplas distintas podían producir la misma cadena.
- Se sustituyó la concatenación por serialización de tupla con `JSON.stringify([propositionId, negationLinkId, modalityLinkId])`, que conserva los límites de cada componente.
- Se añadió una regresión que usa un `propositionId` con separador y comprueba unicidad y recuperación de los tres componentes.
- Commits: implementación `1147d714a2e1e45f095b085384a8776ecfe2cf47`; prueba `1fddb856d68042af787d41d2a7622989b41e221b`.
- La modificación está en la rama del PR #88. La suite local/remota para estos commits aún no se ha observado; no se declara validación hasta comprobar CI.


## 2026-12-02 — indexación de menciones por oración para escalar enlaces evento-entidad

- El enlazador recorría todas las menciones por cada acontecimiento, aunque la mención ya había sido validada y asignada a una oración de origen. Esto producía comparaciones innecesarias entre oraciones no relacionadas.
- Se conserva el índice de oración de cada mención validada y se agrupan las menciones por ese índice. Cada acontecimiento consulta únicamente el grupo de su propia oración.
- Se mantiene la verificación exacta de evidencia, la ambigüedad de identidades solapadas y el estado semántico `not-assessed`; no se cambia la regla de coocurrencia ni se asignan roles.
- Se añadió una regresión con 250 candidatos de acontecimiento y una mención situada en otra oración, verificando que no se creen enlaces cruzados.
- Commits: optimización `2aaffe74e5538f43451fa1f33b4a9c874275a193`; prueba `891a16c85527a9f501faa646fdd2670861e985a0`.
- La validación CI de la nueva tanda queda pendiente de resultado remoto.


## 2026-12-02 — validación de contrato de informes de continuidad de identidad

- El constructor de continuidad ya no consume silenciosamente cualquier objeto con forma aproximada de informe: exige la versión conocida del informe de revisión interdocumental y sus contadores.
- Recalcula el número de decisiones `same-entity`, `different-entities` y `undetermined` desde los enlaces recibidos, y rechaza contadores ausentes, no enteros o inconsistentes.
- Se actualizaron los fixtures para construir informes con versión y contadores correctos y se añadieron regresiones para versiones incompatibles y dos formas de contadores alterados.
- La validación no autentica revisores ni convierte las decisiones humanas declaradas en verdad objetiva; solo garantiza consistencia estructural del contrato consumido.
- Commits: implementación `389e651c7f6f54234f510e3acade37750f0dfa76`; pruebas `5ad0046d51bc18eafb7a1899edd53c3642698680`.
- CI de la nueva tanda pendiente; no se declara ejecución local ni remota de la suite.


## 2026-12-02 — integridad de procedencia en la fusión de contexto pronominal

- Se endureció `narrative-pronoun-context-fusion.ts`: las señales de continuidad, evento y diálogo ya no pueden introducir candidatos que no existan en la referencia pronominal original.
- Se comprueba que cada informe contextual conserve el conjunto completo de candidatos de la referencia; una omisión no puede convertir silenciosamente un candidato en inexistente.
- Las menciones co-localizadas deben pertenecer también a los candidatos declarados por el evento, y un participante marcado como coincidencia debe pertenecer a la lista de candidatos del diálogo.
- Se añadieron regresiones adversariales para inyección de IDs ajenos, omisión de candidatos y discrepancia de participante.
- La fusión sigue sin resolver correferencia: la convergencia contextual no prueba identidad, y todas las salidas continúan en `not-confirmed`.
- Commits: implementación `3008287f0f1bd6dc24f4f19a72c6544627925b2c`; pruebas `9630f391fe6dbc12f5ddaccf29ed875696c03b6b`, `544b120f0b1d245a909e359aeeaf6cc8388c33de`.
- Ejecución de tests y CI de esta tanda pendientes de confirmación.


## 2026-12-02 — aislamiento de procedencia en contexto descriptivo pronominal

- Se corrigió `narrative-pronoun-descriptive-context.ts`: la evidencia de perfil histórico asociada a una mención descriptiva debe pertenecer al mismo proyecto que el snapshot donde aparece la mención y el pronombre.
- Antes se validaban los campos y offsets estructurales del perfil, pero se aceptaba un `projectId` ajeno. Ahora se rechaza esa mezcla de procedencias.
- Se añadió una regresión adversarial que inyecta evidencia de perfil de otro proyecto y verifica el rechazo.
- La corrección no afirma que el perfil histórico haya sido autenticado contra su documento de origen: ese documento puede no formar parte de los snapshots suministrados. La relación descriptiva sigue siendo contexto candidato, no correferencia confirmada.
- Commits: implementación `dd04f9449c4c54be1dd3c2817b19f2184c366a84`; prueba `f0a518dda02d67e1beff08a4b2748903c1614fa7`.
- Ejecución local y CI remota de esta tanda pendientes de confirmación.


## 2026-12-02 — indexación y límite de expansión del contexto descriptivo pronominal

- Se eliminó el filtrado completo de todas las menciones descriptivas para cada pronombre. Las menciones se ordenan una vez por posición textual y cada pronombre localiza el prefijo anterior mediante búsqueda binaria.
- El informe ahora mantiene un orden textual determinista aunque el productor entregue las menciones desordenadas.
- Se añadió un límite explícito de 250.000 enlaces de contexto expandidos para impedir que una combinación grande de referencias pronominales y descripciones produzca informes desmesurados.
- Se añadieron regresiones para el orden textual y el límite de expansión.
- La mejora conserva la semántica existente: se exponen todas las menciones descriptivas anteriores dentro del mismo snapshot, sin afirmar que sean antecedentes válidos ni que compartan referente. El límite restringe el tamaño de salida, no la ambigüedad lingüística.
- Commits: optimización `f7b91bf43a15e724cbf0407436097c2f28fef3c0`; pruebas `c2d7032bc3295e6881698cda10782f8aeec4d36b`, `52af19e5d4fbf3166a6e7a8f411efc7b3b3f0419`.
- Ejecución local y CI remota pendientes de confirmación.

- Ajuste adicional: el desempate de menciones con los mismos offsets usa comparación ordinal de IDs, no reglas regionales de `localeCompare`, para mantener el orden reproducible entre entornos.
- Commit de determinismo: `ffde4685008da70524940d34ebeabe2ef9c74982`.


## 2026-12-02 — validación escalable de rangos de antecedentes pronominales

- El adaptador comprobaba cada aparición candidata contra todas las anteriores para detectar rangos solapados. Con miles de candidatos para un pronombre, ese control podía crecer cuadráticamente.
- Se sustituyó por una validación de intervalos ordenados: conserva los candidatos en su orden original, ordena una lista auxiliar de rangos y detecta solapamientos en una pasada.
- Se añadió una regresión para garantizar que el orden de candidatos no cambie y que los rangos solapados sigan siendo rechazados.
- No se añade compatibilidad gramatical inferida: género, número, persona y función sintáctica siguen sin evaluarse hasta disponer de anotaciones morfológicas explícitas y reglas revisadas por idioma.
- Commits: implementación `b631af9d1a7ba33c8098b4f14be08e18e30ac57b`; prueba `476bf113d1faf1c81cc9b0345aa7023d866fe219`.
- Ejecución local y CI remota pendientes de confirmación.


## 2026-12-02 — límite agregado de candidatos de antecedentes pronominales

- El adaptador ya limitaba a 5.000 los candidatos por referencia y a 5.000 las referencias por respuesta, pero esos dos límites permitían una carga teórica de hasta 25 millones de candidatos.
- Se añadió un preconteo de candidatos antes de adaptar hallazgos y un máximo agregado de 100.000 candidatos por respuesta. Se rechaza la expansión antes de construir parcialmente el informe.
- La comprobación no reordena ni filtra candidatos y no modifica su interpretación lingüística; es un límite de seguridad de recursos del contrato.
- Se añadió una regresión con 21 hallazgos de 5.000 posiciones de candidato para comprobar el rechazo agregado.
- Commits: implementación `6a2e2f8395fad9ab775cb1988ed1befccf020eeb`; prueba `6e581d3c616271070bc62fb481599d5dd06bdfa7`.
- Ejecución local y CI remota pendientes de confirmación.


## 2026-12-02 — barrido eficiente de solapamientos entre menciones de entidades

- Se sustituyó la comparación por pares de todas las menciones (O(n²)) en `narrative-event-entity-linking.ts` por un barrido de intervalos ordenados por inicio y fin.
- El barrido conserva la regla anterior: dos menciones de entidades distintas que se solapan se marcan como conflicto; los intervalos adyacentes, bajo semántica de rangos semiabiertos, no se consideran solapados.
- Los registros ya marcados se retiran del conjunto activo, evitando volver a recorrerlos en cada comparación. La salida continúa señalando como ambiguos todos los enlaces afectados y no asigna roles semánticos.
- Se añadieron regresiones para solapamientos anidados/encadenados y para rangos adyacentes.
- Commits: implementación `8ee9ad70b5afe023efa7b6b2fed0926b6bdf6686`; pruebas `d8835d863cdfe34e040b8723b8ffc89dcd22e40c`.
- Ejecución local y CI remota pendientes de confirmación.


## 2026-12-02 — reutilización segura de participantes en eventos coocurrentes

- Se corrigió multilingual-event-participant-bridge.ts: una relación explícita de participante ya no se consume globalmente al enlazar el primer evento.
- Una misma mención y relación de dependencia pueden respaldar asociaciones candidatas con varios eventos coocurrentes del mismo snapshot. Cada asociación sigue marcada como same-sentence-cooccurrence y no se interpreta como participación semántica confirmada.
- Se mantiene el rechazo conservador cuando más de una relación de dependencia coincide con la misma entidad y el mismo span: no se elige arbitrariamente un participante.
- El índice de relaciones de dependencia no emparejadas ahora indica si una relación no fue utilizada por ningún evento, no si ya fue reutilizada por otro evento.
- Se añadieron regresiones para reutilización en dos eventos y para conservar la ambigüedad ante dos relaciones coincidentes.
- Commits: implementación ae4a7543ca9a8cd3b00af9ab2b2f727b918588cd; pruebas 86ba65436f812ed1d0e1d24297f39de3845796c5.
- Pruebas locales no ejecutadas; CI remota pendiente de verificación.


## 2026-12-02 — indexación de uniones exactas evento-participante

- El puente evento-participante comparaba cada enlace evento-entidad contra toda la lista de relaciones de dependencia. Se reemplazó el doble recorrido por un índice de relaciones construido una vez con la identidad completa de entidad y evidencia (proyecto, documento, revisión, offsets y excerpt).
- El lookup conserva la regla conservadora: solo una coincidencia exacta produce enlace; cero coincidencias queda sin emparejar y varias coincidencias siguen ambiguas. La misma relación puede respaldar eventos distintos sin ser consumida globalmente.
- Se añadió una regresión con 400 menciones/relaciones distintas para comprobar que no hay cruces entre entidades y que todos los enlaces se conservan.
- La mejora optimiza el emparejamiento estructural; no añade análisis gramatical, semántico ni validación lingüística.
- Commits: implementación cb8c7ed05741a4bac3da20e3abded9041606458f; prueba 9d798688ee2fa6ffa00ae5abec5b485dc3481018.
- Pruebas locales no ejecutadas; CI remota pendiente de confirmación.


## 2026-12-02 — reanudación de auditoría de prioridad y evidencia en HEAD f8fefbf9

- Se releyó el estado del PR #88 y la directriz de prioridad de Área 3. El HEAD actual de la rama es `f8fefbf9f53e9b096d46b7bfc23853912e28332c`; el PR sigue abierto, en borrador y sin integrar.
- La revisión de `docs/REGISTRO_OPERATIVO_97_VARIANTES_ADQUISICION_REAL.md`, `docs/REGISTRO_OPERATIVO_RECEPCION_30_IDIOMAS.md` y `docs/PLAN_OPERATIVO_ADQUISICION_CORPUS_PROPIO_30_IDIOMAS.md` confirma que las 97 variantes siguen en `NOT_REQUESTED`: 0 creadores identificados, 0 encargos acreditados, 0 originales recibidos, 0 derechos revisados, 0 hashes verificados y 0 paquetes READY_OFFLINE. El mínimo operativo documentado es 291 documentos originales, todavía 0 recibidos.
- Por la directriz vigente, la Fase B de interpretación profunda no puede declararse habilitada mientras la Puerta A de adquisición siga abierta. Los módulos de candidatos verbales, marcos, dependencias y continuidad narrativa son infraestructura de análisis/anotación; sus fixtures sintéticos no sustituyen corpus originales ni gold humano.
- La última ejecución de CI de Área 3 que se inspeccionó (workflow `46868073350`, HEAD `c0ee1b8f87689e59eb6d026c28b6dbb4b6deb51c`) aprobó 2.282/2.282 pruebas. Ese SHA es anterior al HEAD actual, por lo que no se atribuye ese resultado a `f8fefbf9`. No se encontraron ejecuciones de workflow asociadas exactamente al HEAD actual durante esta auditoría; su validación queda pendiente.
- La carpeta 3 no modifica Área 1/2 ni declara que ha adquirido corpus. El siguiente bloqueo operativo está fuera de esta carpeta: designar responsables de encargos, localizar creadores por variante, formalizar derechos y recibir originales en custodia privada mediante el intake de Área 1. Área 3 podrá verificar los DTO/evidencias resultantes cuando existan.
- No se cambia ningún estado de idioma o variante. Puerta A: ABIERTA; Fase B: BLOQUEADA. Esta entrada registra auditoría y límites, no implementación lingüística nueva.


## 2026-12-02 — reducción de recorridos del inventario verbal superficial

- Se optimizó `multilingual-verbal-form-candidates.ts`: en lugar de recorrer el documento una vez por cada forma del inventario, ahora se agrupan las formas por clase (cópula, auxiliar, verbo léxico) y se realiza un barrido regex por clase.
- La búsqueda usa lookahead para conservar coincidencias que comienzan en posiciones solapadas; mantiene la comprobación de límites de palabra para escrituras segmentadas por espacios y la búsqueda de subcadenas declarada para zh/ja/th.
- Se sustituyeron copias del prefijo/sufijo completo por lectura puntual de puntos de código Unicode al comprobar límites, evitando trabajo cuadrático accidental en documentos largos con muchas coincidencias.
- Se añadieron regresiones para formas en mayúsculas con evidencia exacta y para texto largo sin coincidencias.
- Commits: agrupación de barridos `17d95ca52dafaaf1da7eba2e2a755e4b6a3f94c4`; pruebas `6c84e727af298eee4ce83ee4afb668d9cfa50fb6`; límites Unicode `f14a6cdaf869474a141198a21c86e003a3cee604`.
- No se ejecutaron pruebas locales en esta sesión; la CI del nuevo HEAD queda pendiente. La optimización no amplía el inventario, no reconoce flexión productiva ni convierte coincidencias superficiales en predicados. La cobertura de comprensión y el gold humano siguen sin acreditarse.

- Se añadió además una regresión con letras suplementarias Unicode (pares sustitutos UTF-16) a ambos lados de una forma candidata; solo se admite la coincidencia delimitada correctamente. Commit de prueba: `57bc47953d2013c96c32507d1a8dc891a0fbc986`.

## 2026-12-02 — E2E de preservación del corpus DATA-30 a través de Áreas 1→2→3

- Reauditoría de los contratos upstream actuales: Área 1 expone el modelo canónico v1.0.0; Área 2 mantiene el adaptador de modelo canónico v1.0.0. En main, DATA-30 declara 1.940 escritos originales asistidos por IA, veinte por cada uno de 97 tags (600 base y 1.340 regionales). El registro marca explícitamente humanAuthored=false, goldStatus=not-gold y gateEffect=none.
- Se añadió tests/integration/areas-1-2-3.corpus-preservation.integration.test.mjs. Lee los shards declarados por el registro, selecciona un texto real del proyecto por cada código base y recorre bytes UTF-8 → lector/segmentador/modelo canónico de Área 1 → adaptador canónico de Área 2 → resolver de snapshots de Área 3.
- La regresión exige reconstrucción exacta, cero unidades UTF-16 sin cubrir, identidad documental/revisión conservada, código base correcto y texto literal idéntico después del recorrido. También verifica que la procedencia de cada fixture siga clasificada como asistida por IA y no gold.
- No se ejecutaron pruebas localmente. La CI del nuevo test queda pendiente para el HEAD actualizado; no se atribuye aprobación anticipada.
- Límite: la integración cubre un documento por código base (30/30), no todos los documentos ni las 67 variantes regionales a través de Área 3. El snapshot actual de Área 3 solo conserva el código base, no el tag BCP 47. TXT UTF-8 e idioma suministrado no prueban detección automática ni cobertura de otros formatos/codificaciones.
- Estado de puertas sin cambios: Puerta A ABIERTA y Fase B BLOQUEADA. Los escritos del proyecto son útiles para pruebas de integración, pero no son corpus humano gold ni sustituyen procedencia/revisión independientes.
- Commits: prueba 680577e166f0b7d8ee78d34fcc413ec726d99ffb; documentación de consumo 2a05c7aadee3b8853e079345f34ee005673f75d0.
## 2026-12-02 — auditoría exhaustiva de tags DATA-30 y límite de variantes regionales

- Se amplió la prueba `tests/integration/areas-1-2-3.corpus-preservation.integration.test.mjs` para recorrer los 15 shards del registro DATA-30 y auditar los 1.940 documentos: IDs únicos, 97 tags, 20 escritos por tag, 600 documentos base, 1.340 regionales, procedencia, clasificación no-gold, ausencia declarada de contenido de terceros, escritura y dirección.
- La regresión exige que los 67 tags regionales sigan siendo distintos de los 30 códigos base; el selector de fixtures de integración solo admite `variantTag === baseLanguage`. No permite etiquetar silenciosamente una muestra regional como si fuera base.
- Se confirmó el límite del contrato: el modelo canónico v1.0.0 no declara idioma/tag; el adaptador de Área 2 recibe un `language` base aportado por quien llama; el `DocumentSnapshot` de Área 3 solo expone `language`. No se inventa `languageTag` ni se infiere desde script o texto. El paso regional requiere un campo explícito y versionado en el DTO productor/adaptador, fuera del alcance de modificación de esta carpeta.
- Documentación de límite actualizada en `docs/VALIDACION_CONSUMO_SNAPSHOT_30_IDIOMAS.md`. Commits: prueba `2112d15df8e18bb1410308addbf5feda58c5f0c3`; documento `06cb3927b2b4e1c65a5fc00b15d7ff5624eac604`.
- La prueba no se ejecutó localmente. CI de este HEAD pendiente. Puerta A ABIERTA; Fase B BLOQUEADA.
### Conciliación de DATA-30 con el registro objetivo 30/97

- La regresión de inventario ahora lee también `2/data/source-corpus-intake/target-registry.json`: exige 97 tags objetivo únicos, igualdad exacta entre tags objetivo y tags del corpus, y correspondencia de cada `variantTag` con el `baseLanguage` autorizado para ese tag. Se verificó que el registro está presente también en la rama del PR.
- Commit de prueba: `59a80fc1ca23795e1a86a11fa1c76f14c962c382`; registro documental: `74c3a40c223bf0c4b4d1bbc300ff8ab0d1fdff48`. La suite no se ejecutó localmente; CI del HEAD final pendiente.
## 2026-12-03 — precisión del escáner de formas con prefijos compartidos

- Se auditó el regex agrupado del escáner verbal y se precisó su contrato: el lookahead conserva inicios solapados en posiciones diferentes; para alternativas que comienzan en el mismo índice, el orden por longitud emite la forma más larga. La documentación previa del comentario no distinguía esos dos casos.
- Se añadieron pruebas con `es/estar` y `fue/fueron` para confirmar selección de la forma más larga y preservación de formas adyacentes; otra prueba china exige dos coincidencias `去` en offsets consecutivos dentro de `去去学校`.
- No se amplió el inventario ni se afirma análisis morfológico: sigue siendo selección de superficie y no predicado. Commits: `851822a4c09a0c04f6e710dd4fef14d408e43305`, `2b1505bc8a975b6194c2ba0d713f4af2407b2edc`, documentación `342bd563160ebb3ea8dd61447598058b62b6fd99`.
- Pruebas no ejecutadas localmente; CI pendiente. Puerta A ABIERTA; Fase B BLOQUEADA.
## 2026-12-03 — límite explícito de acumulación del escáner verbal

- Se añadió `MAX_VERBAL_FORM_CANDIDATES = 100_000` al escáner de formas verbales. Cada barrido recibe el presupuesto restante y falla con `RangeError` al excederlo, antes de continuar acumulando resultados densos. El límite de entrada de 2.000.000 unidades UTF-16 se mantiene.
- Se añadió una regresión de estrés con 100.001 apariciones contiguas del candidato chino `去`; exige fallo explícito y evita truncar resultados silenciosamente. El umbral es protección de recursos, no una medida de calidad lingüística.
- Commits: implementación `b2b57b8eba6d585bab1790b7bd702ee6f23f1f16`; prueba `1c5ab00f722149a42ab38da734505a205935b44c`; documentación `2e3d15a5178955e193271dee200e51588509b216`. No se ejecutó localmente; CI pendiente.
## 2026-12-03 — acotación de evidencia contextual del escáner verbal

- Se encontró un riesgo de memoria que no quedaba cubierto por el máximo de 100.000 candidatos: muchas coincidencias podían copiar repetidamente una oración enorme en `contextEvidence`.
- Cada fragmento contextual queda ahora limitado a 512 unidades UTF-16. `contextEvidenceTruncated` informa si se recortó el contexto; `evidence` conserva la forma exacta sin recortes. Los límites del fragmento se ajustan para no dividir pares sustitutos Unicode.
- Se añadieron regresiones con 20.000 candidatos en texto chino sin puntuación y con pares sustitutos alrededor de una coincidencia inglesa. Se verifica tamaño máximo, inclusión de la evidencia, reconstrucción literal y límites Unicode.
- Commits: implementación `a992328fbb707bf24877e95f990b2377225b2d9e`; pruebas `476de5efd6187936f1af6998ec20ca920626112f`; documentación `2d967667635a3a65c0d446e75779440792c74fbb`. CI pendiente; no se declaran pruebas ejecutadas.
- Revisión adicional del recorte: se corrigió el ajuste de fronteras UTF-16 para que evitar un par sustituto partido nunca amplíe el contexto por encima de 512 unidades. Las fronteras se desplazan hacia dentro y se vuelve a verificar el máximo. Commit correctivo `1fc6f9a27f68870e656b18561bba0e40a75e7128`; aclaración documental `596a3398bf1c66c3659a0478948fe9276d7e3047`.

## 2026-12-03 — regresión de homografía nominal/verbal sin promoción a predicado

- Se contrastaron dos usos de la misma forma inglesa `saw`: sustantivo en «The saw is sharp» y verbo en «I saw it yesterday».
- Ambos permanecen como coincidencias del inventario `lexical-verb` con estado `surface-form-candidate-not-predicate`. La clase del inventario no se presenta como función gramatical contextual y no se incorpora una heurística que desambigüe sin evidencia.
- Se añadió una regresión sintética que verifica ambos contextos y la literalidad de sus spans UTF-16. La documentación explicita que esto prueba abstención del detector, no desambiguación lingüística ni cobertura multilingüe.
- No se ejecutaron pruebas localmente. CI del nuevo HEAD pendiente; Puerta A ABIERTA y Fase B BLOQUEADA.


## 2026-12-03 — segundo contraste de homografía para abstención contextual

- Se añadió `can` en «The can is empty» y «I can swim»: las dos coincidencias permanecen como candidatas `auxiliary` y ninguna se promueve a predicado.
- Se conserva evidencia literal UTF-16 en ambos contextos. La prueba no incorpora reglas de desambiguación ni extrapola el resultado a otros idiomas.
- Se actualizó la documentación para describir la suite sin mantener un recuento de pruebas obsoleto.
- No se ejecutaron pruebas localmente; CI del HEAD final pendiente. Puerta A ABIERTA; Fase B BLOQUEADA.


## 2026-12-03 — corrección de asignación base para variantes noruegas

- La auditoría cruzada de los 157 textos redactados con el catálogo objetivo 30/97 encontró cuatro registros regionales (`nb`, `nb-NO`, `nn`, `nn-NO`) cuyo campo `language` contenía `nb`/`nn`, aunque el catálogo Área 3 los agrupa bajo el idioma base `no`. Los tags de variante estaban bien conservados; el campo base no.
- Se corrigieron los cuatro registros para mantener `variantTag` exacto y asignar `language: "no"`. Se endureció la regresión para consultar el mapa oficial `TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE`, en lugar de inferir el idioma base por el prefijo textual del tag.
- Se corrigió la documentación que afirmaba que `nb` y `nn` eran códigos base propios en este catálogo. La corrección alinea los fixtures con el contrato 30 idiomas / 97 variantes; no valida dialectos ni convierte estos textos asistidos en corpus humano.
- Resultado de la auditoría estática previa a la corrección: 157 documentos, 157 IDs únicos, 97/97 tags presentes, pero solo 65/67 tags regionales estaban correctamente contados como regionales por el campo base; los dos tags sin guion `nb` y `nn` habían quedado falsamente clasificados como idiomas base. Tras la corrección esperada: 90 documentos base (3 por idioma) y 67 documentos regionales (1 por variante).
- Pruebas no ejecutadas en esta sesión; CI del nuevo HEAD pendiente. Puerta A ABIERTA; Fase B BLOQUEADA.


## 2026-12-03 — endurecimiento de la regresión regional completa

- La revisión posterior a la corrección noruega detectó que el bloque de pruebas de `regional-expansion-47.jsonl` todavía infería el idioma base con `variantTag.split("-")[0]`. Esa regla vuelve a fallar para `nb` y `nn`, aunque el bloque de 20 variantes ya consulta el catálogo oficial.
- Se sustituyó también esa inferencia en el bloque de 47 variantes por `TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE`, evitando una regresión futura del mismo defecto. Se añadió además una aserción explícita de autoría asistida en el bloque regional de 20 textos.
- No se cambiaron datos en esta tanda. La corrección afecta a la calidad de la prueba y mantiene separadas las etiquetas regionales de la clasificación por idioma base.
- Pruebas no ejecutadas; CI del nuevo HEAD pendiente. Puerta A ABIERTA; Fase B BLOQUEADA.


## 2026-12-03 — regresión transversal de los cuatro conjuntos de textos

- La auditoría conjunta de `corpus.jsonl`, `expansion-60.jsonl`, `regional-expansion-20.jsonl` y `regional-expansion-47.jsonl` confirmó 157 registros, 157 IDs únicos, 30 idiomas base con tres textos cada uno, 67 tags regionales distintos y presencia de los 97 tags del catálogo.
- Se añadió una prueba transversal que verifica esos invariantes en conjunto: unicidad global de IDs, recuento 90/67, tres textos por idioma base, exactamente un fixture por tag regional, correspondencia con el catálogo oficial, y que ningún registro se promocione a corpus real ni se atribuya a terceros o a traducción de otra semilla.
- La prueba complementa, no reemplaza, las pruebas individuales de cada conjunto. Los textos siguen siendo material redactado y no revisado; este control no demuestra autenticidad dialectal, adquisición real ni comprensión lingüística.
- Pruebas no ejecutadas localmente; CI del nuevo HEAD pendiente. Puerta A ABIERTA; Fase B BLOQUEADA.


## 2026-12-03 — aislamiento inmutable de listas en el adaptador de evidencia

- La revisión del adaptador JSONL de Área 1 detectó que `Object.freeze` sobre cada registro no protegía las listas anidadas `scripts`, `goldBaseLanguages` y `goldReviewerReferences`: el adaptador conservaba las referencias del objeto productor.
- Se corrigió el mapeo para copiar y congelar esas listas cuando son arrays. Los valores malformados no se normalizan ni se convierten en evidencia válida; continúan disponibles para el rechazo del readiness.
- Se añadió una regresión que modifica las listas originales tras adaptar el lote y comprueba que el DTO consumido permanece estable y que sus listas no admiten mutación.
- No se alteran estados de derechos, privacidad, gold, origen ni adquisición. Pruebas no ejecutadas localmente; CI del nuevo HEAD pendiente. Puerta A ABIERTA; Fase B BLOQUEADA.


## 2026-12-03 — aislamiento del alcance de manifiestos y contenedores de salida

- Se amplió la regresión de inmutabilidad del adaptador para cubrir el otro límite de confianza: el mapa de 30 idiomas y sus listas de tags se copian desde el manifiesto, y las colecciones de salida quedan congeladas.
- La prueba muta los arrays de manifiesto después de adaptar el lote y verifica que el alcance consumido por Área 3 no cambia; también comprueba que no se pueden alterar el mapa, sus listas ni la colección de registros devuelta.
- Esto cierra las referencias mutables retenidas en el adaptador para las estructuras de arrays/objetos de este DTO. No autentica los manifiestos ni verifica hashes/archivos: eso sigue siendo responsabilidad del productor y de la auditoría de bytes.
- Pruebas no ejecutadas localmente; CI del nuevo HEAD pendiente. Puerta A ABIERTA; Fase B BLOQUEADA.


## 2026-12-03 — regresión de rechazo de evidencia anidada malformada

- Se verificó el contrato entre adaptador y readiness con listas anidadas que contienen tipos y valores inválidos. El adaptador las copia y congela sin corregirlas ni descartarlas; el evaluador posterior debe rechazarlas con motivos específicos de escritura, idioma base y revisores gold.
- La prueba comprueba el flujo completo: el DTO malformado no se convierte en evidencia válida por el mapeo tipado, y el registro aporta cero documentos aceptados.
- No se añadió verificación criptográfica en Área 3: el contrato vigente reserva la apertura de originales y la comprobación de bytes al productor/inspección independiente, sin duplicar RUNTIME/DATA ni alterar otras áreas.
- Pruebas no ejecutadas localmente; CI del nuevo HEAD pendiente. Puerta A ABIERTA; Fase B BLOQUEADA.


## 2026-12-03 — coherencia de idioma y variante en admisión lingüística

- Se detectó que el evaluador de admisión verificaba el responseId y la unanimidad de las revisiones, pero no contrastaba el idioma/tag de cada revisión con el registro que se pretende admitir.
- Se añadió el bloqueo `review-language-or-variant-mismatch` cuando cualquier revisión válida del lote declara otro idioma base o variante. La comprobación se aplica incluso cuando las dos revisiones coinciden entre sí.
- Se añadieron regresiones para el desajuste de idioma y de variante; ambos casos deben permanecer bloqueados y nunca marcarse como admitidos.
- Esta validación no autentica las identidades, los bytes ni el consentimiento: sigue evaluando declaraciones estructuradas. Pruebas no ejecutadas localmente; CI del nuevo HEAD pendiente. Puerta A ABIERTA; Fase B BLOQUEADA.


## 2026-12-03 — validación calendárica estricta de marcas UTC

- Se detectó que `Date.parse` acepta y normaliza algunas fechas imposibles, como el 30 de febrero, aunque el formato ISO aparente sea correcto.
- Los evaluadores de revisión lingüística y autorización ahora comparan la serialización UTC parseada con sus componentes originales normalizados solo en precisión fraccionaria. Fechas imposibles, horas fuera de rango y días inexistentes quedan rechazados.
- Se añadieron regresiones para fechas de autorización y revisión no válidas. Se mantienen las formas UTC existentes y no se aceptan offsets locales.
- Pruebas no ejecutadas localmente; CI del nuevo HEAD pendiente. Puerta A ABIERTA; Fase B BLOQUEADA.


## 2026-12-03 — orden temporal e independencia de autorización

- La auditoría conjunta de revisión lingüística y admisión detectó que una autorización podía preceder o coincidir con las revisiones, y que una adjudicación podía aparecer antes de las revisiones primarias. Se añadió orden temporal estricto: la adjudicación debe ser posterior a ambas revisiones y la autorización posterior a todas las revisiones incluidas.
- Se simplificó la comprobación de independencia de la autoridad: debe ser distinta del autor, de los dos revisores y del adjudicador cuando exista. Se elimina una condición redundante basada en el contador de revisores.
- Se añadieron regresiones para marcas temporales anteriores e iguales. Los evaluadores siguen siendo puertas de decisión declarativa; no escriben un ledger, no autentican personas y nunca marcan por sí mismos un documento como admitido.
- Se documentó el flujo y sus límites en docs/VALIDACION_REVISION_Y_ADMISION_MULTILINGUE.md.
- Pruebas no ejecutadas localmente; CI del nuevo HEAD pendiente. Puerta A ABIERTA; Fase B BLOQUEADA.


## 2026-12-03 — progreso explícito del escáner verbal con lookahead

- Auditoría del núcleo COMPRENSIÓN-30 detectó que RegExp.exec con una expresión global de lookahead de longitud cero deja lastIndex en la misma posición. El bucle de scanOccurrences podía no terminar al encontrar la primera forma verbal.
- Se corrigió el avance explícito en un punto de código Unicode por iteración, preservando los inicios solapados y evitando avanzar al interior de un par sustituto UTF-16.
- Se reforzó la regresión de chino para comprobar dos formas contiguas y el mismo caso precedido por un carácter suplementario.
- La corrección elimina un bloqueo de ejecución del detector; no amplía su léxico ni convierte coincidencias superficiales en predicados.
- Pruebas no ejecutadas en el proyecto; CI del nuevo HEAD pendiente. Puerta A ABIERTA; Fase B BLOQUEADA.


## 2026-12-03 — solapamientos encadenados de menciones de entidad

- La auditoría del barrido de intervalos detectó que, al hallar el primer conflicto, el algoritmo retiraba del conjunto activo las menciones ya marcadas y omitía insertar la mención actual. En una cadena A–B–C, donde B solapa con A y C pero A y C no se solapan, C podía quedar falsamente como enlace candidato.
- Se corrigió el barrido para conservar todos los intervalos activos hasta su expiración y marcar las menciones no resueltas una sola vez. La detección mantiene coste acotado por el número de menciones, sin comparar todos los pares.
- Nueva regresión: A [0,10], B [5,14], C [11,20]; los extremos no se solapan, pero las tres menciones deben quedar ambiguas por la cadena que forma B.
- La corrección solo afecta a conflictos de rangos de menciones; no infiere correferencia, identidad ni roles semánticos.
- Pruebas no ejecutadas en el proyecto; CI del nuevo HEAD pendiente. Puerta A ABIERTA; Fase B BLOQUEADA.


## 2026-12-03 — indexación de marcadores temporales narrativos

- Se agruparon las señales temporales por oración en una sola pasada, evitando volver a filtrar la lista global para cada marcador.
- Se cachea por oración la lista de acontecimientos anteriores y su lista inmutable de IDs candidatos. Varios marcadores de la misma oración comparten esa evidencia local, sin cambiar la regla conservadora que los deja unresolved.
- Se sustituyó el plegado de mayúsculas dependiente de la configuración regional del entorno por `toLowerCase()` después de normalización NFC, para que la clasificación de marcadores no cambie según el locale del servidor.
- La regresión de marcadores competidores verifica que ambos resultados siguen ambiguos y comparten una lista de referencias congelada.
- Pruebas del proyecto no ejecutadas; CI del nuevo HEAD pendiente. Puerta A ABIERTA; Fase B BLOQUEADA.


## 2026-12-03 — extracción literal y barrido lineal de marcadores narrativos

- `findTerms` ahora escapa cada entrada del léxico antes de compilar la expresión regular. Así los términos se interpretan como texto literal y no como sintaxis accidental de regex.
- La eliminación de marcadores temporales contenidos dejó de comparar cada coincidencia con todas las demás. Como `findTerms` ya ordena por inicio ascendente y longitud descendente, se usa un máximo de fin y el inicio más temprano para detectar contención estricta en un barrido lineal.
- Se añadieron regresiones para el marcador chino anidado `与此同时`/`同时` (solo se conserva la forma más larga) y 300 ocurrencias temporales inglesas con offsets literales.
- Pruebas del proyecto no ejecutadas; CI del nuevo HEAD pendiente. Puerta A ABIERTA; Fase B BLOQUEADA.


## 2026-12-03 — orden determinista del inventario verbal independiente del locale

- La auditoría detectó dos desempates con `localeCompare` en el escáner verbal: el orden de alternativas de igual longitud y el orden de clases cuando varias etiquetas comparten el mismo span podían depender del locale del entorno.
- Se sustituyeron por comparación ordinal explícita de cadenas. La prioridad de mayor longitud y el orden primario por offsets permanecen sin cambios.
- Esto elimina una fuente de variación entre servidores; no modifica el inventario, no añade reglas lingüísticas y no convierte candidatos superficiales en predicados.
- Commit de implementación: `2a6afbae8c86c5d114caa981d883b22419973830`. Pruebas y CI aún pendientes de ejecución/confirmación; no se declara validación.


## 2026-12-03 — orden estable en auditoría de operadores y puente verbal

- La revisión de los informes de alcance proposicional y alineación verbal encontró desempates con `localeCompare`, que podían variar según la configuración regional del runtime.
- Se sustituyeron por comparadores ordinales explícitos en la ordenación final de parejas negación-modalidad y enlaces candidato-marco. Los criterios principales por posición textual se conservan.
- La salida queda más reproducible entre entornos; no se infiere alcance semántico ni se promueven coincidencias léxicas a predicados.
- Commits: operador `4c612b63139f2d37ee8811a610f0ad6ca94dcff7`; puente verbal `80e8afbaefe74ecc061232f70a506387b74eb6e7`. CI y pruebas del nuevo HEAD pendientes; no se declara validación.


## 2026-12-03 — orden canónico de identificadores sin enlace en puente verbal

- Los enlaces ya se ordenaban por posición y por identificadores, pero las listas de candidatos y anotaciones sin enlace conservaban el orden de entrada. Dos ejecuciones con las mismas evidencias y distinto orden de anotaciones podían producir informes estructuralmente distintos.
- Se ordenan ambas listas de identificadores con comparación ordinal explícita, sin alterar detección, alineación ni criterios lingüísticos.
- Se añade regresión que invierte el orden de anotaciones y exige listas de no enlazados idénticas y canónicas.
- La corrección mejora reproducibilidad del informe; no valida predicados ni aporta evidencia lingüística humana. Prueba añadida, pero no ejecutada; CI pendiente.


## 2026-12-03 — orden canónico de candidatos en fusión pronominal

- La fusión contextual preservaba el orden recibido por la lista upstream de candidatos. Como ese orden no tiene contrato de ranking, podía alterar la representación del informe entre entradas equivalentes.
- Se normaliza el orden de IDs de candidatos con comparación ordinal antes de construir las señales fusionadas. Las pertenencias a continuidad, eventos y diálogo siguen validándose contra el conjunto original, sin añadir ni eliminar candidatos.
- Se añade regresión que invierte simultáneamente el orden de candidatos de referencia y continuidad y exige resultados fusionados idénticos.
- Esto aporta reproducibilidad, no resuelve correferencia ni confirma identidades. Prueba añadida pero no ejecutada; CI pendiente.

## 2026-12-03 — orden canónico de hallazgos en fusión pronominal

- Se detectó que el informe conservaba el orden recibido de las referencias, aunque no existe contrato de ranking para esos hallazgos. La misma evidencia podía producir el mismo contenido en distinto orden según el upstream.
- La fusión ahora valida las referencias y procesa una copia ordenada ordinalmente por `findingId`; no muta las entradas ni cambia candidatos, señales o estados de resolución.
- Se añadió una prueba de regresión que permuta conjuntamente referencias e informes contextuales y exige informes idénticos, con orden canónico de hallazgos.
- Limitación: esto mejora reproducibilidad del informe; no resuelve correferencia ni confirma identidades. Las señales siguen dependiendo de anotaciones upstream.

## 2026-12-03 — desempate ordinal en enlaces de pistas proposicionales

- Se eliminó la dependencia de `localeCompare` en el orden final de enlaces proposicionales: los desempates usan comparación ordinal explícita de propositionId, kind y linkId, además del inicio y fin de evidencia.
- Se añadió una regresión que invierte el orden de alcances solapados y exige el mismo informe de combinaciones y conteos.
- Esto solo estabiliza la serialización; no convierte la coincidencia geométrica en alcance sintáctico o semántico.

## 2026-12-03 — orden reproducible en puentes de contexto pronominal

- Se canonicalizó el orden de referencias por `findingId` y de candidatos por `entityId` en los puentes pronominales de eventos y diálogo.
- Los identificadores de eventos y turnos asociados también se emiten en orden ordinal estable, sin depender del orden de llegada de los informes upstream.
- Se añadieron pruebas de permutación de referencias, candidatos, eventos y enlaces para comprobar informes idénticos.
- La normalización solo afecta al orden de salida: no cambia señales, no infiere roles y no confirma correferencia.



## 2026-12-03 — orden canónico de participantes en el puente verbal

- La auditoría detectó que el puente verbal copiaba los participantes de cada anotación en el orden recibido. Como el contrato no define ese orden como ranking, entradas equivalentes podían generar enlaces serializados distintos.
- Ahora se ordenan copias de los participantes por `participantId` antes de construir cada enlace; las anotaciones de entrada no se mutan y se mantienen intactos roles, estados y evidencias.
- Se añadió una regresión que invierte el orden de participantes, exige enlaces idénticos y comprueba que el array original permanece sin cambios.
- La modificación estabiliza la salida y no valida la corrección lingüística de los roles. Prueba añadida pero no ejecutada localmente; CI pendiente.



## 2026-12-03 — orden canónico en auditoría de marcos predicativos

- La auditoría de marcos predicativos conservaba el orden de llegada tanto de las anotaciones como de los participantes. Entradas equivalentes podían producir informes diferentes aunque los IDs, spans y etiquetas fueran idénticos.
- Ahora se ordenan copias de participantes por `participantId` y los hallazgos por `annotationId`; no se mutan las anotaciones recibidas ni se altera el conteo de roles.
- Se añadió una regresión que permuta anotaciones y participantes, compara los informes completos y verifica que los arrays de entrada mantienen su orden original.
- Es una mejora de reproducibilidad del auditor estructural, no una validación de que los roles asignados sean lingüísticamente correctos. Prueba añadida pero no ejecutada localmente; CI pendiente.



## 2026-12-03 — bloqueo de métricas con gold todavía pendiente

- La auditoría del evaluador detectó un caso de contaminación de métricas: una unidad podía estar marcada como analizada mientras su revisión gold seguía pendiente, y aun así aceptar predicciones. Al no existir gold adjudicado para esa unidad, las predicciones positivas podían contarse falsamente como falsos positivos.
- El evaluador ahora rechaza cualquier predicción asociada a una unidad cuyo `goldReviewStatus` no sea `adjudicated`, antes de acumular métricas. Las unidades pendientes sin predicciones siguen apareciendo como pendientes y no se puntúan.
- Se añadió una regresión que intenta puntuar una predicción contra gold pendiente y exige rechazo explícito.
- Esta protección evita métricas prematuras; no valida hashes, revisores ni calidad lingüística. Prueba añadida pero no ejecutada localmente; CI pendiente.



## 2026-12-03 — evaluación protegida frente a gold pendiente y locale del servidor

- Se cerró un error de validez: el evaluador ya no puntúa hallazgos contra unidades cuya revisión gold sigue pendiente, evitando convertir ausencia temporal de gold en falsos positivos.
- En la misma auditoría se eliminó `localeCompare` del orden final de métricas por idioma y fenómeno. El informe usa comparación ordinal explícita, por lo que el orden no depende del locale del servidor.
- Se añadieron regresiones para rechazar predicciones con gold pendiente y para exigir informes idénticos al permutar registros y unidades, además del orden ordinal esperado.
- Estas protecciones no autentican la revisión ni amplían la cobertura lingüística. Pruebas añadidas pero no ejecutadas localmente; CI pendiente.



## 2026-12-03 — vinculación de anotaciones gold con sus revisores adjudicadores

- La auditoría del evaluador detectó que una anotación gold podía declarar dos revisores distintos de los revisores adjudicadores declarados por su unidad. El evaluador aceptaba ambos conjuntos por separado y podía puntuar gold cuya atribución de revisión no correspondía a la unidad evaluada.
- Ahora cada anotación gold debe declarar exactamente el mismo conjunto de revisores que su unidad adjudicada; el orden de las referencias no afecta la comparación.
- Se actualizaron los fixtures para usar referencias coherentes y se añadieron regresiones para rechazar revisores ajenos y aceptar el mismo conjunto en orden invertido.
- Esta validación asegura consistencia entre declaraciones; no autentica identidades ni sustituye un ledger de revisión verificable. Pruebas añadidas pero no ejecutadas localmente; CI pendiente.

## 2026-12-03 — rechazo de referencias de revisor duplicadas

- La validación anterior comprobaba que cada unidad y anotación gold incluyera al menos dos revisores distintos, pero permitía repetir una misma referencia dentro del array (por ejemplo, `[A, A, B]`). Aunque el conjunto tenía dos miembros, la lista declarada no era una representación íntegra y limpia de las adjudicaciones.
- Ahora ambas listas exigen simultáneamente un mínimo de dos referencias distintas y unicidad de todos sus elementos. La comprobación de coincidencia entre gold y unidad se mantiene sin depender del orden.
- Se añadieron regresiones independientes para duplicados en la unidad y en la anotación gold.
- Las pruebas se añadieron al repositorio, pero no se ejecutaron en este entorno. Esta corrección refuerza la integridad de metadatos; no autentica revisores ni valida la calidad lingüística del gold.

## 2026-12-03 — rechazo de estados de predicción desconocidos

- Se detectó que la interfaz TypeScript limitaba `status` a cuatro valores, pero el evaluador no repetía esa validación en tiempo de ejecución. Un consumidor JavaScript o un dato externo malformado podía enviar otro literal; el hallazgo atravesaba la validación y no entraba en ninguna rama de conteo, desapareciendo silenciosamente del informe.
- El evaluador ahora acepta explícitamente solo `supported`, `candidate`, `ambiguous` e `insufficient-evidence`; cualquier otro estado se rechaza como predicción inválida.
- Se añadió una regresión que inyecta un estado desconocido y exige rechazo, en vez de permitir una omisión silenciosa.
- Prueba añadida pero no ejecutada localmente. La corrección valida el contrato de entrada; no prueba calidad semántica ni desempeño del sistema.

## 2026-12-03 — validación defensiva de entradas de anotación

- La auditoría detectó que los bucles de anotaciones gold y predicciones accedían a propiedades antes de comprobar que cada elemento fuera un objeto. Un `null` o valor primitivo podía provocar un error de acceso accidental en lugar del rechazo controlado del contrato.
- Ahora ambos recorridos verifican explícitamente la forma del elemento antes de leer sus campos y emiten errores de validación propios para gold y predicciones malformados.
- Se añadieron dos regresiones: entrada gold nula y predicción nula.
- Pruebas añadidas pero no ejecutadas localmente. Es una mejora de robustez de entrada, no una validación de interpretación lingüística.

## 2026-12-03 — límite explícito para unidades de evaluación

- El evaluador ya limitaba documentos y anotaciones, pero no el número de unidades. Una entrada podía contener una cantidad arbitraria de unidades y forzar recorrido, almacenamiento y agregación sin respetar los límites de tamaño del contrato.
- Se añadió `MAX_MULTILINGUAL_EVALUATION_UNITS = 500_000` y el rechazo ocurre en la validación inicial, antes de iterar las unidades.
- Se añadió una regresión con una lista por encima del límite.
- La prueba está añadida, no ejecutada localmente; la protección limita el tamaño de entrada y no acredita calidad lingüística.

## 2026-12-03 — validación de tipo en hashes del manifiesto

- La revisión del readiness detectó que las expresiones regulares de SHA-256 recibían directamente valores externos. En JavaScript, un valor no textual como `Symbol` puede lanzar una excepción al coercionarse, interrumpiendo el informe completo en vez de marcar el registro como inválido.
- Se centralizó la comprobación en `validHash`, que exige primero un string y después valida el formato hexadecimal de 64 caracteres. Se aplica tanto a la validación individual como a las comprobaciones de duplicados entre idiomas y documentos.
- Se añadió una regresión con `Symbol`, número, `null` y objeto como digest.
- La prueba está añadida pero no ejecutada localmente. Esta protección mejora la robustez del manifiesto; no verifica que los hashes declarados correspondan a archivos reales.

## 2026-12-03 — límite de tamaño en el adaptador JSONL de Área 1

- El readiness rechazaba manifiestos con más de 30.000 registros, pero el adaptador de lotes JSONL construía primero una copia de todos los documentos. Un lote excesivo podía consumir memoria y trabajo antes de llegar al límite downstream.
- Se añadió `MAX_AREA1_CORPUS_JSONL_BATCH_DOCUMENTS = 30_000` y la comprobación ocurre antes del `map` que materializa los registros.
- Se añadió una regresión que entrega un lote sobredimensionado y exige rechazo temprano.
- Prueba añadida, no ejecutada localmente. El límite alinea la entrada del adaptador con el readiness; no valida la autenticidad del corpus.

## 2026-12-03 — tolerancia a metadatos malformados durante agrupación

- La auditoría del readiness encontró que el agrupador compartido `unique` ordenaba valores sin filtrar tipos inesperados. Un `Symbol` en un campo de partición podía lanzar una excepción al ejecutar `sort`, antes de que el informe terminara de registrar el motivo `partition-invalid`.
- Ahora el agrupador solo ordena valores de tipo string; la validación del registro conserva la responsabilidad de rechazar el metadato inválido.
- Se añadió una regresión con una partición `Symbol` dentro de un grupo de documentos compartidos.
- Prueba añadida, no ejecutada localmente. El cambio mejora el manejo de manifiestos malformados y no autentica evidencia externa.



## 2026-12-03 — bloqueo explícito de abstenciones primarias

- La auditoría del flujo de revisión encontró un estado imposible: con dos roles primarios ya ocupados, una abstención devolvía `awaiting-second-review`, aunque el contrato no admite un tercer revisor primario ni permite adjudicar una abstención. El resultado sugería una continuación que la API no podía representar.
- Ahora la abstención primaria queda bloqueada con una razón explícita que exige una revisión sustitutiva. Si se adjunta un adjudicador, también se bloquea: la adjudicación solo resuelve desacuerdos entre decisiones primarias válidas.
- Se añadieron regresiones para ambos casos y se aclaró el protocolo en `docs/VALIDACION_REVISION_Y_ADMISION_MULTILINGUE.md`.
- Pruebas añadidas, no ejecutadas localmente. El cambio corrige el estado del flujo; no autentica revisores ni acredita calidad lingüística humana.


## 2026-12-03 — salida determinista del puente evento-participante

- La auditoría del puente `multilingual-event-participant-bridge` encontró ordenamientos dependientes de `localeCompare` y de la procedencia recibida en los arrays de entrada. Esto podía producir salidas distintas ante permutaciones equivalentes de los informes upstream.
- Se incorporó comparación ordinal explícita para ordenar los enlaces por `eventId` y `dependencyRelationId`; la procedencia combinada se deduplica y ordena de forma canónica.
- Se añadió una regresión que permuta eventos y dependencias y compara las salidas, además de verificar el orden de procedencias.
- La prueba se añadió al repositorio, pero no se afirma que se haya ejecutado localmente. La canonicalización mejora reproducibilidad; no valida los roles ni acredita comprensión lingüística humana.


## 2026-12-03 — canonicalización de puentes de evento y concordancia de marcos

- Se extendió la auditoría de determinismo a dos salidas conectadas: `multilingual-event-participant-bridge` y `multilingual-event-frame-concordance`.
- Ambos módulos usan comparación ordinal explícita para sus claves de orden, en vez de depender de la configuración regional del entorno. Las procedencias combinadas se deduplican y ordenan canónicamente.
- Se agregaron regresiones de permutación de entradas para comprobar que las concordancias y los enlaces resultantes conservan el mismo orden y la misma procedencia.
- Pruebas incorporadas, no ejecutadas localmente. Estas garantías mejoran reproducibilidad de informes; no demuestran que las anotaciones sintácticas o semánticas sean correctas.


## 2026-12-03 — orden canónico en auditoría de dependencias e integración proposicional

- La revisión de dos módulos adicionales detectó que los hallazgos de relaciones sintácticas y las proposiciones integradas conservaban el orden accidental de sus anotaciones de entrada.
- Se añadió orden ordinal explícito de hallazgos por `propositionId`, `participantId` y `relationId`; las proposiciones integradas ahora se ordenan por `propositionId`.
- Se añadieron pruebas de permutación que comparan los informes completos para las mismas anotaciones en distinto orden.
- Pruebas añadidas, no ejecutadas localmente. El cambio mejora reproducibilidad y no convierte las anotaciones explícitas en análisis lingüístico automático ni en evidencia humana validada.


## 2026-12-03 — exclusión conservadora de pistas modales ambiguas

- La auditoría de operadores trataba cualquier candidato modal como evidencia de modalidad para formar coocurrencias. En español, por ejemplo, `puede` puede pertenecer a posibilidad o permiso; elegir una categoría por orden de inventario podía generar una combinación engañosa con negación.
- Ahora solo se incluyen candidatos de categoría léxica única y sin marca de posible homógrafo no modal. Las pistas ambiguas siguen visibles en el enlazador para revisión, pero no se elevan a combinaciones de operadores.
- Se añadió una regresión para `Ana no puede venir` y se ajustaron fixtures de integración a una pista de obligación de categoría única.
- Pruebas añadidas/actualizadas, no ejecutadas localmente. La exclusión reduce falsos positivos de la auditoría superficial; no resuelve la interpretación contextual ni demuestra comprensión lingüística.


## 2026-12-03 — validación de metadatos no confiables en detectores léxicos

- La inspección paralela de los detectores de modalidad y negación encontró validaciones que llamaban `.trim()` antes de comprobar que los identificadores fueran cadenas, y comprobaciones de idioma con `in` que aceptaban nombres heredados de `Object.prototype`.
- Ambos detectores ahora validan el tipo de `projectId` y `documentId` antes de normalizarlos y comprueban los códigos de idioma con `Object.hasOwn`.
- Se añadieron regresiones para `null`, símbolos, números, objetos y nombres heredados como `toString`, `constructor` y `__proto__`.
- Pruebas añadidas, no ejecutadas localmente. La corrección evita excepciones accidentales y códigos de idioma falsamente aceptados en entradas runtime no confiables; no amplía la cobertura lingüística.


## 2026-12-03 — coherencia mínima entre alcance y proposición

- La auditoría de alcance narrativo validaba que las pistas se solaparan con el alcance, pero aceptaba un alcance completamente separado de la propia evidencia de la proposición si una pista coincidía con él.
- Ahora exige que el tramo de alcance tenga al menos intersección con la evidencia proposicional, además de pertenecer al mismo snapshot. Se conserva la distinción entre solapamiento y contención completa: el informe sigue indicando explícitamente si el alcance contiene toda la proposición.
- Se añadió una regresión que presenta una pista dentro de un alcance separado de la proposición y exige rechazo.
- Prueba añadida, no ejecutada localmente. Esta regla mejora coherencia de anotación; no interpreta automáticamente el alcance sintáctico o semántico.


## 2026-12-03 — validación runtime del idioma en auditoría de alcance narrativo

- La auditoría confiaba en el tipo estático de `DocumentSnapshot.language` y aceptaba cualquier cadena si coincidía con el idioma de la anotación. En objetos recibidos en runtime podían entrar nombres heredados como `constructor`, `toString` o `__proto__`, además de códigos desconocidos.
- Se añadió una allowlist explícita de los 30 idiomas base y `und`; el snapshot se rechaza antes de procesar anotaciones si el idioma no pertenece al contrato.
- Se añadió una regresión para los tres nombres heredados y un código desconocido.
- Prueba añadida, no ejecutada localmente. La allowlist valida el código declarado, no la calidad ni la autenticidad lingüística de la anotación.


## 2026-12-03 — límites Unicode en evidencias de alcance proposicional

- La auditoría comparaba offsets UTF-16 con el texto exacto, pero podía aceptar un inicio o final situado entre los dos sustitutos que representan un carácter suplementario (por ejemplo, un emoji). El fragmento resultante era una mitad aislada de un carácter.
- Se añadió una validación de límites para rechazar evidencias cuyo inicio o final divida un par sustituto UTF-16, manteniendo offsets compatibles con JavaScript.
- Se añadió una regresión que acepta el carácter completo y rechaza el fragmento que contiene solo uno de sus sustitutos.
- Prueba añadida, no ejecutada localmente. La comprobación protege la integridad de offsets y no aporta interpretación semántica.


## 2026-12-03 — orden reproducible y límites Unicode en enlaces de alcance

- La auditoría narrativa de alcance ordenaba documentos e identificadores con `localeCompare`, cuyo resultado puede depender de la configuración regional del entorno. Se sustituyó por comparación ordinal explícita y se añadió una regresión con identificadores no ASCII.
- El enlazador de candidatos proposicionales verificaba el fragmento exacto, pero no impedía que los offsets del alcance cortaran un par sustituto UTF-16. Ahora rechaza límites que dividen caracteres suplementarios, igual que la auditoría narrativa.
- Se añadió una regresión que acepta el alcance completo de un emoji y rechaza un alcance cuyo inicio cae dentro del carácter.
- Pruebas añadidas, no ejecutadas localmente. Estas defensas mejoran reproducibilidad e integridad de offsets; no validan por sí mismas la interpretación lingüística.

 
## 2026-12-03 — primera regla ejecutable de interpretación textual (español y portugués)

- Se añadió `multilingual-text-interpreter.ts`, una capa que recibe un `DocumentSnapshot` y produce hallazgos interpretativos con evidencia exacta de oración, negador y predicado.
- Primera operación semántica implementada: para español y portugués, interpreta como negativa una forma `no/não` inmediatamente anterior a una forma verbal finita de un inventario explícito.
- Distingue coincidencia apoyada por la regla, posible marcador discursivo inicial y pista sin predicado verificado; no convierte los dos últimos estados en polaridad negativa.
- No atribuye agente/paciente, no infiere tiempo ni modalidad y no afirma alcance sobre complementos. Los idiomas no implementados se rechazan expresamente.
- Se añadieron pruebas de escritos completos: español y portugués positivos, texto con varias oraciones y offsets, respuesta discursiva, adverbio interpuesto, oración afirmativa, idioma no cubierto y snapshot inválido.
- Los fixtures son sintéticos. Esta implementación es una primera vertical ejecutable y no constituye comprensión general, validación humana ni cobertura de 30 idiomas.
- La suite aún no se ha ejecutado en este entorno; comprobar CI del commit antes de declarar validación.

## 2026-12-03 — interpretación inicial de construcciones modales (español y portugués)

- Se amplió `multilingual-text-interpreter.ts` con reconocimiento de construcciones `puede/pueden + infinitivo`, `debe/deben + infinitivo`, `pode/podem + infinitivo` y `deve/devem + infinitivo`, limitado a una lista explícita de infinitivos.
- El resultado ahora separa hallazgos de negación y construcciones modales, conservando evidencia de auxiliar, infinitivo y oración completa.
- No fuerza lecturas semánticas ambiguas: `puede/pode` conserva posibilidad/permiso como alternativas; `debe/deve` conserva obligación/inferencia. El campo `force` permanece `unresolved`.
- En «Ana no puede venir» se conservan por separado la pista negativa sobre el auxiliar y la construcción modal; el alcance de la negación sobre el infinitivo queda expresamente sin resolver.
- Se añadieron cinco regresiones para español, portugués, ambigüedad modal, ausencia de infinitivo y coexistencia de negación/modalidad.
- Las pruebas son fixtures sintéticos; no equivalen a revisión humana. CI/compilación de esta tanda aún pendiente de resultado remoto.

- Revisión de compilación estricta: se reescribió el módulo para mantener accesos indexados seguros bajo `noUncheckedIndexedAccess`, tipar explícitamente los hallazgos modales y evitar inferencias de tipos débiles. La compilación sigue pendiente de CI; no se declara aprobada sin ejecución.


## 2026-12-03 — instrucción prioritaria del propietario: trabajar y cerrar hoy

- El propietario ordena que la prioridad sea trabajar directamente en el desarrollo de COMPRENSIÓN-30 y que el objetivo de cierre sea hoy, 3 de diciembre de 2026.
- La orden quedó incorporada al inicio de `PLAN_DE_TRABAJO.md` como directiva operativa para cada tanda: implementación funcional, pruebas de integración con textos completos, revisión de fallos, documentación y verificación del HEAD/CI.
- La prioridad es terminar capacidades centrales de interpretación, no acumular tareas cosméticas, planes ni diagnósticos. Cada continuación debe reanudar el trabajo en código y pruebas dentro de Carpeta `3/`.
- La fecha es un objetivo exigido por el propietario, no una razón para falsear aceptación. El cierre integral requiere implementación, integración, pruebas y evidencia válida para el alcance requerido. Si faltan corpus, revisión humana, entregas de otras áreas o CI, se documentarán como bloqueos reales junto con los entregables comprobados.
- Se mantienen las fronteras de responsabilidad de Área 3 y la política de desarrollo propio. No se inventarán porcentajes, resultados de pruebas ni cobertura lingüística.


## 2026-12-03 — candidatos predicativos finitos integrados al intérprete textual

- Se amplió la vertical ejecutable español/portugués para informar formas verbales finitas reconocidas también en oraciones afirmativas, no solo cuando aparecen bajo negación.
- Cada candidato conserva evidencia de oración y span exacto, offsets UTF-16, idioma y regla aplicada; se etiqueta como `candidate`, no como predicado semántico confirmado.
- Cuando una forma modal (`puede/pueden`, `debe/deben`, `pode/podem`, `deve/devem`) precede a un infinitivo reconocido, se clasifica por separado como auxiliar modal candidato para evitar presentarlo como el verbo léxico de la acción. El infinitivo sigue vinculado en el hallazgo modal existente.
- Se exponen contadores separados de candidatos finitos y auxiliares modales. No se infieren sujetos, agentes, pacientes, objetos, tiempo, aspecto, voz, sentido contextual ni relaciones sintácticas.
- Se añadieron cuatro regresiones: candidatos afirmativos y negativos en español, separación de auxiliares modales, evidencia portuguesa con carácter suplementario previo y abstención ante formas fuera del inventario.
- Estas pruebas son sintéticas y añadidas al repositorio; no se declaran ejecutadas. Compilación y CI del HEAD siguen pendientes de resultado verificable.


## 2026-12-03 — revisión cruzada de compilabilidad y contrato del intérprete

- La revisión del archivo fuente encontró una secuencia `\\n` literal entre `isWhitespaceAt` y `segments`, en vez de un salto de línea real; se corrigió porque impedía analizar correctamente el módulo TypeScript.
- Se actualizó la versión pública del intérprete a `0.3.0` por la ampliación del contrato de salida y se alinearon el tipo y el valor del identificador de cobertura con los candidatos predicativos.
- Se añadieron dos regresiones adicionales para fijar la versión/identificador de cobertura y verificar que la negación de un auxiliar modal no se confunda con resolución de alcance.
- Revisión estática de contenido completada; no equivale a ejecutar TypeScript, build o suite. No hay resultado de CI confirmado para este HEAD.


## 2026-12-03 — composición de candidatos de proposición y enlaces de operadores

- El intérprete ahora agrupa evidencia a nivel de oración y emite `propositionCandidates`: vincula un predicado finito único, o el infinitivo de una construcción modal reconocida, con evidencia de negación y modalidad cuando coinciden en la misma oración.
- En `Ana no puede venir`, el candidato apunta a `venir`, conserva `no` y `puede` como evidencias separadas, mantiene las lecturas posibilidad/permiso y registra polaridad negativa sin resolver el alcance semántico de la negación sobre la modalidad.
- Si una oración contiene varios candidatos verbales y la regla no puede separar las cláusulas, el resultado queda `ambiguous` y `predicateKind: unresolved`; no selecciona un encabezado arbitrariamente.
- Las oraciones sin candidato verbal enumerado no producen una proposición artificial. Los roles sujeto/agente/paciente/objeto permanecen explícitamente sin resolver.
- Se añadieron cinco regresiones para proposición simple, modalidad negada, múltiples predicados, portugués y abstención. Se actualizó versión del contrato a 0.4.0 y su identificador de cobertura.
- Los fixtures son sintéticos. No se afirma ejecución de TypeScript, build o tests; falta CI verificable en el HEAD actual.

## 2026-12-03 — reparación de sintaxis y regresión de segmentación por salto de línea

- Se detectó en multilingual-text-interpreter.ts que parte del bloque de composición de candidatos proposicionales había quedado serializada con secuencias \\n literales en vez de saltos de línea TypeScript. Se restauraron los saltos de línea reales en el bloque afectado y la declaración de contrato.
- Durante la reparación se preservó explícitamente el delimitador \\n como cadena escapada del conjunto de segmentación; no debe convertirse en un salto físico dentro del literal.
- Se añadió una regresión de texto completo con dos oraciones separadas por salto de línea para verificar segmentación, enlace de negación y offsets de evidencia.
- El cambio es una reparación estructural y una prueba de integridad de spans; no amplía cobertura lingüística ni valida corpus humano. Build, tests y CI del nuevo HEAD quedan pendientes de ejecución verificable.

## 2026-12-03 — integración del segmentador multilingüe compartido

- `multilingual-text-interpreter.ts` deja de mantener un segmentador local y consume `segmentMultilingualSentenceUnits` como única fuente de límites ortográficos. Los hallazgos de negación, modalidad y candidatos proposicionales comparten ahora los mismos offsets de unidad.
- Se heredan de forma explícita las reglas ya probadas del segmentador compartido: puntos decimales, puntuación terminal agrupada, cierres de comillas, CRLF y offsets UTF-16. Esto evita divergencias entre módulos sin afirmar que una unidad ortográfica sea una cláusula.
- Se añadieron dos regresiones de integración al intérprete: decimal dentro de una oración y cierre de comillas antes de la oración siguiente. La prueba previa cubre salto de línea.
- Se verificó por lectura de código que `src/index.ts` ya exporta tanto el segmentador compartido como el intérprete; no se duplicaron exports.
- No se ejecutó build ni tests en este entorno: los resultados de CI del HEAD no están disponibles. El cierre técnico de esta tanda requiere ejecutar `npm test` en `3/` y revisar fallos antes de marcarla como validada.
## 2026-12-03 — indexación por oración para composición de proposiciones

- Se eliminó el filtrado repetido de todos los candidatos predicativos y modales por cada unidad ortográfica. Antes, la composición podía escanear repetidamente los mismos arrays a medida que crecía el documento.
- Los candidatos, modalidades y negaciones soportadas se agrupan una vez por clave exacta de offsets de oración; la composición consulta esos índices por unidad. Se conserva el orden textual y no se cambia la regla de selección ni la abstención ante ambigüedad.
- Se añadió una regresión de documento largo con 1.200 oraciones y comprobaciones de cardinalidad, orden y offsets de la última proposición.
- Es una optimización de agrupación e integración; no constituye una medición de rendimiento ni una prueba ejecutada. La ejecución de `npm test` y CI sigue pendiente.
## 2026-12-03 — barrido ordenado de candidatos de conectores por unidad

- `multilingual-clause-fragment-candidates.ts` recorría todos los conectores detectados para cada unidad ortográfica, aun cuando la mayoría pertenecía a otras oraciones. Se sustituyó ese producto unidades×conectores por un cursor sobre la lista ya ordenada de candidatos.
- El barrido descarta conectores anteriores a la unidad actual, detiene la búsqueda al alcanzar el inicio de la siguiente unidad y conserva solo los conectores completamente contenidos en la unidad. Los candidatos que cruzan límites siguen sin promoverse a fragmentos de cláusula.
- Se añadió una regresión de 1.000 unidades, cada una con un conector causal, que comprueba cantidad, aislamiento por unidad y fragmentos laterales.
- Se conserva la etiqueta de hipótesis de fragmentación; no se interpreta causalidad ni se construyen cláusulas. La optimización y su prueba están registradas; ejecución de suite y CI aún pendientes.

### 2026-12-03 — Integridad de composición documental y puentes de participantes

- Se endureció el ledger de interpretación documental para rechazar identificadores duplicados de menciones de entidad, enlaces evento-dependencia y relaciones de cláusula antes de componer la salida. Esto evita inflar recuentos y ocultar colisiones de anotación.
- Se endureció el puente evento-participante para rechazar identificadores de relación de dependencia duplicados antes del emparejamiento exacto por entidad y evidencia.
- Se añadieron pruebas de regresión para los cuatro casos de duplicación.
- Límite de verificación: los cambios y pruebas quedaron registrados en la rama; no se obtuvo ejecución de CI para estos commits, por lo que las pruebas no se declaran ejecutadas ni aprobadas. El PR #88 continúa con estado de integración no resuelto.

### 2026-12-03 — Endurecimiento de continuidad de referencias indirectas

- Se acotó la entrada del constructor de continuidad indirecta: máximo 20.000 afirmaciones, 20.000 personajes, 5.000 snapshots y 100.000 bindings.
- Se validan identificadores canónicos de afirmaciones, entidades, anotaciones, personajes, grupos y bindings; se rechazan auto-relaciones y tipos de relación fuera del contrato.
- Cada personaje del contexto de obra debe corresponder a un snapshot exacto de su documento y revisión; no se permite construir continuidad con personajes huérfanos de evidencia documental.
- Se añadieron pruebas para entradas no canónicas, auto-relaciones, tipos no admitidos, límites de lote, snapshots ausentes y grupos con identificadores no canónicos.
- Verificación pendiente: los cambios están registrados, pero no hay ejecución CI confirmada ni se declara que las pruebas hayan pasado.

### 2026-12-03 — Auditoría profunda del ledger de interpretación

- El ledger ahora contrasta los contadores agregados de entidades, eventos, concordancias y operadores con las anotaciones concretas recibidas; rechaza discrepancias y totales de procedencia imposibles.
- Se añadieron validaciones anidadas de los marcos predicativos: evidencia exacta del predicado, contención dentro de la proposición, estructura de participantes, unicidad de sus identificadores, roles/estados admitidos y evidencia individual dentro del mismo snapshot.
- Se incorporaron pruebas para agregados inconsistentes, estado frame-only, evidencia predicativa corrupta y evidencia de participante corrupta.
- Estas verificaciones protegen la composición frente a informes manipulados o inconsistentes; no convierten anotaciones en interpretación semántica ni sustituyen la auditoría de cada productor upstream.
- Estado de pruebas: código de regresión añadido, pero sin ejecución CI confirmada para esta tanda.

### 2026-12-03 — Integridad de menciones en el puente evento-participante

- El puente ahora rechaza la repetición exacta de un enlace evento-entidad cuando coinciden evento, entidad, evidencia del evento y evidencia de la mención. Así evita duplicar asociaciones y sobrecontar participantes por duplicación upstream.
- Se conserva el soporte para múltiples entidades distintas dentro del mismo evento y para reutilizar una relación de dependencia en eventos coocurrentes diferentes.
- Se añadieron pruebas para la duplicación exacta y para menciones distintas en un mismo evento.
- No se eleva la coocurrencia a participación semántica confirmada; se mantienen los estados candidate/ambiguous y la procedencia.
- No hay ejecución CI confirmada para esta tanda; pruebas pendientes de ejecución.

### 2026-12-03 — Límites de expansión y unicidad de identidad narrativa

- En el enlazador de pistas proposicionales se acotaron los snapshots a 2.000.000 de unidades UTF-16, los alcances a 5.000 y el trabajo candidato×alcance a 5.000.000 de comparaciones; también se limita el resultado a 100.000 enlaces.
- En la auditoría de negación-modalidad se impide materializar más de 100.000 combinaciones cartesianas de coocurrencia. Se mantiene explícito que estas combinaciones no son emparejamientos ni alcance semántico.
- La integración de marcos predicativos rechaza lotes superiores a 20.000 marcos antes de invocar auditorías posteriores.
- En continuidad narrativa, los identificadores de grupos y anotaciones deben ser únicos; se evita que grupos distintos compartan identidad accidentalmente o que dos afirmaciones diferentes aparenten provenir de la misma anotación.
- Se añadieron pruebas de regresión para límites de expansión, tamaño de lotes e identidades duplicadas.
- No se ha ejecutado el conjunto de pruebas en esta sesión; CI aún debe confirmar la tanda.

### 2026-12-03 — Límites de carga del puente evento-participante

- El puente rechaza informes de eventos-entidades o entidades-dependencias con más de 100.000 registros por colección antes de indexar o validar cada relación.
- Se añadieron pruebas para ambos límites, garantizando que los lotes sobredimensionados se rechacen en la frontera de entrada.
- La asociación continúa basada en coincidencia exacta de entidad y evidencia de mención; no se transforma en una inferencia de participación semántica.

### 2026-12-03 — Procedencia y evidencia de participantes en el ledger

- El ledger ahora exige que cada marco integrado preserve el mismo propositionId, documento y revisión del snapshot, además de una procedencia de anotación admitida.
- Los participantes marcados como expressed deben incluir evidencia textual válida y contenida en la proposición; los estados not-expressed y unknown no pueden llevar evidencia textual inventada.
- Se añadieron pruebas para ausencia de evidencia expresada, evidencia indebida en participantes no expresados y revisión documental discordante.

### 2026-12-03 — Rendimiento y límites del grafo de cláusulas

- Se acotó la auditoría de relaciones a 20.000 marcos y 100.000 relaciones antes de iniciar el análisis.
- La búsqueda de alcanzabilidad ahora marca nodos al encolarlos, evitando colas infladas por aristas paralelas.
- La extracción de aristas internas de componentes cíclicos dejó de volver a recorrer toda la lista de relaciones por cada componente; se indexan por nodo de origen y se recorren solo las aristas pertinentes.
- Se añadieron pruebas de rechazo para inventarios sobredimensionados.

### 2026-12-03 — ampliación conservadora de negación adverbial en el intérprete textual

- Se amplió la primera regla ejecutable español/portugués para reconocer `nunca`, `jamás` y `jamais` cuando aparecen inmediatamente antes de una forma verbal finita incluida en el inventario existente. La regla original `no/não` se conserva.
- Los nuevos hallazgos usan `NEGATION_PREVERBAL_ADVERB_V1`, conservan evidencia exacta y offsets UTF-16, y se propagan a la polaridad negativa candidata de la proposición sin asignar roles ni alcance sobre complementos.
- Si el adverbio no precede inmediatamente a un verbo enumerado, el intérprete mantiene `insufficient-evidence`; no se usa proximidad laxa ni se inventa predicado.
- Se añadió cobertura de regresión para español `nunca/jamás`, portugués `nunca/jamais`, acentos y offsets, además de abstención ante un verbo no inmediato.
- Contrato versionado a 0.5.0. Pruebas añadidas; no se declaran ejecutadas en este entorno. La lista verbal sigue siendo parcial y los resultados requieren evaluación con corpus revisado por hablantes.

### 2026-12-03 — identidad no ambigua de enlaces de pistas proposicionales

- El identificador de cada enlace del cue linker concatenaba el ID del candidato y el ID de proposición con dos puntos. Se cambió a serialización de tupla JSON para que los delimitadores que formen parte de un identificador no hagan ambigua la identidad compuesta.
- Se versionó el contrato del enlazador a 0.2.0 y se añadió una regresión con identificadores de proposición que contienen varios separadores.
- El cambio protege identidad técnica del enlace; no altera el emparejamiento geométrico ni interpreta el alcance semántico. Prueba añadida, pendiente de ejecución.

### 2026-12-03 — corrección de fixture de ambigüedad modal

- La regresión titulada «does not promote cross-category ambiguous puede» usaba por error `debe`, por lo que no ejercitaba el homógrafo modal/no modal que anunciaba el nombre de la prueba.
- Se corrigió el texto a `Ana no puede venir.`; las aserciones ahora verifican que la pista de negación permanece sola y que el candidato modal ambiguo no se promueve a combinación.
- Es una corrección de la calidad de la prueba, no un cambio de interpretación. Ejecución pendiente.

### 2026-12-03 — contención de alcance ante múltiples candidatos predicativos

- Se corrigió la composición de candidatos de proposición: antes bastaba con encontrar un único verbo léxico aunque hubiera además uno o más auxiliares modales en la misma unidad ortográfica. Ahora se exige exactamente un candidato predicativo total.
- En unidades con varios candidatos, el resultado permanece ambiguo y no se propaga negación ni modalidad al candidato compuesto. Los hallazgos locales de negación y las construcciones modales se conservan por separado para revisión.
- Se corrigió además la aserción de versión que todavía esperaba 0.4.0 aunque el contrato fuente ya estaba en 0.5.0.
- Se añadieron regresiones para negación local dentro de unidad multipredicativa y para coexistencia de auxiliar modal con otro predicado. Pruebas añadidas; ejecución pendiente.

### 2026-12-03 — límites y complejidad de los detectores léxicos multilingües

- Los detectores de negación y modalidad recorrían repetidamente prefijos y sufijos completos del documento para obtener el carácter Unicode vecino; además reconstruían los límites de segmento desde cada coincidencia. En documentos con muchas pistas esto podía elevar innecesariamente el coste hacia comportamiento cuadrático.
- Se sustituyeron las lecturas de vecinos por acceso local compatible con pares sustitutos UTF-16 y se reutiliza una única segmentación ortográfica del documento con búsqueda binaria para recuperar evidencia contextual.
- Ambos detectores comparten ahora el límite de 2.000.000 unidades UTF-16 aplicado por el segmentador, y sus contratos se versionaron a 0.2.0.
- Se añadieron pruebas de rechazo de documentos que exceden ese límite. El límite protege memoria y coste de análisis; no representa cobertura semántica. Pruebas añadidas, ejecución pendiente.

### 2026-12-03 — integridad Unicode en evidencias de marcos y relaciones de cláusula

- Se alineó la validación de evidencia del auditor de marcos predicativos y del auditor de relaciones de cláusula con el contrato UTF-16 utilizado por el enlazador proposicional.
- Ambos auditores rechazan ahora offsets que dividen un par sustituto de un carácter Unicode suplementario, incluso cuando el fragmento resultante pudiera coincidir accidentalmente con una porción de texto.
- Se versionaron ambos contratos a 0.2.0 y se añadieron regresiones con emoji al inicio del snapshot. La validación protege la integridad de offsets, no certifica la calidad de la anotación gramatical. Pruebas añadidas, ejecución pendiente.

### 2026-12-03 — negación entre auxiliar modal e infinitivo

- Se amplió el patrón español/portugués para reconocer una pista negativa enumerada situada entre un auxiliar modal enumerado y un infinitivo enumerado, por ejemplo `puede no venir` o `pode nunca chegar`.
- El hallazgo conserva evidencia separada del auxiliar, la negación y el infinitivo; la polaridad negativa se atribuye al candidato de infinitivo y la fuerza modal continúa unresolved.
- No se generaliza a cualquier verbo: si el infinitivo no pertenece al inventario explícito, el intérprete conserva insuficiencia de evidencia.
- Se versionó el intérprete a 0.6.0 y se añadieron pruebas español/portugués y de abstención. Pruebas añadidas, ejecución pendiente.

### 2026-12-03 — límites propios e integridad Unicode del ledger documental

- El ledger documental verificaba que los offsets reprodujeran exactamente el fragmento, pero podía aceptar límites UTF-16 situados entre los dos sustitutos de un carácter suplementario. Se alineó su validador con los auditores de marcos y relaciones: ningún extremo de evidencia puede dividir un par sustituto.
- Se añadió un límite de 2.000.000 unidades UTF-16 al snapshot y límites defensivos de 20.000 proposiciones/marcos y 100.000 relaciones/anotaciones por colección antes de componer el informe.
- Se versionó el ledger a 0.2.0 y se añadieron regresiones para offsets Unicode partidos, snapshots excesivos y colecciones sobredimensionadas. Las pruebas se añadieron; aún no se han ejecutado en CI.

### 2026-12-03 — ambigüedad explícita para múltiples pistas negativas

- El intérprete agrupaba las negaciones apoyadas por oración en un único valor de mapa; cuando coexistían varias, la última podía reemplazar a la anterior y quedar asociada arbitrariamente al candidato proposicional.
- Se cambió la agrupación a listas. La proposición solo recibe una evidencia de negación cuando existe exactamente una pista apoyada; con varias, conserva el predicado candidato pero marca la interpretación como ambigua, deja polaridad unresolved y no selecciona una pista.
- Se añadió una regresión para `Ana no puede no venir`, donde el patrón puede involucrar alcance sobre el modal y negación del infinitivo. La regla no elige una lectura. Prueba añadida, pendiente de ejecución.

### 2026-12-03 — integridad Unicode y presupuesto de snapshots narrativos

- La continuidad de referencias indirectas ya comprobaba documento, revisión y coincidencia literal de ambos extremos, pero permitía límites que dividían pares sustitutos UTF-16.
- Se añadieron comprobaciones para impedir cortes de caracteres suplementarios en sourceEvidence y targetEvidence, y se limitó cada snapshot narrativo a 2.000.000 unidades UTF-16.
- Se versionó el contrato a 0.2.0 y se añadieron regresiones para evidencia partida y snapshot excesivo. No se modifica el estado semántico de las relaciones ni se confirma identidad. Pruebas añadidas, pendientes de ejecución.

### 2026-12-03 — integridad Unicode en puente evento-participante y orden estable del grafo

- El puente evento-participante contrastaba los fragmentos con el snapshot, pero aceptaba extremos UTF-16 dentro de un carácter suplementario. Ahora rechaza esos offsets tanto en la evidencia del evento como en la mención y evidencia de dependencia.
- Se aplica también el presupuesto común de 2.000.000 unidades UTF-16 al snapshot del puente. Se actualizó su versión a 0.3.1 y se añadieron regresiones para evidencia partida y exceso de tamaño.
- El grafo de cláusulas ya detectaba componentes fuertemente conexas iterativamente; se eliminó la dependencia de localeCompare al ordenar ciclos, sustituyéndola por orden ordinal determinista, con prueba de regresión.
- Las pruebas se añadieron; su ejecución remota sigue pendiente.

### 2026-12-03 — endurecimiento de los puentes de entidad y dependencia

- La revisión transversal detectó el mismo defecto Unicode en los puentes proposición-entidad y entidad-dependencia: la coincidencia literal del excerpt no impedía offsets entre sustitutos UTF-16.
- Ambos puentes rechazan ahora límites que dividen caracteres suplementarios y aplican límites de 2.000.000 unidades UTF-16, 20.000 marcos y 100.000 menciones/relaciones según corresponda.
- Se versionaron los contratos a 0.1.1 y 0.3.1 respectivamente, y se sincronizó el puente evento-participante para exigir la nueva versión de entidad-dependencia.
- Se añadieron pruebas de regresión Unicode y de tamaño. Pendiente ejecutar typecheck, build y suite en CI.

### 2026-12-03 — orden canónico y límites de inventario en puentes de entidades

- Se cerró una ruta de entrada no acotada: el puente proposición-entidad ahora valida que el inventario de nodos del grafo sea una lista y no supere 20.000 IDs antes de construir el Set.
- Se sustituyó localeCompare por orden ordinal estable al ordenar contextos de entidad y enlaces entidad-dependencia, evitando resultados dependientes de la configuración regional del entorno.
- Se añadieron regresiones para inventarios excesivos y orden reproducible de identificadores. Pruebas añadidas, pendientes de ejecución.

### 2026-12-03 — límites de entrada en la auditoría de marcos predicativos

- La auditoría base de marcos predicativos no tenía presupuesto explícito para cantidad de snapshots, tamaño de documento, número de marcos ni total de participantes, aunque módulos posteriores sí imponían límites.
- Se fijaron límites coherentes con el resto de la tubería: 5.000 snapshots, 2.000.000 unidades UTF-16 por documento, 20.000 marcos y 100.000 participantes agregados.
- Se añadieron pruebas para los cuatro límites. La validación de offsets Unicode ya existente se conserva. Pruebas añadidas, pendientes de ejecución.

### 2026-12-03 — límites y determinismo en concordancia de marcos y ciclos narrativos

- La concordancia evento-marco volvía a validar fragmentos literales, pero no impedía offsets que dividieran pares sustitutos. Ahora rechaza esos extremos y limita snapshots, eventos, proposiciones y participantes; además exige la versión endurecida 0.3.1 del puente evento-participante.
- La auditoría de ciclos de referencia podía recorrer colecciones sin presupuesto explícito y usaba ordenación dependiente de localeCompare. Se fijaron máximos de 5.000 contextos y 100.000 afirmaciones, con orden ordinal estable para ciclos y patrones recíprocos.
- Se añadieron pruebas de límites, integridad Unicode y orden reproducible. Pendiente ejecutar la suite y el chequeo TypeScript.

### 2026-12-03 — presupuesto agregado y complejidad lineal de auditorías

- La concordancia evento-marco ahora limita el total agregado de participantes entre todas las proposiciones, no solo el tamaño individual de cada marco. Se añadió una regresión de dos proposiciones que exceden juntas el presupuesto.
- La auditoría de ciclos dejó de filtrar todas las aristas por cada componente fuertemente conexo: ahora asigna cada nodo a su componente y distribuye las aristas internas en una sola pasada, reduciendo esa fase de O(V·E) a O(V+E), más ordenaciones.
- Se añadió una regresión con una cadena acíclica larga para proteger el comportamiento escalable. Pruebas aún pendientes de ejecución.

### 2026-12-03 — indexación de concordancia evento-marco

- La concordancia buscaba los participantes del marco recorriendo el inventario completo de una proposición por cada participante de evento. En el peor caso, esto podía escalar cuadráticamente.
- Se sustituyó la búsqueda anidada por un índice hash de evidencia exacta y propositionId, construido durante la validación de los marcos. La búsqueda pasa a coste esperado O(F+E), manteniendo colisiones de spans como ambigüedad explícita y sin elegir arbitrariamente.
- Se añadió una regresión para spans duplicados que deben permanecer sin resolver.

### 2026-12-03 — reconciliación de contratos del ledger documental

- El ledger admitía versiones 0.1.0/0.3.0 de informes que ya habían evolucionado a entidades 0.1.1, participantes de eventos 0.3.1 y concordancia 0.3.1. Se sincronizaron las versiones exigidas con los contratos productores actuales.
- Se actualizaron fixtures de integración y se agregaron pruebas para rechazar contratos obsoletos.
- La ordenación de proposiciones y relaciones del ledger dejó de depender de localeCompare y usa comparación ordinal estable; se añadió una regresión con IDs de mayúsculas/minúsculas en offsets idénticos.

### 2026-12-03 — conciliación de contadores semánticos del ledger

- Se endureció la reconciliación de agregados: el ledger ahora contrasta los participantes expresados, las asociaciones ambiguas de eventos y los totales de concordancia por etiqueta de rol y procedencia contra los registros concretos.
- Se añadieron pruebas que inyectan contadores falsificados para impedir que informes parcialmente inconsistentes se incorporen al ledger.

### 2026-12-03 — integración del análisis real de muestras multilingües

- El ejecutable de 90 borradores ahora agrega auditoría superficial de script/dirección/tokenización para los 30 perfiles y llama al intérprete proposicional existente en español y portugués.
- Para los otros 28 idiomas el informe registra abstención explícita y la razón; no presenta métricas superficiales como comprensión ni genera predicados ficticios.
- El JSON conserva los hallazgos, candidatos verbales/proposicionales, modalidad y negación donde existe cobertura implementada, además de los límites por muestra y un resumen global de cobertura.
- La prueba de integración ahora recorre las 90 muestras, exige auditoría superficial para cada una y verifica tanto la cobertura es/pt como la abstención explícita en las demás lenguas.

### 2026-12-03 — optimización de límites Unicode y orden de pistas léxicas

- El escáner modal calculaba el carácter anterior y posterior convirtiendo repetidamente prefijos completos con Array.from; en textos densos, el coste acumulado podía crecer cuadráticamente. Se reutilizaron los helpers codePointBefore/codePointAt para consultar solo los límites locales en O(1).
- Se eliminó localeCompare de los desempates de formas y categorías en modalidad y del orden de formas de negación; se usa comparación ordinal por unidades de código para resultados reproducibles entre entornos.
- Se añadieron regresiones de 12.000 pistas modales y 12.000 negativas, además del orden estable de categorías en spans chinos ambiguos.

### 2026-12-03 — endurecimiento de búsquedas del intérprete proposicional

- Se detectó que los accesos directos al inventario modal podían resolver propiedades heredadas de Object.prototype (por ejemplo, constructor o __proto__) como si fueran auxiliares modales. Se cambiaron ambos puntos de consulta por comprobaciones Object.hasOwn.
- Se añadieron regresiones para claves heredadas tanto antes de infinitivos como en el contexto de negación posmodal. La entrada del usuario ya no puede convertir propiedades del prototipo en lecturas modales falsas ni provocar expansión de valores no iterables.


### 2026-12-03 — primera ejecución remota de typecheck y correcciones

- Se habilitó el workflow de calidad del Área 3 en la rama activa y GitHub Actions ejecutó instalación y typecheck. La primera ejecución falló y expuso errores TS7006/TS2532/TS2322/TS2379, además de una versión obsoleta en el contrato de cadena narrativa.
- Se corrigieron anotaciones que se habían ensanchado a any tras guardas Array.isArray, accesos indexados bajo noUncheckedIndexedAccess, literales de tuplas en el inventario modal y la sincronización de NarrativeIndirectReferenceContinuityReport 0.2.0 con su consumidor y fixture.
- La suite completa aún debe ejecutarse después de que typecheck quede verde; no se atribuye éxito anticipado.

### 2026-12-03 — incorporación de integraciones a la suite principal

- La inspección de package.json confirmó que npm test ejecutaba solo tests/*.test.mjs y omitía todas las pruebas en tests/integration, incluida la auditoría de las 90 muestras originales y las integraciones entre áreas.
- Se amplió npm test para ejecutar las pruebas unitarias y las cinco pruebas de integración; se conserva test:unit como comando separado para diagnóstico rápido.
- La CI ahora validará el recorrido de integración y no solo los módulos aislados.

### 2026-12-03 — separación de pruebas locales y de integración entre áreas

- La suite ampliada ejecutó 2.474 pruebas: 2.465 pasaron y 9 fallaron. Tres pruebas externas requieren artefactos 1/dist y 2/dist que no produce el build de Área 3; se separan en test:cross-area, mientras npm test mantiene las pruebas unitarias y la integración propia de las 90 muestras.
- Se reconciliaron los contadores de fixtures del ledger antes de verificar evidencias inválidas y se evita que snapshots compartidos contaminen pruebas posteriores.
- Los fixtures de abstención ahora reflejan el contrato real: una abstención primaria bloquea la admisión y exige revisión de reemplazo; no se presenta como aceptación ni como revisión pendiente normal.
- Se amplió la regresión de combinaciones de operadores con dos pistas de modalidad de categoría única, manteniendo alcance semántico sin resolver.

### 2026-12-03 — preparación de integración continua entre áreas

- El workflow del Área 3 ahora compila las áreas 1 y 2 antes de ejecutar test:cross-area; esto satisface las dependencias de los tres tests de integración que importan artefactos upstream en 1/dist e 2/dist.
- El paquete del Área 2 declara TypeScript como dependencia de desarrollo local para que su build sea reproducible en CI sin depender de herramientas globales.

### 2026-12-03 — reconciliación de inventario DATA-30 en integración 1→2→3

- Las dos fallas restantes de integración cruzada tenían una expectativa obsoleta de 1.940 documentos/20 por tag. El registro real del Área 2 declara DATA-74 con 1.649 documentos, 17 por tag, 510 base y 1.139 regionales.
- Se actualizó la prueba para contrastar con los valores canónicos del registro y se documentó la tercera carta por tag en DATA-74. No se modificaron textos ni metadatos del corpus para forzar un conteo.

### 2026-12-03 — adaptador canónico de fuente para los 30 idiomas

- La integración 1→2→3 comprobó que Area 1 reconstruía correctamente los 30 documentos, pero el adaptador canónico de Area 2 los rechazaba a partir de zh porque estaba acoplado a EngineLanguage (es/pt/en/und).
- Se añadió adaptCanonicalSourceDocument, separado del adaptador de operaciones legacy: conserva los 30 códigos de origen y advierte explícitamente que preservar el idioma no habilita interpretación semántica en ese idioma.
- La ruta 1→2→3 usa ahora el adaptador de fuente, mientras adaptCanonicalTextDocument mantiene intacto su contrato limitado para operaciones legacy. Se agregaron pruebas para los 30 códigos y para rechazar códigos desconocidos.

### 2026-12-03 — ampliación controlada del intérprete proposicional al inglés

- Se amplió el inventario inicial del intérprete de es/pt a en/es/pt con verbos finitos, auxiliares modales, infinitivos y negadores ingleses explícitos.
- Se añadieron reglas conservadoras para never + verbo finito y para can/could/may/might/must/should + infinitivo, incluida la negación entre modal e infinitivo.
- Se mantiene la fuerza modal sin resolver y se rechazan los otros 27 idiomas de forma explícita. El análisis de muestras y su prueba de integración ahora ejecutan el intérprete en inglés además de español y portugués.
- Se incrementó el contrato del intérprete a 0.7.0; esta ampliación no certifica comprensión general del inglés ni cobertura de dialectos.

### 2026-12-03 — ejecución y conservación del informe de 90 muestras

- La CI del Área 3 ejecuta ahora `npm run samples:analyze` sobre los 90 borradores originales y conserva el JSON resultante como artefacto `own-language-sample-analysis` durante siete días.
- El informe distingue métricas superficiales para los 30 idiomas de candidatos proposicionales reales para en/es/pt y abstención explícita para los otros 27. Incluye hash SHA-256 de la fuente y conteos por muestra/idioma; no se etiqueta como corpus humano, gold ni revisado.

### 2026-12-03 — retroalimentación del corpus de 90 muestras

- El primer informe real produjo 6 candidatos proposicionales en 4 de las 9 muestras de en/es/pt; la inspección de los textos mostró formas finitas frecuentes fuera del inventario inicial (found, led, needs, ocupaba, entraba, encontró, secavam, encontrou).
- Se ampliaron los inventarios explícitos con esas formas y se añadieron regresiones que las verifican sobre frases de los borradores originales. Se incrementó el intérprete a 0.8.0.
- El informe ahora separa totalQualityFindings de totalInterpretationFindings, construcciones modales y candidatos verbales, evitando presentar los hallazgos de calidad como resultados de comprensión.

### 2026-12-03 — negación inglesa con auxiliar do-support y control de ambigüedad

- Los textos originales mostraron construcciones como `did not appear` y tiempos compuestos `had stopped`. Se añadió una regla acotada para do/does/did + not + infinitivo, enlazando la evidencia negativa al infinitivo y no al auxiliar.
- Se añadieron formas participiales/verbales de muestra para stopped, wound y used; al coexistir con had, el candidato proposicional queda ambiguo en vez de seleccionar arbitrariamente el auxiliar.
- El informe distingue también los candidatos de auxiliar do-support; el intérprete pasa a 0.9.0.


### 2026-12-03 — métricas de expresión de participantes en puente de marcos

- Se incrementó `MULTILINGUAL_VERB_FRAME_BRIDGE_VERSION` a 0.2.0 y se añadieron contadores de participantes totales, expresados, no expresados y desconocidos.
- Los valores reutilizan el resultado auditado de `auditMultilingualPredicateFrames`; no vuelven a contar participantes por cada solapamiento con candidatos verbales.
- La prueba cubre un marco con tres estados de expresión y verifica el desglose exacto. El caso es sintético, no gold.
- Commits: implementación `b417d05e8b3a307006aceb9c396d50359146f404`; prueba inicial `e998a57e7b5d991d1f562e685932f9dc4681c1ac`; corrección de fixture `8db30b37cdb6f4c0c4e1041b169f26356ba612c1`.
- Documento técnico: `docs/PUENTE_MARCOS_PREDICATIVOS_PARTICIPANTES.md`. Pendiente comprobar typecheck, build, suite y CI del HEAD final.


### 2026-12-03 — CI: tipado y aislamiento de snapshots

- Se revisó el log de CI #4609: el typecheck falló por TS7006 en callbacks de `every` de síntesis de estado narrativo y comparación temporal; las 1.115 pruebas ejecutadas antes del typecheck habían pasado.
- Se añadieron anotaciones `unknown` a los IDs y un test que demuestra que las facetas del informe son copias congeladas y no cambian si se muta la entrada después.
- Commits: `37f55b5`, `bb03cf9`, `075c8b7`, `a41ddcb`. Validación del nuevo HEAD pendiente.

### 2026-12-03 — cierre de CI #4616
- El commit `c6ccfad` pasó typecheck, build, 2.567 pruebas de Área 3 y 24 pruebas de integración transversal.
- El análisis automático de 90 borradores sintéticos de 30 idiomas produjo 28 candidatos de predicado, 92 candidatos de conectores y 25 candidatos de proposición; no equivale a evaluación lingüística humana.
- El informe declara soporte de interpretación proposicional solo para inglés, español, portugués y francés; 26 códigos se abstuvieron.
- Artefacto CI `own-language-sample-analysis`, ID `15748850256`, con retención de siete días.

### 2026-12-03 — auditoría desglosada de 30 idiomas
- Se descargó y examinó el artefacto del run #4616, no solo el resumen de consola. Se calculó la cobertura por código, conteos de candidatos y los hallazgos individuales.
- Se registró el límite real: 30 idiomas analizados superficialmente; interpretación proposicional disponible solo para en/es/fr/pt; 26 abstenciones.
- Se identificaron tres hallazgos para revisión, incluido `nunca tinha` en portugués, cuyo alcance/aspecto requiere evaluación más fina.
- Documento: `docs/AUDITORIA_DE_COBERTURA_MUESTRAS_30_IDIOMAS_2026-12-03.md`.


### 2026-12-03 — interpretación conservadora de perfecto compuesto portugués

- Se revisó el hallazgo `nunca tinha` de la muestra de auditoría y se identificó un falso enlace posible: `tinha` podía tratarse como verbo léxico aunque funcionara como auxiliar de una forma participial posterior.
- Se añadieron listas cerradas iniciales de auxiliares de `ter` y participios. En la secuencia negativa + auxiliar + participio reconocido, el intérprete ahora se abstiene con estado ambiguo, polaridad no resuelta y sin evidencia de predicado seleccionada.
- La abstención no equivale a resolver el perfecto compuesto: aspecto, estructura verbal y alcance permanecen pendientes de análisis y validación lingüística.
- Se incorporaron tres regresiones sintéticas y se incrementó el contrato del intérprete a 0.20.0.
- En paralelo, la comparación de checkpoints narrativos clona y congela evidencia; el puente de marcos verifica mediante test que la evidencia de participantes no comparte referencias mutables con la entrada.
- Cambios publicados en la rama `area3/verb-frame-bridge-30-language-regression`. La CI del nuevo HEAD sigue pendiente; la ejecución aprobada #4616 valida únicamente el commit anterior.


### 2026-12-03 — corrección de contrato de integración y formas auxiliares portuguesas

- CI #4631 detectó una única regresión: el test de análisis de las 90 muestras esperaba la cadena `coverage` previa. El type-check y el resto de las pruebas del Área 3 habían pasado (2.570 de 2.571); falló el contrato de integración, no la lógica nueva.
- Se sincronizó la expectativa de `coverage` con la versión 0.20.0. CI #4632: 2.571 pruebas Área 3 aprobadas, 24 pruebas transversales aprobadas, type-check y jobs previos correctos.
- Se extendió el inventario finito portugués para formas de `haver` y su reconocimiento como auxiliar cuando preceden a un participio reconocido, además de las formas de `ter`.
- Se añadieron pruebas de abstención en `nunca havia chegado` y de conservación del uso léxico en `não havia solução`, `não tinha medo` y `nunca tinha medo`.
- CI #4634: 2.572/2.572 pruebas Área 3 y 24/24 transversales aprobadas para el commit `6cab473`. Las precisiones de redacción del diagnóstico y nombre de test se sometieron a CI #4636/#4637; el resultado final de esos commits se mantiene pendiente hasta completar sus ejecuciones.
- Se conserva abstención explícita: la regla no decide aspecto ni alcance, no es un analizador morfosintáctico completo y no convierte las muestras sintéticas en validación por hablantes.

- Validaciones sucesivas: CI #4635–#4639 terminaron correctamente; cada ejecución registró 2.572 pruebas del Área 3 y 24 de integración transversal, todas aprobadas. Se sustituyó el ejemplo poco natural `Ana não havia solução` por el existencial portugués `Não havia solução`; su verificación final está en CI #4640.


### 2026-12-03 — perfecto compuesto español y cobertura regresiva

- El intérprete pasa a versión 0.21.0. Se incorporaron inventarios cerrados de formas auxiliares de `haber` y participios españoles frecuentes.
- Se evita adjudicar automáticamente el auxiliar como predicado cuando una pista negativa precede a `haber` + participio reconocido. La salida es ambigua, con polaridad sin resolver y sin proposición inferida.
- Las regresiones cubren `Lucía nunca había llegado`, `No ha terminado`, `No había solución` y `Lucía había llegado`. El último caso controla que el auxiliar afirmativo tampoco se exponga como predicado léxico.
- CI #4645 detectó el contrato de cobertura de integración aún desactualizado; CI #4646 detectó que faltaba `llegado` en el inventario de participios. Se actualizaron contrato y lexicón, respectivamente.
- CI #4647/#4648: 2.573 pruebas de Área 3 aprobadas y 24 pruebas transversales aprobadas; type-check y demás etapas del workflow correctos.
- Las reglas de español y portugués son heurísticas conservadoras con listas finitas; no validan todas las perífrasis ni determinan aspecto o alcance. La validación empírica con hablantes sigue pendiente.
