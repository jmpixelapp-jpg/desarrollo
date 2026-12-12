# Prioridad técnica vigente — 2026-12-12

## Secuenciación neuronal: cerrar el contrato y pasar de continuidad a recuperación de hechos

La rama de investigación actual implementa RNN 0.10.0/v7 con BPTT entre spans bajo horizonte acotado. Una prueba a nivel de pesos demuestra que la permutación de etiquetas de capítulos posteriores cambia pesos de tokens anteriores solo cuando esos tokens siguen dentro de la ventana. Esto valida la ruta de gradiente, no una mejora de comprensión.

### Estado de validación de PR #753
- [x] Área 3, run #48983534898: TypeScript/build y 3.082/3.082 pruebas PASS.
- [x] Área 2→3, run #48983534906: builds, auditorías, suites y pruebas reales de productor→consumidor PASS.
- [x] Integración transversal 1→2→3, run #48983534867: builds independientes, auditorías, suites de las tres áreas e integración real PASS.
- [x] Contrato y evidencia registrados en [NARRATIVE_NEURAL_SEQUENCE_CROSS_SPAN_BPTT.md](docs/NARRATIVE_NEURAL_SEQUENCE_CROSS_SPAN_BPTT.md).
- La rama sigue siendo PR de investigación/borrador, apilada sobre #752. No modifica `main`; no se entrenó checkpoint de producto.

### Siguientes tareas científicas
1. Mantener comparables los modelos 0.9.0 y 0.10.0: misma inicialización/semilla cuando sea posible, mismo corpus admisible, mismos splits por obra, misma calibración y test inmutable. No seleccionar arquitectura mirando el test.
2. No lanzar entrenamiento de producto con el paquete externo 2.472-ejemplos/33-obras actual como prueba de comprensión: su test son cinco obras y memoria/eventos/temporalidad tienen solo una obra positiva cada uno. La ablación histórica Wikisource muestra que las weak labels binarias degradan varias tareas.
3. Priorizar un objetivo relacional explícito para memoria: secuencia de hechos/personajes con una pregunta posterior cuya respuesta dependa de un span previo; supervisión de respuesta/entidad, procedencia exacta y obra; negativos difíciles de la misma narración. Separar recuperación factual de simple presencia de marcadores de memoria.
4. Para causalidad, priorizar pares dirigidos causa→efecto con dirección y evidencia de ambos eventos, no solo conectores léxicos. El motor de pares existente puede servir de comparación/control, pero no se debe presentar su MLP feed-forward como memoria recurrente.
5. Medir precisión/recall/F1, cobertura y abstención por tarea/idioma/variante exacta; separar resultados por obra/fuente y publicar soporte positivo. Rechazar conclusiones cuando falten obras independientes o se produzca colapso de clase.
6. Solo usar narraciones externas nuevas que Área 2 entregue con derechos por obra/transcripción/anotación, checksums, privacidad, secuencia y splits separados. No leer ni reutilizar los 29 archivos históricos en cuarentena.

### Criterio de avance real
Un cambio de arquitectura se conserva como candidato hasta demostrar, con datos multi-capítulo admisibles y test independiente por obra, que mejora recuperación de información previa o relaciones narrativas sin degradar precisión, causalidad, coherencia y abstención. CI verde, pasos de gradiente, contadores de continuidad y fixtures sintéticos son evidencia de software, no aceptación narrativa.

---



> **Precedencia vigente sobre corpus externos (2026-12-06):** COMPRENSIÓN-30 puede utilizar corpus externos como datos de desarrollo, entrenamiento, calibración, regresión y evaluación conforme a `docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md` y a la revisión de cada fuente/release. Las entradas históricas de este plan que indican «no descargar», «0 admitidos» o «pendiente de ruta» describen el estado y las decisiones sobre candidatos concretos en la fecha indicada; no constituyen una prohibición general vigente. Se mantienen los bloqueos específicos cuando hay derechos, licencias, privacidad, términos, procedencia o contratos sin resolver. Los corpus externos no se cuentan como corpus propio ni como gold humano; el lote histórico de 29 archivos en `corpus/human/` permanece en cuarentena.

> **OBJETIVO FUNCIONAL OBLIGATORIO — COMPRENSIÓN-30 (2026-12-05):** desarrollar comprensión real de escritos completos y capítulos en siete capacidades: (1) personajes y su evolución; (2) quién conoce cada información, cuándo y por qué vía; (3) referencias y diálogos directos e indirectos; (4) acontecimientos y cronologías; (5) causalidad, contradicciones y consecuencias; (6) interpretación coherente a través de obras y capítulos; (7) demostración mediante validaciones independientes en los 30 idiomas y 97 variantes objetivo. Este mandato dirige prioridades, código, pruebas y aceptación. Los detectores aislados, validadores, índices, tests sintéticos y pipelines que solo conectan módulos son medios, no prueba de comprensión integral. Desarrollar las siete líneas de forma funcional y en paralelo; registrar evidencia, incertidumbre y límites. La definición operativa y criterios de terminado están en [OBJETIVO_FUNCIONAL_COMPRENSION_30.md](OBJETIVO_FUNCIONAL_COMPRENSION_30.md). No declarar terminado por CI verde o cobertura sintética.

> **REGLA MAESTRA VIGENTE — 2026-12-04:** las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) se desarrollan simultáneamente. COMPRENSIÓN-30 debe desarrollar analizadores, razonamiento contextual, pruebas y documentación independientes sin esperar el cierre de RUNTIME-30 o DATA-30. El orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 rige integración y aceptación dependiente, nunca el inicio del trabajo. Los gates solo limitan aceptación e integración que requiera esa entrada. Los registros históricos de bloqueo quedan sustituidos como instrucciones operativas. Política completa: [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md).

---

> **REGLA OPERATIVA VIGENTE — 2026-12-04:** COMPRENSIÓN-30 se desarrolla continuamente y en paralelo con RUNTIME-30 y DATA-30. Este plan conserva registros históricos; las antiguas órdenes de esperar a puertas previas, no ampliar interpretación o mantener Fase B bloqueada están sustituidas. Las dependencias reales limitan solo la integración que las necesita. Usar contratos locales y pruebas originales mientras se publican DTOs/snapshots reales. No confundir desarrollo con aceptación ni datos sintéticos con evidencia humana/gold. Autoridad: [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).

## 2026-12-07 — orden interdocumental al validar el origen de recuerdos

- Corregir toda comparación de eventos de conocimiento/memoria entre documentos para usar primero `documentOrder` y después `chronologyOrder` solo cuando ambos eventos pertenecen al mismo documento.
- Mantener las pruebas de fuente previa con orden interno mayor y fuente posterior con orden interno menor; los empates y las observaciones ambiguas no se deben convertir en precedencias concluyentes.
- La integración de esta lógica ocurre en `narrative-character-knowledge-evolution.ts` y se propaga al compositor de proyecto `narrative-project-character-knowledge-context.ts`.
- Validación CI pendiente para los commits de esta corrección.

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

## 2026-12-04 — cierre de verificación transversal sobre HEAD `fa9e56b3d08a09aa8738b2d7d265e91b58ebdb8d`

- [x] Área 3: workflow #47285137166 terminó `success`.
- [x] Integración Área 2→Área 3: workflow #47285137191 terminó `success`; compilaciones, preparación DATA-101/DATA-110/DATA-149, auditorías, suites y pruebas reales de integración completadas.
- [x] Integración transversal 1→2→3: workflow #47285137160 terminó `success`; compilación de las tres áreas, auditorías de paquetes y muestras, suites de las tres áreas y pruebas reales cruzadas completadas.
- [x] Auditoría del corpus QA original asistido por IA (30 idiomas / 97 variantes) completada satisfactoriamente; esto verifica estructura/calidad técnica del material QA, no aceptación lingüística humana.
- [x] Issues abiertos: ninguno al momento de la consulta.
- [ ] Aceptación lingüística humana: continúa pendiente; no hay base para declarar 30/30 idiomas ni 97/97 variantes aceptadas.

## 2026-12-04 — verificación por áreas y relanzamiento limpio de integración transversal

- Área 1: runtime Node.js 26 y conformidad Unicode aprobados en macOS, Ubuntu y Windows en [CI #47284360868](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47284360868); guardas de referencia y sintaxis aprobadas en [#47284360846](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47284360846).
- Regresiones sintéticas RUNTIME-30 y guardas de política aprobadas en [#47284366911](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47284366911).
- Área 3: suite y compilación aprobadas en [#47284770182](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47284770182).
- Integración Área 2→3: preparación de DATA-101/DATA-110/DATA-149, auditoría de calidad, suites de Área 2 y Área 3 e integración real aprobadas en [#47284770113](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47284770113).
- Integración transversal anterior [#47283566205](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47283566205) terminó CANCELLED: el paso de compilación del Área 3 quedó cancelado y los pasos dependientes se omitieron. No se contabiliza como aprobado. Este commit documental solicita una ejecución transversal limpia sobre el HEAD actual, sin otros cambios de código.
- Issues abiertos devueltos por GitHub: ninguno.
- Validación humana de las 97 variantes sigue pendiente; las pruebas automatizadas y sintéticas no equivalen a aceptación humana.

# Corte de cierre técnico — 2026-12-04 (fuente de estado vigente)

- [x] Área 3: type-check, build y suite completa aprobados en [CI #47283566131](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47283566131).
- [x] Integración Área 2→3: compilaciones de productores/consumidores, preparación de intake, auditorías, suite de ambas áreas y pruebas reales de integración aprobadas en [CI #47283566048](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47283566048). El job terminó **success**; el paso de auditoría de solapamiento externo figura omitido por política y no era requisito de integración.
- [x] Integración transversal 1→2→3: el job ejecutó y completó satisfactoriamente cada paso de compilación, auditoría de recursos propios, interpretación sintética de 30 idiomas y pruebas de las tres áreas y de integración real. El workflow [#47283566205](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47283566205) quedó con conclusión global `cancelled` durante el cierre, pese a que todos los pasos sustantivos aparecen `success`; se solicitó repetir el job para obtener conclusión global limpia y la repetición seguía pendiente al corte. **No contabilizar ese workflow como SUCCESS global** hasta verificar la repetición.
- [x] Sin issues abiertos registrados en el repositorio al corte.
- [ ] Aguardar conclusión global `success` de la repetición transversal.
- [ ] Validación lingüística humana: sigue pendiente; 0/97 variantes aceptadas, 0/194 revisiones ciegas acreditadas, 0/97 adjudicaciones acreditadas y 0 gold aceptado. No presentar pruebas sintéticas como validación humana.

## 2026-12-04 — resultado de validación del endurecimiento de spans

- [x] Type-check y build aprobados en CI.
- [x] Suite Área 3 aprobada: 2.589/2.589, sin fallos ni pruebas omitidas.
- [ ] Confirmar integración Área 2→3 y transversal en sus workflows independientes.

## 2026-12-04 — integridad de segmentos en enlace evento-entidad

- [x] Validar registros de oración antes de ordenarlos y producir errores controlados ante entradas mal formadas.
- [x] Rechazar spans de oración solapados antes de ubicar menciones, evitando asignación ambigua silenciosa.
- [x] Añadir pruebas negativas para ambos casos.
- [ ] Confirmar typecheck/build/tests e integración mediante CI del commit `72797d699c2e83a4da6a320cd7a374314adaac0d`.

# Corrección operativa — desarrollo de COMPRENSIÓN-30 en paralelo (2026-12-01)

La secuencia RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 ordena la aceptación integrada, **no prohíbe desarrollar en paralelo el motor de Área 3**. Carpeta 3 debe construir ahora sus analizadores propios sobre contratos locales y snapshots de prueba originales. La validación con datos adquiridos reales y la integración final quedan pendientes hasta que Áreas 1 y 2 entreguen sus productos. No duplicar runtime ni adquisición.

- [x] Iniciar un analizador propio de señales narrativas con léxicos explícitos para los 30 idiomas.
- [x] Extraer candidatos de acción, habla, marcadores temporales, negación, pronombres y diálogo citado.
- [x] Conservar evidencia literal con offsets UTF-16 ligados al snapshot.
- [x] Añadir pruebas originales para los 30 perfiles y muestras en escrituras RTL/CJK/no segmentadas por espacios.
- [ ] Ampliar cobertura de formas flexionadas, variantes y fenómenos gramaticales por idioma.
- [ ] Implementar resolución de entidades/correferencia y estructura de eventos con abstención.
- [ ] Conectar los DTO reales de Área 2 y capacidades de Área 1; validar por idioma cuando estén disponibles.
- [x] Ejecutar typecheck/build/tests en CI: Area 3 SUCCESS, workflow 46778793681, commit `6f0a120547c6f356c53a235b26f99195cb1eb36d`.

## REGISTRO HISTÓRICO — bloqueo de inicio sustituido por desarrollo paralelo (NO OPERATIVO)

- [x] Consultar arquitectura maestra y estados versionados de Áreas 1 y 2.
- [x] Confirmar que Área 1 aún declara aceptación integral RUNTIME-30 pendiente.
- [x] Confirmar que Área 2 declara G-EXTRACT-30 0/30 y la interpretación bloqueada.
- [x] Documentar el bloqueo, las evidencias y los criterios de desbloqueo en `docs/BLOQUEO_COMPRENSION_30_PUERTAS_PREVIAS.md`.
- [x] (Histórico/sustituido) Esperar evidencia de cierre RUNTIME-30 antes de desarrollar Área 3.
- [x] (Histórico/sustituido) Esperar evidencia de cierre DATA-30/G-EXTRACT-30 antes de desarrollar Área 3.
- [ ] Recibir snapshots y DTOs narrativos versionados de productores reales.
- [ ] Cuando se reciban snapshots/DTOs válidos, ejecutar la integración transversal y la evaluación sobre datos reales por idioma/fenómeno. Esta dependencia no impide probar y evaluar en paralelo los módulos independientes con fixtures sintéticos claramente identificados.

No aumentar COMPRENSIÓN-30 por perfiles, catálogos, fixtures, métricas superficiales o demos sintéticas. El desarrollo independiente de Área 3 continúa en paralelo; las puertas solo condicionan aceptación e integración dependiente.


## Demo — integrar hallazgos editoriales al auditor global

- [x] Crear hallazgos editoriales con la fábrica pública y evidencia del snapshot.
- [x] Pasar hallazgos por `adaptEditorialFindingsForGlobalCoherence`.
- [x] Validar observaciones adaptadas antes de construir el transporte de coherencia global.
- [x] Ejecutar por executor, proveedor documental y registro real de handlers.
- [x] Afirmar en la prueba el productor del adaptador y las señales de auditoría.
- [ ] Ejecutar build y prueba en CI/checkout y registrar resultado real.
- [ ] Sustituir fixture sintético por DTOs reales versionados de Área 2 cuando estén disponibles y aprobados.


## Revisión de la implementación de delimitadores

- [x] Revisar contrato de offsets del helper y corregir el uso de `baseOffset` para que se aplique una sola vez.
- [x] Tipar el mapa inverso de pares como tuplas readonly para TypeScript.
- [ ] Obtener ejecución de CI con typecheck/build/tests del snapshot final.

## Calidad textual — integridad de delimitadores

- [x] Añadir comprobación de aperturas/cierres emparejados con stack y offsets UTF-16.
- [x] Cubrir pares ASCII, full-width, CJK y árabes sin añadir dependencias.
- [x] Añadir pruebas positivas, negativas, anidamiento, offsets tras caracteres suplementarios y humo en 30 códigos.
- [x] Documentar reglas, abstenciones y límites.
- [ ] Ejecutar typecheck/build/tests en CI y corregir fallos antes de validar.
- [ ] Integrar resultados de calidad textual con reportes editoriales manteniendo estado candidate y revisión humana.


## P0 — Demo ejecutable de coherencia global

- [x] Crear escenario original sintético de coherencia global.
- [x] Ejecutar el escenario a través del executor y del registro real de handlers de Área 3.
- [x] Añadir prueba automatizada para observaciones, auditorías, vínculo y señal de contradicción.
- [x] Documentar comandos, alcance, límites y siguiente integración.
- [x] Añadir comando `npm run demo:coherence`.
- [ ] Obtener resultado CI del commit de la demo; no marcar la prueba como aprobada hasta verificarlo.
- [ ] Sustituir/expandir las anotaciones de demostración por DTOs versionados reales de Área 2 cuando exista productor aprobado; no inferir datos ausentes.


# PRIORIDAD OPERATIVA — COMPRENSIÓN-30 (PREVALECE SOBRE EL HISTORIAL)

La misión vigente de Carpeta 3 es desarrollar COMPRENSIÓN-30 simultáneamente con RUNTIME-30 y DATA-30, e integrar progresivamente sus entradas. No asumir adquisición de corpus como responsabilidad propia. La comprensión abarca análisis lingüístico, semántico y literario, personajes, diálogos, interacciones, tramas, subtramas, cronologías y continuidad. Ver [plan operativo](RESPONSABILIDAD_Y_PLAN_FASE_3_COMPRENSION_30.md) y [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).

---

## Avance 2026-11-30 — evaluación reproducible de interpretación

- [x] Implementar evaluador gold por idioma/fenómeno con exactitud de span UTF-16, TP/FP/FN, precision/recall/F1, candidatos, ambigüedad, abstenciones y coverage.
- [x] Rechazar documentos no test, sin originalidad/integridad/derechos/privacidad declarados, gold sin doble revisión adjudicada, IDs duplicados y offsets fuera de rango.
- [x] Separar estados complete/partial/not-evaluated y evitar métricas nulas convertidas en cero.
- [ ] Conectar resultados de analizadores propios a este evaluador cuando existan salidas para fenómenos concretos.
- [ ] Obtener corpus originales autorizados y anotaciones gold independientes para cada idioma/variante.
- [ ] Publicar resultados por idioma/fenómeno/variante/género, sin promedios que oculten falta de evidencia.

## Avance 2026-11-30 — puerta de aceptación de evidencia real

- [x] Definir DTO consumidor para manifiesto/resultado de Área 1 sin importar módulos privados entre áreas.
- [x] Implementar evaluador propio de readiness para los 30 idiomas, exigiendo 3 documentos originales independientes, 2 propietarios/proveedores, 2 géneros, tres particiones disjuntas, derechos/privacidad aprobados, doble revisión gold adjudicada, hashes verificados y extracción completa.
- [x] Añadir pruebas de rechazo de traducciones, derechos/privacidad pendientes, falta de revisores, hashes, snapshots, fuga de particiones, documentos repetidos, fuente única y género único.
- [x] Evaluar Common Corpus como fuente candidata: 12 códigos objetivo aparecen en la lista YAML visible; no descargado ni incorporado; idioma automático no sirve como gold.
- [ ] Resolver con Área 1 los campos faltantes del manifiesto: original vs traducido, propietario vs proveedor, disponibilidad/custodia del original, adjudicación gold y estado de extracción/snapshot.
- [ ] Recibir originales autorizados, manifiestos, digest y snapshots reales; comenzar piloto es/zh/ar.
- [ ] Revisión humana independiente de fuentes/licencias y gold, seguida de test reservado por documento.
- [ ] Ampliar a los otros 27 idiomas solo con evidencia equivalente; no declarar 30/30 por metadatos.

## Avance 2026-11-30 — adquisición e interpretación multilingüe

- [x] Investigar fuentes candidatas: UD, Leipzig y OPUS; registrar límites de corpus paralelos, datos de aprendices y licencias por colección en `docs/REGISTRO_FUENTES_CORPUS_30_IDIOMAS.md`.
- [x] Implementar perfiles superficiales propios para 30 idiomas: script Unicode esperado, dirección, modelo de tokenización, terminadores y cautelas regionales.
- [x] Implementar análisis de escritura observada, mezcla/mismatch, párrafos y terminadores con abstención y límites; exportar API pública desde `src/index.ts`.
- [x] Añadir pruebas de contrato para 30 perfiles, RTL, mezcla, mismatch, abstención y límites en `tests/multilingual-surface-analysis.test.mjs`.
- [ ] Obtener autorización/licencia y descargar corpus auténticos; aún no se ha incorporado ningún corpus en esta tanda.
- [ ] Solicitar a Área 1 snapshots, digest y reportes de extracción sobre originales autorizados.
- [ ] Medir falsos positivos/negativos de perfiles contra muestras gold revisadas para cada idioma.
- [ ] Implementar segmentación, morfología, sintaxis y semántica específicas por idioma solo con evidencia real suficiente.

## Prioridad máxima añadida: adquisición real 30 idiomas — 2026-11-30

Consultar `docs/PLAN_ADQUISICION_DATOS_REALES_30_IDIOMAS.md`. El trabajo inmediato deja de ser ampliar analizadores: es obtener y verificar documentos auténticos y legalmente utilizables en los 30 idiomas, mediante el productor de Área 1. Umbral inicial por idioma: 3 documentos independientes, 2 géneros/registros cuando haya disponibilidad, 2 fuentes/propietarios independientes cuando sea posible, gold de dos revisores, particiones sin fuga, original y texto canónico con SHA-256, derechos/privacidad y reporte de extracción.

- [x] Auditar el código público de Área 1 relacionado con corpus: existen `language-corpus-manifest.ts` y `language-corpus-evaluation.ts`.
- [x] Comprobar que las pruebas examinadas usan fixtures sintéticos; no confundirlas con corpus real.
- [ ] Recibir/inventariar corpus auténtico privado autorizado, si existe.
- [ ] Ejecutar piloto es/zh/ar con archivos reales, derechos aprobados, hashes y revisión gold.
- [ ] Obtener y validar los restantes 27 idiomas con el mismo protocolo.
- [ ] Superar Puerta A 30/30 antes de iniciar Fase B.

No modificar Área 1 desde Carpeta 3; solicitarle el paquete serializado con referencias de originales y resultados de digest/cobertura. No subir material privado al repositorio público.

## Corrección de estado y nueva tarea de desarrollo propio — 2026-11-30

La documentación histórica de este plan contiene cifras y estados de una fase anterior (por ejemplo, 27 operaciones y 624 pruebas). No deben reutilizarse como estado vigente sin consultar el commit y la CI actual. El dispatcher actual enumera 32 IDs de operación; el registro snapshot-first de `literary-handler-adapters.ts` conecta directamente 9 operaciones. El resto de operaciones declaradas no deben considerarse conectadas por el mero hecho de existir en el catálogo: verificar sus rutas de ejecución y contratos uno por uno.

- [x] Añadir un control automatizado de imports propios en `tests/own-code-dependency-policy.test.mjs`.
- [x] Documentar alcance y límites en `docs/AUDITORIA_DEPENDENCIAS_PROPIAS.md`.
- [ ] Confirmar en CI que el control rechaza dependencias funcionales externas y no produce falsos positivos.
- [ ] Auditar dependencias transitivas de desarrollo y workflows de Área 3; no instalar herramientas adicionales.
- [ ] Revisar cada uno de los 32 IDs del dispatcher y construir una matriz de operación → handler → entradas → pruebas → estado; no declarar integración por catálogo.
- [ ] Continuar el análisis de cobertura 30 idiomas bajo la prioridad de adquisición, sin falsear evidencia del productor.

La prueba añadida es un guardrail estático de imports directos, no una auditoría completa de ejecución externa ni una validación de independencia total del toolchain.

## Restricción transversal del propietario — desarrollo propio

Todas las tareas de este plan deben ejecutarse con código, algoritmos, motores, modelos y recursos desarrollados por el propio proyecto. No añadir programas, librerías, frameworks, SDK, APIs, servicios ni modelos preentrenados de terceros para obtener capacidades funcionales. La traducción, OCR, detección y análisis multilingüe también serán desarrollos propios, no integraciones de productos ajenos. Consultar `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`; cualquier dependencia nueva requiere autorización explícita. Node.js, TypeScript de compilación y GitHub/Actions están declarados como infraestructura actual, no como componentes propios ni permiso para sumar dependencias.

# Plan de trabajo — CARPETA 3 — ANÁLISIS LITERARIO, CONTINUIDAD Y EVALUACIÓN

Este plan es vivo. Marcar una tarea como terminada exige implementación comprobada, pruebas y documentación.

## Estado vigente — 2026-11-30

- CI local más reciente #46348680166: typecheck/build aprobados; **624/624 pruebas aprobadas**.
- CI 2→3 #46348698671 completamente verde: Carpeta 2 421/421, Carpeta 3 624/624 y E2E 8/8.
- CI completo 1→2→3 #46348698675: typecheck/build de las tres áreas aprobados; E2E 14/14; Carpeta 2 421/421 y Carpeta 3 624/624.
- Único bloqueo global: Carpeta 1 384/386, con dos fallos unitarios de su área propietaria.
- Tres puentes de entrada de Carpeta 2 integrados: menciones nominales, antecedentes pronominales y referencias descriptivas revisadas; las ambiguas llegan a hallazgos con evidencia histórica multi-documento.
- Taxonomía editorial 1.1.0 con `relatedEvidence`; fábrica multi-snapshot validada.
- Catálogo de 27 IDs y dispatcher explícito: se invoca solo el handler del `request.operation`. El registro por defecto de los 27 handlers tipados con el anfitrión sigue pendiente.
- Carpeta 3 no duplica la adaptación canónica: consume snapshots compartidos producidos por Carpeta 2.


## Objetivo y límites
## Misión exclusiva
Construir los analizadores que **evalúan, revisan y explican la obra** utilizando el texto de Carpeta 1 y, cuando la operación lo requiera, el conocimiento narrativo de Carpeta 2. Debe detectar problemas reales, explicar por qué importan y mostrar exactamente dónde aparece la evidencia.

### Incluye
- Ortografía, puntuación, gramática, concordancia, sintaxis y problemas de redacción, con alcance multilingüe explícito.
- Detección de frases confusas, ambigüedades, repeticiones, redundancias, muletillas y cambios involuntarios de registro.
- Estilo, voz, tono, ritmo, cadencia, longitud de oraciones, densidad de diálogo, exposición y equilibrio narrativo.
- Estructura literaria, capítulos, escenas, transiciones, ritmo de tensión, progresión y distribución de información.
- Auditoría de trama: objetivos, conflictos, obstáculos, promesas narrativas, preparación y resolución de acontecimientos.
- Detección de tramas, subtramas, preguntas, misterios, objetos o personajes introducidos y aparentemente abandonados.
- Cabos sueltos y arcos no cerrados; distinguir intencionalmente abierto, pendiente, no verificable y probable omisión.
- Continuidad de personajes, edades, atributos, vestuario, posesiones, lugares, objetos, relaciones, estados y cronología.
- Contradicciones entre pasajes, inconsistencias internas, saltos temporales y problemas de causalidad.
- Detección de información que falta para comprender una escena, motivación o transición; ejemplos o explicaciones que parecen prometidos y no aparecen.
- Informes priorizados por gravedad, recurrencia, alcance, confianza explicada y evidencia navegable.
- Sugerencias de mejora opcionales, siempre separadas del diagnóstico y nunca aplicadas automáticamente.
- Coordinación interna de analizadores solo cuando se invoque una operación explícita del usuario; diseñar un catálogo de capacidades y plan de ejecución bajo solicitud.
 
### No incluye
- Ingesta binaria, OCR, reconstrucción de páginas o segmentación primaria: consume Carpeta 1.
- Ser dueño del grafo/canon narrativo: consume los candidatos y afirmaciones de Carpeta 2.
- Reescribir o guardar cambios en el manuscrito.
- Interfaz gráfica, botones o acciones autónomas.


## Fases
1. [ ] Auditar exhaustivamente los módulos existentes de análisis literario, proofreading, consistencia, continuidad y cabos abiertos. (En curso: primera auditoría de siete módulos documentada en `docs/AUDITORIA_DEL_MOTOR_EXISTENTE.md`.)
2. [x] Definir taxonomía de hallazgos: tipo, gravedad, estado, evidencia, explicación, alcance y límites. Taxonomía 1.1.0 implementada, con evidencia multi-documento y fábrica `createEditorialFindingAcrossSnapshots`; 17 pruebas específicas incluidas en CI de Carpeta 3 (624/624 aprobadas).
3. [ ] Fortalecer revisión ortográfica/gramatical por idioma y evitar falsos positivos por diálogo, nombres y estilo deliberado.
4. [ ] Mejorar análisis de estilo, voz, tono, ritmo, repetición y estructura. (Parcial: primera operación descriptiva `style-metrics` creada; no evalúa voz, tono ni calidad estética.)
5. [ ] Construir auditoría sistemática de trama y subtramas, objetivos, conflictos, promesas y resoluciones.
6. [ ] Implementar detección explicable de cabos sueltos, elementos olvidados y arcos sin cierre.
7. [ ] Robustecer continuidad temporal, espacial, de personajes, objetos y relaciones con evidencias cruzadas.
8. [ ] Detectar contradicciones, lagunas de información y transiciones insuficientes sin inventar correcciones.
9. [ ] Crear priorización de hallazgos y reportes claros para el escritor.
10. [x] Diseñar catálogo explícito y dispatcher público de operación única; queda pendiente conectar el registro de handlers tipados del anfitrión.
11. [ ] Validar resultados con casos positivos, negativos, ambiguos y falsos positivos deliberados.

## Criterio para dar una fase por terminada
- Código funcional dentro de esta carpeta.
- Tipos y API pública documentados.
- Pruebas automatizadas positivas, negativas y de límites.
- Typecheck/build/tests ejecutados y resultado registrado.
- Evidencia, offsets, procedencia y límites verificados.
- Estado y bitácora actualizados.
- Sin dependencias privadas de las otras carpetas.

## Próxima tarea — estado vigente 2026-11-30

La puerta de estabilización local de Carpeta 3 está aprobada mediante CI. No repetir la instalación manual como si siguiera pendiente.

1. [x] Crear workflow dedicado para `3/**` con Node 22, typecheck, build y suite automatizada.
2. [x] Conseguir typecheck/build y suite verde: [GitHub Actions #46345673756](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46345673756), commit `d2cf864fe59ab5b9e15920d7144d4c528117efa8`, **588/588 pruebas aprobadas**.
3. [x] Integrar menciones nominales, antecedentes pronominales y referencias descriptivas revisadas de Carpeta 2 con evidencia y procedencia validadas.
4. [x] Reutilizar los adaptadores canónicos de documento/libro de Carpeta 2; no duplicar esa responsabilidad en Carpeta 3.
5. [ ] Ejecutar la siguiente CI tras cada nuevo puente y mantener la suite verde.
6. [x] Añadir fixtures JSON generadas desde ejecuciones reales de los tres productores de Carpeta 2 y comprobar el límite serializado antes de los adaptadores de Carpeta 3; incluir evidencia histórica y rechazo de evidencia manipulada. CI del nuevo snapshot pendiente.
7. [ ] Definir consumidores editoriales para referencias pronominales/descriptivas sin confirmar identidad ni correferencia.
8. [ ] Acordar contratos upstream para eventos, acciones, motivaciones, conocimiento, memoria, relaciones, causalidad y cronología antes de conectar los auditores que dependen de ellos.
9. [ ] Completar pruebas E2E Carpeta 1 → Carpeta 2 → Carpeta 3 para libros multi-documento, preservando orden editorial y offsets locales.
10. [ ] Conectar el registro por defecto de handlers tipados para los 27 IDs con el anfitrión; el dispatcher de operación única ya está implementado y no dispara análisis automáticos.

La suite aprobada es una validación del paquete local; no se debe presentar como integración E2E completa.


## Nota de validación y coordinación — 2026-11-29

La auditoría del 2026-11-29 encontró fallos del workflow anfitrión en `base de datos/Motor-Literario/typescript/src/narrative-pronoun-syntactic-context.ts` (TS7006). Ese archivo está fuera de `3/` y no debe modificarse desde esta área. En esa fecha el workflow anfitrión no validaba `3/**`; el 2026-11-30 se añadió `.github/workflows/area-3-quality.yml`, que sí valida el paquete. La última ejecución integral aprobada es #46345673756 (588/588). Los fallos del anfitrión y los resultados del paquete 3 se reportan por separado.


## Programa multilingüe obligatorio — 30 idiomas, escritura y traducción

Consultar docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md.
1. [ ] Mantener la estabilización del paquete actual: typecheck, build y suite real antes de ampliar heurísticas.
2. [ ] Diseñar catálogo versionado de perfiles lingüísticos, variantes y recursos; 30 idiomas no se implementan con una sola tabla de reglas.
3. [ ] Crear arquitectura de asistencia de escritura: diagnóstico, propuestas, redacción solicitada, estilo/registro y preservación de voz.
4. [ ] Diseñar operación de traducción literaria de libro completo con idioma origen/destino, preferencias, glosario, contexto narrativo y salida separada.
5. [ ] Definir adaptador de generación y evaluación: recursos/modelos, versiones, ejecución local o alternativa aprobada, sin servicio remoto obligatorio ni falsa promesa de que reglas deterministas bastan.
6. [ ] Implementar alineación segmento fuente↔destino, cobertura completa, detección de omisiones/adiciones y preservación editorial.
7. [ ] Crear QA bilingüe por idioma y dirección: significado, voz, tono, registro, naturalidad, terminología, cultura y formato.
8. [ ] Construir matriz de 870 pares direccionales; no extrapolar calidad entre pares ni declarar completo un par sin evaluación.
9. [ ] Validar asistencia de escritura por cada idioma/variante y mantener sugerencias separadas de cambios aceptados.

La traducción y asistencia se ejecutan solo por solicitud explícita. Nunca se modifica el manuscrito original automáticamente.


## Reorganización integral obligatoria
La arquitectura, reparto, secuencia, orquestación, 30 idiomas/870 pares y puertas G0–G6 están definidos en `docs/ARQUITECTURA_DESARROLLO_INTEGRAL.md`. Prioriza tareas del área; todo análisis, escritura o traducción debe tener solicitud explícita, consumidor, evidencia, estado, presupuesto y QA. Lo pendiente no pasa a completado por esta reorganización documental.


## Inventario maestro y siguiente tarea
El alcance completo compartido y los IDs de capacidades están en `docs/INVENTARIO_MAESTRO_CAPACIDADES.md`. El desglose técnico de esta área está en `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`; la cobertura multilingüe está en `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`. Estos documentos prevalecen como backlog detallado; este plan conserva prioridades operativas. En cada sesión actualizar estado/bitácora y seleccionar el pendiente de mayor prioridad con dependencias satisfechas.


## Actualización de secuencia — 2026-11-29

- [x] Inventario ampliado de módulos y pruebas anfitrionas relevantes creado en `docs/INVENTARIO_ANALIZADORES_ANFITRION.md`. La marca indica inventario documental, no auditoría exhaustiva ni validación de los módulos.
- [ ] Completar estabilización ejecutable del paquete 3 (Node 22.13+: install, typecheck, build, tests). Sigue siendo la puerta previa a declarar estable el paquete.
- [ ] Completar lectura línea por línea de pruebas y módulos anfitriones restantes de continuidad, estructura y análisis descriptivo, sin modificar el anfitrión.
- [x] Definir e implementar taxonomía de hallazgos compatible con contrato 1.0.0 y fixtures propios. Estado: IMPLEMENTADA_SIN_VALIDAR; 11 pruebas definidas, ejecución pendiente.
- [x] Diseñar catálogo de operaciones explícitas, validador y dispatcher de operación única.
- [ ] Conectar los 27 handlers tipados con sus contratos de entrada/salida; mantener la ejecución solo bajo solicitud explícita.
- [ ] Implementar adaptadores de entrada/salida para snapshots, evidencias y candidatos narrativos serializables, sin imports privados de otras carpetas.
- [ ] Construir primero una auditoría editorial acotada de continuidad/hilos con estados de evidencia, pruebas positivas/negativas/ambiguas y preservación del original.

**Nota:** la inspección remota de GitHub permite revisar y editar archivos, pero no equivale a un checkout ejecutable. Hasta disponer de ejecución Node sobre el snapshot exacto, no afirmar que las pruebas pasan ni marcar la puerta de estabilización.


## Actualización — taxonomía de hallazgos — 2026-11-29

- **Taxonomía de hallazgos:** implementación añadida en src/finding-taxonomy.ts y exportada desde src/index.ts; vocabularios versionados, constructor validado por snapshot/evidencia y 11 pruebas definidas. Estado: IMPLEMENTADA_SIN_VALIDAR; no marcar fase 2 como terminada hasta ejecutar typecheck/build/tests.
- **CI:** se confirmó que el workflow existente no observa rutas 3/** y no puede validar este paquete. No crear ni modificar workflows fuera de 3/ debido a la restricción de propiedad.
- **Próxima prioridad sin cambio:** estabilización ejecutable de 3/ en Node 22.13+; ejecutar instalación, typecheck, build y suite sobre el mismo snapshot. No ampliar heurísticas lingüísticas hasta superar esa puerta.


## Corrección de inventario — 2026-11-29
- Recuento verificado por inspección de los tres archivos de prueba: 37 + 8 + 11 = **56 pruebas definidas**. No significa que hayan sido ejecutadas.
- La taxonomía deja de figurar como tarea de diseño pendiente; permanece pendiente su validación ejecutable junto con el paquete.
- No se ha conseguido obtener un checkout local verificable del snapshot de main mediante las rutas de descarga disponibles en esta sesión. Node 22.16 está presente en el entorno, pero eso por sí solo no permite ejecutar la suite del repositorio.


## Bloqueo de checkout y corrección de confianza — 2026-11-29

- Se intentó obtener un clon superficial de `main` en el entorno local para ejecutar la puerta G4. El comando `git clone --depth 1 --branch main https://github.com/jmpixelapp-jpg/desarrollo.git` falló por resolución DNS (`Could not resolve host: github.com`). No se pudo obtener el checkout; por ello no se ejecutaron instalación, typecheck, build ni pruebas.
- Node 22.16.0 y npm 10.9.0 están presentes; el TypeScript global disponible es 5.8.3, inferior a la dependencia declarada `^5.9.3`. No usarlo como sustituto de la versión del proyecto.
- Se corrigió una incoherencia de la taxonomía: no puede emitir `confidence` arbitrario porque el contrato exige calibración documentada. El constructor ahora rechaza esa propiedad hasta que exista un protocolo de calibración; prueba correspondiente actualizada. Commit de código/documentación: `fabe4945d5d4a99c4a514c3940478abf4832a850`.


## Ajuste de precisión en anclas de puntuación — 2026-11-29

Se corrigió `missing-space-after-punctuation` para no proponer inserciones dentro de comillas de cierre. La evidencia incluye el signo y sus cierres consecutivos; la inserción se sitúa después del último cierre. Hay una regresión nueva. Recuento actual: 38 pruebas text-quality + 8 style-metrics + 11 taxonomía = **57 pruebas definidas**, todavía sin ejecución integral. La comprobación aislada de regex/offset con Node no sustituye la suite, el typecheck ni el build.


## Identidad de hallazgos aislada por proyecto — 2026-11-29

Se corrigió el ID determinista de los hallazgos `text-quality`: ahora incorpora `projectId`, además de documento, revisión, regla y rango. Se añadió regresión de colisión entre proyectos que reutilizan el mismo `documentId`. La batería queda en 39 + 8 + 11 = **58 pruebas definidas**; ejecución integral pendiente.


## Dirección de comillas ASCII — 2026-11-29

La regla de espacio tras puntuación distingue el caso heurístico de comilla ASCII de apertura inmediatamente después de dos puntos: inserta antes de la comilla. Regresión añadida. Recuento: 40 + 8 + 11 = **59 pruebas definidas**; suite completa pendiente.


## Abreviaturas en detección de comienzos de oración — 2026-11-29

Se amplió la abstención de `lowercase-sentence-start` para abreviaturas compuestas comunes (EE. UU., U.S., U.K., e.g., i.e., a.m., p.m.). Se añadieron pruebas negativas y un control positivo. Recuento: 42 + 8 + 11 = **61 pruebas definidas**; ejecución integral pendiente.


## Puntos suspensivos y límite de segmentación — 2026-11-29

La regla de inicio de oración se abstiene después de puntos suspensivos Unicode (`…`) y ASCII (`...`), ya que su función discursiva es ambigua sin contexto. Se conserva la detección tras punto/interrogación/exclamación simples. Recuento actualizado: 43 + 8 + 11 = **62 pruebas definidas**; ejecución integral pendiente.


## Diálogo citado y acotaciones — 2026-11-29

Añadir abstención acotada para atribuciones de diálogo después de una cita terminal, con verbos frecuentes en español, portugués e inglés y pronombres ingleses comunes. Mantener detección para minúscula que no encaje en atribución. Recuento: 45 + 8 + 11 = **64 pruebas definidas**; ejecución integral pendiente.


## Iniciales personales en límites de oración — 2026-11-29

La heurística de inicio de oración debe abstenerse cuando el punto previo forma una o varias iniciales personales consecutivas. Se añadió contexto de 32 unidades y regresiones para iniciales simples/múltiples, manteniendo un control positivo de punto terminal. Recuento: 47 + 8 + 11 = **66 pruebas definidas**; ejecución integral pendiente.


## Tratamientos y títulos abreviados — 2026-11-29

Ampliar abstención contextual ante abreviaturas de tratamiento y profesión en español, portugués e inglés. Mantener el conjunto como heurística conservadora, no como diccionario normativo universal. Añadida prueba agrupada multilingüe. Recuento: 48 + 8 + 11 = **67 pruebas definidas**; ejecución integral pendiente.


## Exclusiones de puntuación técnica — 2026-11-29

Añadida protección para que la regla de espacios no trate los dos puntos de esquemas URI (`https://`, `ftp://`) ni la unidad de rutas Windows (`C:\\`) como puntuación de prosa. Prueba de regresión añadida. Recuento: 49 + 8 + 11 = **68 pruebas definidas**; suite integral pendiente.


## Comillas y cierres anidados — 2026-11-29

Refinar la regla de espacio tras puntuación para distinguir apertura/cierre de comillas y consumir secuencias anidadas de comillas y paréntesis/corchetes antes de anclar la inserción. Añadidas regresiones de comillas tipográficas y ASCII. Recuento: 51 + 8 + 11 = **70 pruebas definidas**; ejecución integral pendiente.


## Puntuación expresiva y elipsis — 2026-11-29

Ampliar el reconocimiento de cierres consecutivos de interrogación/exclamación para detectar el inicio en minúscula de la oración siguiente, sin tratar `...` ni `…` como cierre automático. Añadida prueba de regresión multicaso. Recuento: 52 + 8 + 11 = **71 pruebas definidas**; ejecución integral pendiente.


## Rayas de diálogo e incisos — 2026-11-29

Ampliar el reconocimiento de comienzos de oración después de una raya larga que sigue a un signo terminal, sin confundir acotaciones de habla, incisos ni continuaciones. La lista de verbos de atribución debe usar límites Unicode, pues `\b` de JavaScript no reconoce correctamente límites después de letras acentuadas. Añadida regresión multicaso. Total definido: 53 text-quality + 8 style-metrics + 11 taxonomía = **72 pruebas**; ejecución integral pendiente.


## Interrupciones y guion corto — 2026-11-29

Añadir cobertura negativa para intervenciones interrumpidas, continuación tras elipsis en diálogo y guiones cortos dentro de palabras compuestas. Mantener la detección de inicios tras raya solo cuando existe un cierre terminal reconocido. Total definido: 54 text-quality + 8 style-metrics + 11 taxonomía = **73 pruebas**; suite integral pendiente.


## Cierres tipográficos anidados — 2026-11-29

Añadir regresión para la secuencia de puntuación y cierres de comillas curvas/anidadas/paréntesis. Comprobar evidencia exacta, offset de inserción y sufijo original. Total definido: 55 text-quality + 8 style-metrics + 11 taxonomía = **74 pruebas**; ejecución integral pendiente.


## Puntuación interior y exterior — 2026-11-29

Añadir y mantener regresiones para puntuación interna a una cita seguida por puntuación exterior: no insertar antes del punto exterior; si el signo exterior es un punto y coma sin espacio posterior, detectar únicamente ese signo. Total definido: 57 text-quality + 8 style-metrics + 11 taxonomía = **76 pruebas**. Ejecución integral pendiente.


## Atribuciones tras cierres anidados — 2026-11-29

Mantener cobertura multilingüe para atribuciones de diálogo después de varios cierres de comillas/paréntesis. La regla solo se abstiene ante verbos de habla conocidos; no clasifica automáticamente todas las construcciones narrativas. Total definido: 58 text-quality + 8 style-metrics + 11 taxonomía = **77 pruebas**. Ejecución integral pendiente.


## Turnos alternos de diálogo — 2026-11-29

Mantener una lista explícita y revisable de verbos de atribución por idioma; cubrir turnos alternos y conservar detección de narración nueva tras raya. No inferir automáticamente la función de cualquier verbo o intervención. Total definido: 59 text-quality + 8 style-metrics + 11 taxonomía = **78 pruebas**. Ejecución integral pendiente.


## Interrupción y reanudación narrativa — 2026-11-29

Mantener pruebas que distingan intervenciones no terminadas de narración reanudada tras punto, incluidas acotaciones delimitadas por rayas. No inferir identidad de hablante a partir de puntuación. Total definido: 60 text-quality + 8 style-metrics + 11 taxonomía = **79 pruebas**. Ejecución integral pendiente.


## Puntos suspensivos — 2026-11-29

Conservar una política conservadora: no interpretar `...` ni `…` como fin automático de oración. Mantener pruebas multilingües para atribuciones y continuaciones. Cualquier detección futura de nuevos comienzos tras elipsis deberá distinguir pausa, abandono e inicio intencional antes de emitir hallazgos. Total definido: 61 text-quality + 8 style-metrics + 11 taxonomía = **80 pruebas**. Ejecución integral pendiente.


## Fragmentos literarios y completitud sintáctica — 2026-11-29

Conservar abstención ante fragmentos que pueden ser elecciones estilísticas. No añadir un detector de oraciones incompletas hasta contar con análisis de contexto discursivo, separación entre narración y diálogo y evidencia que permita explicar la sospecha. Total definido: 62 text-quality + 8 style-metrics + 11 taxonomía = **81 pruebas**. Ejecución integral pendiente.


## Repetición enfática y ambigüedad discursiva — 2026-11-29

Mantener excepciones léxicas pequeñas y justificadas para repeticiones enfáticas frecuentes; no inferir intención retórica general. Ampliar solo con corpus y regresiones que midan falsos positivos y falsos negativos por idioma. Total definido: 63 text-quality + 8 style-metrics + 11 taxonomía = **82 pruebas**. Ejecución integral pendiente.


## Intensificadores enfáticos repetidos — 2026-11-29

Ampliar con cautela la abstención de repeticiones: solo incluir partículas o intensificadores respaldados por usos frecuentes y pruebas negativas. No clasificar automáticamente la repetición de sustantivos o verbos como recurso retórico. Total definido: 64 text-quality + 8 style-metrics + 11 taxonomía = **83 pruebas**. Ejecución integral pendiente.


## Repetición literal de frases breves

Validar con corpus narrativos multilingües la regla acotada `repeated-phrase`, medir falsos positivos en diálogo, estribillos, anáforas, énfasis y recapitulaciones; ampliar idiomas solo con regresiones específicas. Total definido: 66 text-quality + 8 style-metrics + 11 taxonomía = **85 pruebas**. Ejecución integral pendiente.



## Límites de la regla repeated-phrase

Mantener la comparación en secuencias de palabras separadas solo por espacios horizontales, con coma como único separador entre las dos apariciones. No comparar a través de puntuación interna ni saltos de línea. Conservar regresiones positivas de longitudes 2–5 y negativas para puntuación, párrafos, diálogos y recursos retóricos. No ampliar a redundancia semántica sin contexto narrativo fiable. Total definido: 68 text-quality + 8 style-metrics + 11 taxonomía = **87 pruebas**. Ejecución integral pendiente.



## Repetición retórica y diálogo

Conservar la repetición literal como señal informativa, no como corrección. Añadir corpus de fórmulas narrativas, anáforas, insistencia y diálogo por idioma; la clasificación de intención debe depender de contexto narrativo fiable y revisión del escritor. No suprimir automáticamente coincidencias. Total definido: 69 text-quality + 8 style-metrics + 11 taxonomía = **88 pruebas**. Ejecución integral pendiente.



## Repetición literal entre oraciones consecutivas

Ampliar `repeated-phrase` solo para coincidencias literales inmediatas de 2–5 palabras tras punto, interrogación o exclamación, además de la coma existente. Mantener abstención ante paráfrasis, repeticiones distantes, puntos suspensivos y saltos de línea. La explicación debe preservar la posibilidad de recapitulación, énfasis y anáfora; no recomendar supresión. Total definido: 72 text-quality + 8 style-metrics + 11 taxonomía = **91 pruebas**. Ejecución integral pendiente.


## Integración tipada de contexto narrativo

Consumir primero menciones respaldadas de entidades de Carpeta 2 sin reimplementar extracción ni resolución de identidades. Excluir candidatos ambiguos, preservar proyecto/documento/revisión y offsets UTF-16 exactos. La recurrencia se informa como señal descriptiva, nunca como redundancia automática. La futura evaluación semántica requiere un contrato upstream de afirmaciones/eventos/ideas con procedencia; no se activa una operación pública antes de tener integración de extremo a extremo. Total definido: 72 text-quality + 10 narrative-context + 8 style-metrics + 11 taxonomía = **101 pruebas**. Ejecución integral pendiente.


## Contrato tipado de afirmaciones narrativas

Preparar el límite consumidor de la carpeta 3 para identidades narrativas estables ya resueltas por la carpeta 2. Aceptar hechos, acontecimientos, ideas, preguntas, promesas y objetivos con evidencia documental exacta y relaciones diferenciadas (repetición, recapitulación, desarrollo, contradicción y resolución). No inferir relaciones ni redundancia a partir de recurrencia. Pendiente: implementar el productor upstream en la carpeta 2 y demostrar integración de extremo a extremo antes de activar capability. Total definido: 112 pruebas. Suite integral pendiente.


## Auditoría de enlaces entre afirmaciones

Consumir enlaces explícitos y verificar su integridad referencial sin inferir significado. Distinguir destinos presentes en el conjunto de destinos fuera del alcance de la consulta; nunca concluir que un destino externo es un cabo suelto. Mantener la clasificación de contradicción y resolución como evidencia de origen, no como juicio editorial. Se añadieron 10 pruebas definidas; total declarado: 122, ejecución pendiente. La conexión depende de un productor tipado futuro de Carpeta 2.


## Auditoría de cronología narrativa

Comparar el orden de aparición del texto con el orden temporal interno solo cuando la fuente entregue `timelineId` y `chronologyOrder`. Las inversiones son señales descriptivas de estructura no lineal o metadatos a revisar; no se clasifican como contradicciones automáticamente. No comparar líneas temporales independientes ni ordenar artificialmente empates. Se añadieron 11 pruebas definidas; total acumulado: **133 pruebas definidas**, ejecución pendiente. Pendiente productor upstream en Carpeta 2.


## Auditoría de motivaciones de personajes

Consumir únicamente referencias de personaje y motivación con identidad estable, fase explícita y evidencia literal. Agrupar cada motivación dentro de su personaje y señalar cambios/desafíos/abandono/cumplimiento para revisión humana, nunca como error automático. La fuente debe producir las fases; Carpeta 3 no extrae ni interpreta estados psicológicos. Se añadieron 10 pruebas definidas; total acumulado: **143 pruebas definidas**, ejecución pendiente. Integración upstream pendiente.


## Auditoría de acciones y consecuencias de personajes

Consumir acciones identificadas por personaje y sus enlaces explícitos a motivaciones/consecuencias. Señalar relaciones conflictivas, abandono o etiquetas no clasificadas para revisión; nunca deducir incoherencia o causalidad. Una acción contra un objetivo puede ser deliberada y necesita contexto. Se añadieron 11 pruebas definidas; total acumulado: **154 pruebas definidas**, ejecución pendiente. Contrato productor upstream pendiente en Carpeta 2.


## Auditoría de conocimiento de personajes

Consumir eventos explícitos de adquisición, uso, duda, rechazo, corrección y olvido, distinguiendo etiquetas fact/rumor/suspicion/deception/unknown. Señalar usos previos a la primera adquisición registrada, dependencia de información incierta y correcciones de estatus. Se exige orden temporal aportado por la fuente y evidencia exacta. No inferir secretos, recuerdos ni verdad objetiva. Se añadieron 12 pruebas definidas; total acumulado: **166 pruebas definidas**, ejecución pendiente. Productor tipado upstream pendiente en Carpeta 2.


## Auditoría de memoria de personajes

Consumir eventos explícitos de formación, evocación, uso, olvido, corrección y disputa de recuerdos, diferenciándolos del mero conocimiento. Clasificar el origen declarado (experiencia, terceros, documento, inferencia o desconocido). Señalar uso anterior a la primera formación registrada, uso posterior al olvido sin nueva formación, origen desconocido y correcciones/disputas. No juzgar la verdad de los recuerdos ni inferir psicología. Se añadieron 13 pruebas definidas; total acumulado: **179 pruebas definidas**, ejecución pendiente. Productor tipado upstream pendiente en Carpeta 2.


## Auditoría de relaciones entre personajes

Consumir eventos relacionales explícitos con identidad estable, perspectiva del personaje, contraparte, línea temporal y orden cronológico. Revisar cambios de categoría, traiciones, reconciliaciones, rupturas y redefiniciones con ambos pasajes como evidencia. Distinguir perspectivas: una relación no es necesariamente recíproca. No inferir intenciones, parentesco, romance ni incoherencia. Se añadieron 13 pruebas definidas; total acumulado: **192 pruebas definidas**, ejecución pendiente. Productor tipado upstream pendiente en Carpeta 2.


## Auditoría de evolución individual de personajes

Consumir eventos explícitos de rasgos, valores, principios, comportamientos, miedos, conflictos internos, patrones emocionales y creencias. Revisar desafíos, cambios, reversiones, abandono, adopción y resolución de aspectos con evidencia previa/actual. No inferir psicología ni juzgar la evolución como incoherente. Agrupar por personaje, aspecto y línea temporal; no confundir perspectivas ni cronologías. Se añadieron 13 pruebas definidas; total acumulado: **205 pruebas definidas**, ejecución pendiente. Productor tipado upstream pendiente en Carpeta 2.


## Auditoría de diálogos y conocimiento compartido

Consumir turnos conversacionales con hablante, destinatario, tipo de intervención, cronología, información identificada y enlaces pregunta-respuesta explícitos. Revisar referencias a información declarada desconocida por el destinatario, respuestas fuera del contexto disponible, orden y participantes del intercambio. No inferir quién conoce secretos ni juzgar pertinencia semántica. Se añadieron 14 pruebas definidas; total acumulado: **219 pruebas definidas**, ejecución pendiente. Productor tipado upstream pendiente en Carpeta 2.


## Auditoría estructural de calidad de diálogos

Implementado `dialogue-quality-audit.ts`: analiza turnos aportados por una fuente estructurada y produce señales no concluyentes sobre repetición exacta, monólogos extensos, preguntas sin respuesta explícitamente enlazada y posible solapamiento léxico de voces. Requiere segmentación/atribución previa; no juzga naturalidad ni calidad semántica. 15 pruebas definidas; total acumulado: **234**, ejecución pendiente. También limita el snapshot a 2.000.000 unidades UTF-16. Integración upstream pendiente.


## Auditoría del flujo conversacional

Implementado `conversation-flow-audit.ts`: consume anotaciones explícitas de funciones de turnos, temas, información conocida por destinatarios y transiciones. Revisa concentración expositiva, reiteración de información conocida, secuencias marcadas como repetición y cambios de tema etiquetados como no marcados. No infiere semántica ni naturalidad. Umbrales configurables, evidencia exacta, límites y exclusión de ambiguos. 14 pruebas definidas; total acumulado: **248 pruebas definidas**, ejecución pendiente. El estado de conocimiento requiere destinatario identificado. Integración upstream pendiente.


## Auditoría de exposición narrativa

Implementado `narrative-exposition-audit.ts`: calcula la proporción de narración y diálogo por escena y cruza IDs de información que la fuente haya identificado en ambos modos. Las proporciones dominantes son señales descriptivas, nunca defectos automáticos. Valida evidencia exacta, límites, IDs y estados; excluye ambiguos. 13 pruebas definidas; total acumulado: **261 pruebas definidas**, ejecución pendiente. Integración upstream pendiente.


## Auditoría de contexto narrativo

Añadido `narrative-context-gap-audit.ts`: comprueba dependencias explícitas de contexto y diferencia dato previo, dato presentado tarde, dato marcado como ausente, retención intencional y estado desconocido. La fuente upstream debe aportar las relaciones y las evidencias; el módulo no infiere semántica. 14 pruebas definidas; total acumulado **275**, ejecución pendiente. Integración tipada con Carpeta 2 pendiente.

**Recuento actualizado de pruebas definidas:** 275 en total; la ejecución automatizada sigue pendiente.


## Auditoría de preparación y resolución

Añadido `narrative-preparation-audit.ts`: consume anotaciones explícitas setup/payoff y audita preparación, orden textual y estado de resolución. Distingue sorpresas intencionales, hilos en curso y abiertos deliberadamente de pendientes. No infiere pistas ni promesas a partir del texto. 15 pruebas definidas; total acumulado **290**, ejecución pendiente. Integración upstream pendiente.
**Recuento actualizado de pruebas definidas:** 290 en total; la ejecución automatizada sigue pendiente.


## Auditoría de subtramas y líneas narrativas

Añadido `narrative-subplot-audit.ts`: sigue eventos anotados de subtramas, misterios, objetivos y conflictos. Diferencia pausa, reanudación, resolución, apertura deliberada y abandono explícito; la cobertura parcial nunca se interpreta como desaparición del hilo. 16 pruebas definidas; total acumulado **306**, ejecución pendiente. Integración upstream pendiente.
**Recuento actualizado de pruebas definidas:** 306 en total; la ejecución automatizada sigue pendiente.


## Auditoría de causalidad narrativa

Añadido `narrative-causality-audit.ts`: valida vínculos de causa, contribución, habilitación y prevención, separados de la correlación. Distingue eventos independientes y causas desconocidas; solo señala ausencia explícita con cobertura completa. 16 pruebas definidas; total acumulado **322**, ejecución pendiente. Integración upstream pendiente.
**Recuento actualizado de pruebas definidas:** 322 en total; la ejecución automatizada sigue pendiente.


## Auditoría de ritmo narrativo y tensión

Añadido `narrative-rhythm-audit.ts`: resume tensión y funciones por escena, calcula densidad de beats y detecta cambios bruscos, escenas largas con tensión anotada alta y picos sin liberación posterior anotada. Los umbrales son configurables y las señales no son veredictos. 17 pruebas definidas; total acumulado **339**, ejecución pendiente. Integración upstream pendiente.
**Recuento actualizado de pruebas definidas:** 339 en total; la ejecución automatizada sigue pendiente.


## Auditoría de conflictos — implementada localmente; integración pendiente

Añadido `narrative-conflict-audit.ts`: resume la trayectoria de conflictos anotados y detecta expectativas de desarrollo no observadas, resoluciones sin desarrollo previo, abandonos explícitos, reanudaciones tras resolución y secuencias de estancamiento etiquetadas por la fuente. Distingue conflictos centrales/secundarios sin imponer una fórmula dramática. 17 pruebas definidas; total acumulado **356**, ejecución pendiente. Integración con fuente narrativa pendiente.

**Recuento actualizado de pruebas definidas:** 356 en total; la ejecución automatizada sigue pendiente.


## Auditoría de agencia narrativa de personajes — implementada localmente

Añadido `character-narrative-agency-audit.ts`: evalúa decisiones, acciones, iniciativas, consecuencias e impacto narrativo de personajes mediante anotaciones existentes. Complementa los auditores especializados sin duplicar extracción. 16 pruebas definidas; total acumulado **372**, ejecución pendiente. Integración upstream pendiente.

**Recuento actualizado de pruebas definidas:** 372 en total; la ejecución automatizada sigue pendiente.


## Auditoría cruzada de objetivos, decisiones y consecuencias — implementada localmente

Añadido `character-goal-decision-audit.ts`: valida enlaces entre objetivos, decisiones y consecuencias ya anotados, sin volver a extraer motivaciones, acciones o causalidad. 16 pruebas definidas; total acumulado **388**, ejecución pendiente. Pendiente mapear IDs de las fuentes upstream.

**Recuento actualizado de pruebas definidas:** 388 en total; la ejecución automatizada sigue pendiente.


## Auditoría de interacción entre personajes y conflictos — implementada localmente

Añadido `character-conflict-interaction-audit.ts`: cruza participantes e intervenciones ya anotadas, sin volver a extraer conflictos, personajes o relaciones. 14 pruebas definidas; total acumulado **402**, ejecución pendiente. Pendiente mapear IDs y referencias de fuentes upstream.

**Recuento actualizado de pruebas definidas:** 402 en total; ejecución automatizada pendiente.


## Auditoría de propagación de consecuencias entre personajes — implementada localmente

Añadido `character-consequence-propagation-audit.ts`: enlaza impactos entre personajes para resumir cadenas y ramificaciones a partir de anotaciones previas, sin inferir causalidad. 14 pruebas definidas; total acumulado **416**, ejecución pendiente. Pendiente adaptar las referencias upstream.

**Recuento actualizado de pruebas definidas:** 416 en total; ejecución automatizada pendiente.


## Auditoría de repercusiones entre líneas narrativas — implementada

Nuevo `narrative-thread-impact-audit.ts`: analiza vínculos explícitos entre eventos de tramas diferentes, resume repercusiones y personajes afectados y señala referencias/cronologías inconsistentes. No descubre subtramas ni infiere causalidad. 15 pruebas definidas; total acumulado **431**, ejecución pendiente. Pendiente integrar el formato con la fuente común de anotaciones.

**Recuento actualizado de pruebas definidas:** 431; ejecución automatizada pendiente.


## Auditoría de coherencia narrativa global — implementada

Nuevo `narrative-global-coherence-audit.ts`: consolida y relaciona resultados especializados sin volver a analizar el manuscrito. Solo considera contradicciones cuando existe relación explícita supported; valida dependencias temporales, referencias, evidencia y límites. 16 pruebas definidas; total acumulado **447**, ejecución pendiente. Pendiente adaptar la entrada a la fuente común de resultados.

**Recuento actualizado de pruebas definidas:** 446; ejecución automatizada pendiente.


## Integración de hallazgos globales — puente tipado implementado

Añadido adaptador desde `EngineFinding<EditorialFindingValue>` a observaciones globales. Conserva evidencia múltiple, procedencia y estados; no promueve candidatos ni hallazgos descartados. La conexión directa de cada analizador especializado al contrato común sigue pendiente.

**Pruebas definidas acumuladas:** 455 (8 nuevas); ejecución automatizada pendiente.


**Ajuste:** la señal de contexto transversal solo se satisface con relaciones entre auditorías de origen distintas. Prueba de regresión añadida. Recuento actualizado: **456 pruebas definidas**; ejecución pendiente.


## Adaptadores de analizadores al contrato común

**Primer adaptador implementado:** `character-consequence-finding-adapter.ts`. Convierte señales de propagación de consecuencias a `EngineFinding<EditorialFindingValue>` usando la fábrica y taxonomía comunes. Todos quedan como `candidate/unreviewed`; requiere revisión antes de alimentar coherencia global. 9 pruebas nuevas; total **465 pruebas definidas**, ejecución pendiente.

**Pendiente:** ampliar adaptadores para otros analizadores estructurados y conectar los productores de anotaciones upstream.


### Adaptadores de salida hacia el contrato editorial común
- [x] Adaptador de propagación de consecuencias entre personajes.
- [x] Adaptador de repercusiones entre líneas narrativas.
- [ ] Adaptar los restantes analizadores especializados, preservando evidencia y sin promover señales no verificadas.
- [ ] Integrar productores upstream y validar el flujo completo con datos reales y pruebas de extremo a extremo.

El segundo adaptador añade 9 pruebas; total **474 pruebas definidas**, aún sin ejecución integral.


### Adaptadores de salida hacia el contrato editorial común
- [x] Adaptador de propagación de consecuencias entre personajes.
- [x] Adaptador de repercusiones entre líneas narrativas.
- [x] Adaptador de causalidad narrativa.
- [ ] Adaptar los restantes analizadores especializados sin perder evidencias ni promover señales no verificadas.
- [ ] Integrar productores upstream y validar el flujo completo con datos reales y pruebas de extremo a extremo.

El tercer adaptador añade 9 pruebas; total **483 pruebas definidas**, ejecución integral pendiente.


### Adaptadores de auditorías narrativas
- [x] Adaptador de propagación de consecuencias entre personajes.
- [x] Adaptador de repercusiones entre líneas narrativas.
- [x] Adaptador de causalidad narrativa.
- [x] Adaptador de conflictos narrativos.
- [ ] Adaptar los analizadores especializados restantes, conservando evidencia y estado de revisión.
- [ ] Conectar las fuentes de anotaciones upstream y validar flujo integral con datos reales.

El adaptador de conflictos incorpora 11 pruebas; acumulado **494 pruebas definidas**, aún no ejecutadas de forma integral.


### Adaptadores de auditorías narrativas
- [x] Adaptador de propagación de consecuencias entre personajes.
- [x] Adaptador de repercusiones entre líneas narrativas.
- [x] Adaptador de causalidad narrativa.
- [x] Adaptador de conflictos narrativos.
- [x] Adaptador de preparación y resolución narrativa.
- [ ] Adaptar los analizadores especializados restantes conservando evidencia, procedencia y estados de revisión.
- [ ] Conectar anotaciones upstream y validar el flujo completo con datos reales y pruebas de extremo a extremo.

El adaptador de preparación/resolución incorpora 11 pruebas; acumulado **505 pruebas definidas**, todavía no ejecutadas de forma integral.


### Adaptadores de auditorías narrativas
- [x] Adaptador de propagación de consecuencias entre personajes.
- [x] Adaptador de repercusiones entre líneas narrativas.
- [x] Adaptador de causalidad narrativa.
- [x] Adaptador de conflictos narrativos.
- [x] Adaptador de preparación y resolución narrativa.
- [x] Adaptador de subtramas y cabos narrativos.
- [ ] Adaptar los analizadores especializados restantes conservando evidencia, procedencia y estados de revisión.
- [ ] Conectar anotaciones upstream y validar el flujo completo con datos reales y pruebas de extremo a extremo.

El adaptador de subtramas/cabos incorpora 11 pruebas; acumulado **516 pruebas definidas**, todavía no ejecutadas de forma integral.


## Adaptador de hallazgos de relaciones entre personajes

- [x] Adaptador `character-relationship-finding-adapter.ts` hacia `EngineFinding<EditorialFindingValue>`.
- [x] Conversión de las seis señales relacionales, preservando ambas evidencias y la procedencia.
- [x] Política conservadora `candidate/unreviewed`; sin inferir reciprocidad ni defectos.
- [x] Diez pruebas definidas y documentación del adaptador.
- [ ] Ejecutar build, typecheck y suite completa; registrar resultados reales.
- [ ] Conectar el productor de anotaciones de relaciones de la fuente narrativa upstream.
- [ ] Añadir pruebas de extremo a extremo con fixtures compartidos de las carpetas 1 y 2.

**Recuento acumulado:** 526 pruebas definidas; todavía no se afirma que estén ejecutadas ni aprobadas.


## Adaptador de hallazgos de desarrollo de personajes

- [x] Adaptador `character-development-finding-adapter.ts` hacia `EngineFinding<EditorialFindingValue>`.
- [x] Conversión de las ocho señales de desarrollo, preservando ambas evidencias y procedencia.
- [x] Política conservadora `candidate/unreviewed`; los cambios de personalidad o valores no se declaran errores por sí solos.
- [x] Diez pruebas definidas y documentación técnica.
- [ ] Ejecutar build, typecheck y suite completa; registrar resultados reales.
- [ ] Conectar el productor de anotaciones de desarrollo de personajes upstream.
- [ ] Añadir pruebas de extremo a extremo con fixtures compartidos de las carpetas 1 y 2.

**Recuento acumulado:** 536 pruebas definidas; todavía no se afirma que estén ejecutadas ni aprobadas.


## Automatización de validación de Carpeta 3

- [x] Crear workflow dedicado para cambios en `3/**`.
- [x] Ejecutar typecheck y suite de pruebas desde el paquete de Carpeta 3 en CI.
- [ ] Confirmar resultado de la primera ejecución y corregir fallos reales.
- [ ] Mantener CI de Carpeta 3 independiente del paquete TypeScript de la raíz.



### Correcciones reveladas por CI de Carpeta 3

- [x] Corregir el estrechamiento del motivo de señal en el adaptador de desarrollo de personajes.
- [x] Proteger el acceso a eventos adyacentes en la auditoría de desarrollo frente a índices posiblemente indefinidos.
- [ ] Resolver los errores estrictos restantes de typecheck en los demás auditores/adaptadores de Carpeta 3.
- [ ] Ejecutar la suite completa después de conseguir un typecheck limpio.

**Estado:** la primera ejecución del CI falló durante typecheck; no se ejecutaron las pruebas. No hay aprobación integral todavía.


## Resultado de validación integral de Carpeta 3 — 2026-11-30

- [x] Mantener el modo estricto TypeScript sin desactivar `noUncheckedIndexedAccess` ni `exactOptionalPropertyTypes`.
- [x] Corregir los accesos indexados y estrechamientos de tipos detectados por CI.
- [x] Reparar las pruebas con errores de sintaxis y fixtures con offsets/evidencias incorrectos.
- [x] Corregir el detector estructural de ciclos de repercusiones para que la validación cronológica no oculte los ciclos.
- [x] Ejecutar build, typecheck y suite completa desde el workflow dedicado.
- [x] Confirmar **536/536 pruebas aprobadas, 0 fallidas**.

**Evidencia:** [GitHub Actions #46344114633](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46344114633), commit `93b049f26c60981330e91ce1e473483a0c8cda26`.

### Próxima fase funcional

- [ ] Conectar cada auditor especializado con su productor de anotaciones upstream, sin duplicar extracción ya asignada a carpetas 1 y 2.
- [ ] Formalizar el contrato de entrada/salida entre las tres carpetas y validar identidad de proyecto, documento, revisión y offsets.
- [ ] Crear pruebas de extremo a extremo del recorrido fuente → anotaciones → auditorías → adaptadores → hallazgos editoriales.
- [ ] Validar cobertura parcial/completa y tratamiento de ambigüedad con fixtures reales compartidos.
- [ ] Mantener CI verde después de cada integración.


## Integración progresiva con productores de Carpeta 2

- [x] **INT-ADP-001:** adaptar menciones explícitas de entidades (`discoverEntityMentions`) al análisis de recurrencia de Carpeta 3.
- [x] Ejecutar CI del adaptador y registrar typecheck/build/tests: Actions #46345709802 (588/588).
- [ ] Crear fixture compartido serializado que provenga de una ejecución real de Carpeta 2; mantenerlo dentro de `3/tests/fixtures/` y documentar su snapshot de origen.
- [ ] Integrar cuando existan productores tipados y validados: coreferencia/pronombres, eventos/acciones, diálogo, relaciones, tiempo, conocimiento, objetos y lugares.
- [ ] Diseñar una entrada narrativa agregada versionada solo cuando los productores upstream tengan esquemas estables; no inventar un grafo completo ni duplicar sus extractores.
- [ ] Mantener estado, procedencia, cobertura parcial, ambigüedad y evidencia original en cada adaptador.

**Criterio de cierre:** pruebas cruzadas con artefactos upstream reales, identidad de proyecto/documento/revisión comprobada y CI verde en el mismo snapshot. La existencia de un adaptador no implica que la integración narrativa completa esté terminada.


## INT-ADP-002 — Antecedentes pronominales

- [x] Auditar `discoverPronounAntecedentCandidates` y su contrato real en Carpeta 2.
- [x] Crear adaptador de frontera con validación de proyecto/documento/revisión/evidencias y distancias UTF-16.
- [x] Conservar candidato único, ambigüedad y falta de evidencia sin confirmar correferencia.
- [x] Añadir 15 pruebas definidas, documentación y exportación pública.
- [x] Ejecutar CI completo sobre el commit final y registrar resultados reales: #46345709802, 588/588.
- [ ] Añadir fixture de integración producido por Carpeta 2, con referencias pronominales de origen y snapshot compartido.
- [ ] Conectar las referencias al auditor editorial de claridad referencial/diálogo solo mediante un contrato de consumo explícito.
- [ ] Ampliar la entrada de pronombres a los idiomas objetivo cuando exista una capa de detección validada; no inferir pronombres no suministrados.

**Criterio de cierre:** build/typecheck/tests verdes, fixture upstream real y verificación de que ningún estado candidate/ambiguous/unresolved se convierte automáticamente en una identidad confirmada.


## INT-ADP-003 — Referencias descriptivas revisadas

- [x] Auditar `discoverReviewedDescriptiveReferences` y las aprobaciones históricas.
- [x] Adaptar menciones descriptivas con candidatos y estado de revisión conservados.
- [x] Validar evidencia del documento actual y snapshots históricos de perfiles.
- [x] Preservar descripciones ambiguas y metadatos de variantes morfológicas sin resolver identidad.
- [x] Añadir 16 pruebas definidas, documentación y exportación pública.
- [x] Ejecutar CI completo sobre el commit validado #46345709802: typecheck/build/tests aprobados, suite 588/588.
- [ ] Crear fixture cruzado real de Carpeta 2 con perfiles, revisiones y snapshots de origen.
- [ ] Conectar la salida al análisis de continuidad referencial sin duplicar extracción ni aprobación de perfiles.

**Criterio de cierre:** build/typecheck/tests verdes, fixture upstream real, procedencia histórica verificada y ninguna mención actual promovida automáticamente a identidad confirmada.


## Bloqueo de integración cruzada — 2026-11-30

- [x] Añadir workflow `.github/workflows/areas-1-2-3-integration.yml` y prueba E2E real de menciones/recurrencia.
- [ ] Completar el workflow E2E. Primer intento #46346059172 bloqueado durante build de Carpeta 1 por TS1127/TS1160 en `1/src/canonical-book-model.ts` (backticks escapados literalmente, template literal sin cerrar).
- [ ] Solicitar corrección al área propietaria de Carpeta 1; no modificar su código desde Carpeta 3.
- [ ] Reejecutar el workflow completo y verificar las suites de 1, 2, 3 y el test E2E.


## Seguimiento de la integración y hallazgos pronominales — 2026-11-30

- [x] Convertir antecedentes ambiguos/no resueltos en hallazgos editoriales candidatos; no reportar un candidato único como defecto.
- [x] Añadir 10 pruebas del adaptador pronominal editorial.
- [x] Añadir test E2E 2→3 de menciones nominales y workflow dedicado.
- [x] Mantener el test E2E 1→2→3 de ingestión y recurrencia.
- [x] Confirmar CI aislado de Carpeta 3: #46346477808, **598/598**.
- [x] Ejecutar el E2E 2→3: **8/8 pruebas aprobadas** en #46347154088.
- [ ] Ejecutar el E2E 1→2→3: pendiente de resultado de la puerta completa.
- [ ] Conseguir suite unitaria verde en Carpeta 2: la última ejecución reportó 38 fallos; no editar sus archivos desde esta área.



## Contrato de evidencia multi-documento

- [x] Identificar que los perfiles descriptivos pueden citar evidencia de documentos/revisiones distintos.
- [x] Documentar e implementar `relatedEvidence` en taxonomía 1.1.0.
- [x] Implementar `createEditorialFindingAcrossSnapshots` con validación exacta, límites y preservación de `sourceTimestamp`.
- [x] Convertir referencias descriptivas ambiguas a hallazgos editoriales conservando fuentes históricas; los candidatos únicos no se reportan como defectos.
- [x] Añadir pruebas unitarias del contrato y del adaptador; CI local #46348158378 aprobó 614/614.
- [ ] Confirmar el E2E descriptivo actualizado en la puerta 2→3; su ejecución más reciente aún está pendiente.



### E2E pronominal 2 → 3

- [x] Añadir caso real con `discoverPronounAntecedentCandidates` de Carpeta 2.
- [x] Verificar adaptación y hallazgo editorial ambiguo en Carpeta 3, sin confirmar correferencia.
- [x] Ejecutar cuando Carpeta 2 supere typecheck: el E2E 2→3 pasó 8/8 en #46347154088.


## Resultado funcional de E2E 2 → 3 — 2026-11-30

- [x] Typecheck y build de las áreas 2 y 3 aprobados en #46347154088.
- [x] Suite de Carpeta 3: 598/598 aprobadas.
- [x] E2E 2→3: 8/8 aprobadas (entidades, homónimos ambiguos, pronombres y perfiles descriptivos históricos).
- [ ] Corregir las 38 pruebas unitarias fallidas de Carpeta 2; tarea de su área propietaria.
- [ ] Conseguir workflow 2→3 verde cuando la suite de Carpeta 2 esté aprobada.
- [ ] Completar y aprobar el E2E 1→2→3 de libro/documento real.



## Resultado E2E completo 1 → 2 → 3 — 2026-11-30

- [x] Typecheck y build de las tres áreas aprobados.
- [x] E2E cruzado completo: **14/14 aprobadas** en #46347289582.
- [x] Carpeta 3: 598/598 pruebas aprobadas.
- [ ] Carpeta 1: corregir 21 fallos unitarios de su suite (326/347).
- [ ] Carpeta 2: corregir 38 fallos unitarios de su suite (381/419).
- [ ] Reejecutar el workflow global hasta que las tres suites unitarias y los E2E estén verdes.
- Las correcciones de Carpetas 1 y 2 corresponden a sus áreas propietarias; no se duplican ni se modifican desde Carpeta 3.


## Evidencia descriptiva multi-documento — validada

- [x] Taxonomía editorial 1.1.0 con `relatedEvidence`.
- [x] Fábrica multi-snapshot con validación exacta, límites y timestamp de fuente.
- [x] Adaptador de referencias descriptivas ambiguas a hallazgos `candidate/unreviewed`.
- [x] CI local Carpeta 3: 614/614.
- [x] E2E 2→3: 8/8 aprobadas en #46348204781, incluida la evidencia de perfiles históricos.
- [ ] Resolver los 24 fallos unitarios pendientes de Carpeta 2 (tarea del área propietaria).


## Estado de calidad cruzada más reciente

- [x] Typecheck/build de las tres áreas: aprobados en #46348392582.
- [x] E2E 1→2→3: 14/14 aprobadas, incluida evidencia histórica en hallazgos descriptivos.
- [x] Carpeta 3: 614/614 aprobadas.
- [ ] Carpeta 1: resolver 1 prueba unitaria fallida (365/366).
- [ ] Carpeta 2: resolver 24 pruebas unitarias fallidas (397/421).
- [ ] Reejecutar hasta obtener las tres suites verdes.



## Endurecimiento del límite entre anfitrión y handlers — 2026-11-30

- [x] Aislar profundamente las opciones de cada solicitud antes de entregarlas al handler.
- [x] Rechazar referencias circulares, objetos no simples y profundidad superior a 64 niveles.
- [x] Probar que solo se ejecuta la operación solicitada y que no hay fallback.
- [x] Documentar la frontera de mutabilidad y sus límites.
- [ ] Confirmar typecheck/build/suite completa en CI sobre el commit publicado.
- [ ] Continuar con fixtures serializados reales y contratos de eventos/relaciones/cronología de Carpeta 2 cuando estén disponibles.


### Endurecimiento de serialización de opciones

- [x] Restringir opciones a valores JSON estrictos y números finitos.
- [x] Rechazar getters/setters sin ejecutarlos, claves Symbol, propiedades no enumerables y arreglos dispersos.
- [x] Añadir regresiones para entradas malformadas y conservar aceptación de DTOs JSON válidos.
- [x] Confirmar typecheck, build y suite de Carpeta 3 en CI (#46349082398: 628/628).
- [ ] Añadir límite explícito de tamaño/nodos de opciones y validación de presupuestos antes de integrar el dispatcher con el anfitrión.


### Límites de payload y presupuestos

- [x] Limitar opciones a 20.000 nodos, 1 MiB UTF-8 contabilizado y 64 niveles.
- [x] Validar presupuestos de texto (2.000.000), elementos (100.000) y duración declarada (300.000 ms).
- [x] Rechazar claves desconocidas, valores fuera de rango y accesores sin ejecutar getters.
- [x] Añadir pruebas de límites y completitud del registro de 27 handlers.
- [ ] Confirmar typecheck, build y suite completa en CI para el snapshot con límites.
- [ ] Diseñar executor con cancelación cooperativa, deadlines, concurrencia y presupuesto de memoria real; no simular estas garantías en el dispatcher.


### Resultado de validación de límites de recursos

- [x] Typecheck y build de Carpeta 3 aprobados en CI #46349310246.
- [x] Suite completa: **637/637** pruebas aprobadas, 0 fallidas, 0 omitidas.
- [x] Verificar payload máximo, límite de nodos, presupuestos y registro de 27 handlers.
- [ ] Diseñar e implementar executor cooperativo con deadline/cancelación, concurrencia y reporte de ejecución parcial; mantenerlo separado del dispatcher de validación.
- [ ] Integrar fixtures serializados reales de productores de Carpeta 2 cuando sus contratos estén disponibles.


## Validación de puentes 1→2→3 y 2→3 — 2026-11-30

- [x] Prueba E2E de menciones nominales desde el modelo canónico de Área 1 hasta recurrencia de Área 3.
- [x] Pruebas E2E de antecedentes pronominales únicos y ambiguos desde el productor real de Área 2.
- [x] Pruebas E2E de perfiles descriptivos aprobados con snapshots históricos y descripciones compartidas ambiguas.
- [x] Verificar que candidatos pronominales/descriptivos no se promuevan automáticamente a identidades confirmadas.
- [x] Ejecutar typecheck/build y suites de las tres áreas: CI #46349113256, 386/386 + 421/421 + 628/628.
- [x] Ejecutar integración 1→2→3: 14/14; integración directa 2→3: 8/8 en CI #46349113267.
- [ ] Completar el registro tipado por defecto que conecta las 27 operaciones con sus handlers especializados en el anfitrión.
- [ ] Ejecutar flujos completos de libro/EPUB y OCR con corpus reales y revisar límites de idiomas, OCR y layout.


### Endurecimiento adicional del registro

- [x] Validar el registro completo usando descriptores propios y sin ejecutar getters.
- [x] Rechazar claves Symbol, propiedades no enumerables, accesores y prototipos personalizados.
- [x] Añadir pruebas adversariales del registro.
- [ ] Confirmar typecheck/build/suite en CI para el snapshot final.


### Cierre de validación del registro seguro

- [x] Corregir TS2532 detectado por el primer typecheck de la fábrica de handlers.
- [x] Confirmar typecheck/build y suite completa: CI #46349457961, **639/639**.
- [x] Registrar la regresión y su corrección en bitácora.


## Último snapshot validado — 2026-11-30

- [x] Typecheck/build 1/2/3 y suites completas: CI #46349473483, Área 1 390/390, Área 2 421/421, Área 3 639/639.
- [x] E2E 1→2→3: 14/14.
- [x] E2E directo 2→3: 8/8 en CI #46349473375.
- [ ] Completar el registro tipado por defecto que conecta las 27 operaciones con sus handlers especializados en el anfitrión.


## Ejecutor explícito — 2026-11-30

- [x] Añadir executor acotado, cancelación cooperativa, deadline, cola y sobre de resultado.
- [x] Validar el registro completo de 27 IDs y congelar solicitudes antes de invocar handlers.
- [x] Añadir 9 pruebas del executor y documentar contrato.
- [ ] Definir la interfaz del anfitrión que resuelve `documentIds` a snapshots versionados e inmutables.
- [ ] Construir el registro de producción completo conectando los 27 IDs con sus funciones reales.
- [ ] Añadir pruebas de contrato por operación y comprobar que no hay ejecución sin acción explícita.
- **CI de referencia:** #46349815083 (390/390 + 421/421 + 648/648; E2E 14/14) y #46349815087 (E2E 2→3 8/8).



## Executor cooperativo — cierre de primera implementación — 2026-11-30

- [x] Crear executor independiente del dispatcher y exportarlo desde el paquete.
- [x] Añadir cola FIFO acotada, límite configurable de concurrencia y rechazo por saturación.
- [x] Validar/copiar/congelar la solicitud antes de encolarla.
- [x] Añadir token de cancelación y contexto cooperativo con deadline y tiempo restante.
- [x] Añadir estados de resultado completo, parcial explícito, cancelado, timeout, fallo y rechazo.
- [x] Mantener ocupado el cupo de concurrencia mientras un handler no cooperativo siga realmente pendiente.
- [x] Añadir documentación de contrato y límites en `docs/EJECUTOR_OPERACIONES_LITERARIAS.md`.
- [x] CI Área 3 #46349933999: typecheck/build aprobados y **650/650 pruebas** aprobadas.
- [ ] Implementar prioridades de cola y política de fairness.
- [ ] Definir retry seguro solo para operaciones declaradas idempotentes.
- [ ] Diseñar presupuesto real de memoria y recuperación de tareas.
- [ ] Añadir estados `skipped` por etapa y reporte de DAG.
- [ ] Conectar el registro de producción de 27 handlers y el resolvedor host de snapshots por `documentIds`.


## Revalidación del executor — 2026-11-30

- [x] Mantener el cupo de concurrencia ocupado tras timeout si el handler no coopera y sigue ejecutándose.
- [x] Verificar suite completa: CI #46350028099, Área 1 391/391, Área 2 421/421, Área 3 650/650 y E2E 14/14.
- [x] Verificar integración 2→3: CI #46350028106, E2E 8/8.
- [ ] Conectar el registro completo de 27 handlers y el resolvedor host de snapshots.


### Revalidación de cancelación cooperativa — 2026-11-30

- [x] Probar cancelación activa cooperativa y liberación del cupo de concurrencia.
- [x] Confirmar CI Área 3 #46350110456: typecheck/build aprobados y **651/651 pruebas** aprobadas.


### Último snapshot integrado — 2026-11-30

- [x] CI completo #46350191765: Área 1 391/391, Área 2 421/421, Área 3 651/651, E2E 1→2→3 14/14.
- [x] CI 2→3 #46350191704: E2E 8/8.
- [ ] Conectar el registro de producción de 27 handlers y el resolvedor host de snapshots por documentIds.



## Adaptador de hallazgos de interacciones personaje-conflicto — 2026-11-30

- [x] Mapear las siete señales de auditoría a categorías editoriales controladas.
- [x] Mantener todos los hallazgos en estado `candidate/unreviewed` y no promoverlos a coherencia global.
- [x] Preservar IDs de conflicto/evento/interacción, personajes, cronología y evidencia exacta.
- [x] Añadir nueve pruebas positivas, negativas, de límites, inmutabilidad y procedencia.
- [x] Confirmar typecheck/build y **660/660 pruebas** en CI Área 3 #46350359659.
- [ ] Reejecutar integración real 2→3 cuando Carpeta 2 tenga su suite unitaria verde; en #46350359722 el E2E aprobó 8/8 aunque la suite unitaria de Área 2 tuvo 2 fallos.
- [ ] Continuar con el siguiente adaptador de auditoría de personajes que carezca de conversión editorial, según inventario de exports y tests.



## Adaptador editorial de acciones de personajes — 2026-11-30

- [x] Crear conversor tipado para las cuatro razones de `CharacterActionAuditReport.reviewItems`.
- [x] Preservar IDs y evidencia; mantener estado candidate/unreviewed.
- [x] Añadir nueve pruebas unitarias, adversariales, de límites, determinismo y no promoción a coherencia global.
- [x] Confirmar CI Área 3 #46350570805: typecheck/build y **669/669 pruebas** aprobadas.
- [x] Confirmar E2E real 2→3 8/8 en #46350570665; el workflow queda con fallo global únicamente por 2 pruebas unitarias del área propietaria 2.
- [ ] Continuar con adaptadores editoriales faltantes de auditorías de conocimiento, memoria, motivación, diálogo y estructura, según inventario real.


## Snapshot global vigente — 2026-11-30

- [x] CI completo #46350594161: Área 1 398/398, Área 2 434/434, Área 3 669/669, E2E 14/14.
- [x] CI 2→3 #46350594173: suites 2/3 y E2E 8/8.
- [x] Adaptador editorial de acciones de personajes con nueve pruebas y preservación de estado no confirmado.
- [ ] Conectar el registro de producción de 27 handlers y el resolvedor host de snapshots por documentIds.



## Adaptador editorial de conocimiento de personajes — 2026-11-30

- [x] Convertir las seis razones del informe de conocimiento a categorías editoriales controladas.
- [x] Preservar personaje, knowledgeId, timeline, eventId y relatedEventId.
- [x] Conservar y validar evidencia principal y relacionada contra el snapshot.
- [x] Mantener rumor/sospecha/engaño como señales informativas candidate/unreviewed.
- [x] Añadir nueve pruebas de mapeo, límites, entradas adversas, evidencia histórica, determinismo y no promoción global.
- [x] Confirmar CI Área 3 #46350731238: typecheck/build y **678/678 pruebas** aprobadas.
- [x] Confirmar E2E real 2→3 8/8 en #46350731324; la suite unitaria de Área 2 permanece en 425/431 por seis fallos propios.
- [ ] Crear adaptadores editoriales faltantes para motivación, memoria y otros auditores de personajes, sin repetir extracción narrativa.



## Adaptador editorial de motivaciones de personajes — 2026-11-30

- [x] Convertir cinco razones de transición de motivación a categorías editoriales.
- [x] Preservar personaje, motivationId, fases y ambas evidencias contra snapshot exacto.
- [x] Mantener candidate/unreviewed y tratar abandono/cumplimiento como señales informativas.
- [x] Añadir nueve pruebas de correspondencias, límites, entradas adversas, evidencia, determinismo y no promoción global.
- [x] Confirmar CI Área 3 #46350881518: typecheck/build y **687/687 pruebas** aprobadas.
- [ ] Confirmar resultado de integración 2→3 #46350881792 sobre el snapshot actual.
- [ ] Continuar con adaptador editorial de memoria de personajes.



- [x] Confirmar E2E real 2→3 del adaptador de motivaciones: **8/8** en CI #46350881792. Área 2 continúa con 6 fallos unitarios propios (425/431); Área 3 aprobó 687/687.


## Adaptador editorial de memoria de personajes — 2026-11-30

- [x] Convertir las cinco razones de `CharacterMemoryAuditReport.reviewItems` en hallazgos editoriales controlados.
- [x] Preservar IDs de personaje/recuerdo/línea temporal/eventos y evidencias primaria y relacionada.
- [x] Validar referencias relacionadas emparejadas; omitir entradas incompletas y desconocidas sin inventar hallazgos.
- [x] Mantener candidate/unreviewed; no decidir la verdad de recuerdos ni quién tiene razón en una disputa.
- [x] Añadir nueve pruebas de correspondencias, semántica, límites, evidencia, snapshot, no promoción global y determinismo.
- [x] CI Área 3 #46351284128: **696/696**.
- [x] CI 2→3 #46351300060: Área 2 444/444, Área 3 696/696 y E2E 8/8.
- [x] CI integral #46351286474: Área 1 405/405, Área 2 444/444, Área 3 696/696 y E2E 14/14.
- [ ] Siguiente: auditar las capacidades de diálogo y conversación y sus adaptadores editoriales existentes antes de implementar nuevas conversiones.


## Adaptador editorial de diálogo de personajes — 2026-11-30

- [x] Convertir las cuatro razones de `CharacterDialogueAuditReport.reviewItems` en hallazgos editoriales.
- [x] Preservar IDs de intervención, participantes, información y pregunta enlazada.
- [x] Conservar evidencia doble cuando la pregunta está en el lote; no inventar evidencia si la pregunta está fuera.
- [x] Mantener candidate/unreviewed y no juzgar semántica, intención ni calidad del diálogo.
- [x] Añadir nueve pruebas de correspondencias, entradas adversas, límites, evidencia, snapshot y no promoción global.
- [x] CI Área 3 #46351545998: **706/706**.
- [x] CI 2→3 #46351545984: Área 2 444/444, Área 3 706/706 y E2E 8/8.
- [ ] Confirmar CI integral de las tres áreas #46351546132.
- [ ] Auditar e implementar los adaptadores de calidad de diálogo y flujo conversacional que sigan pendientes, sin duplicar los auditores.


- [x] CI integral #46351546132 confirmado: Área 1 405/405, Área 2 444/444, Área 3 706/706 y E2E 14/14; typecheck/build de las tres áreas aprobados.


## Adaptadores editoriales de calidad de diálogo y flujo conversacional — 2026-11-30

- [x] Convertir tres señales de calidad del diálogo con evidencia textual localizable.
- [x] Abstenerse de convertir posible similitud de voz mientras el productor no aporte evidencia textual verificable.
- [x] Convertir cuatro señales de flujo conversacional preservando escena, turnos, hablantes, información y evidencia.
- [x] Añadir nueve pruebas para cada adaptador: correspondencias, límites, entradas adversas, snapshot, determinismo y no promoción global.
- [x] CI Área 3 #46352005507: **725/725**.
- [x] CI 2→3 #46352005542: Área 2 446/446, Área 3 725/725 y E2E 8/8.
- [x] CI integral #46352005514: Área 1 407/407, Área 2 446/446, Área 3 725/725 y E2E 14/14.
- [ ] Siguiente: revisar los adaptadores narrativos/editoriales de estructura, exposición, contexto y preparación para detectar auditorías existentes sin conversión, priorizando las que tengan evidencia localizable.


## Continuación — 2026-11-30

- [x] Añadir adaptador editorial para auditoría de lagunas de contexto: consume señales existentes, conserva evidencia dependiente y evidencia de presentación posterior, y mantiene todos los resultados como candidatos sin veredicto.
- [x] Confirmar typecheck, build y suite completa de Carpeta 3 en CI sobre el snapshot que contiene el adaptador: #46352571416, 736/736 pruebas aprobadas, 0 fallidas y 0 omitidas. Integración 2→3 #46352571354 y CI integral #46352571352 también aprobadas en el snapshot `d4b1a26621caadbfd836cd6c2f73b350a3fa288d`: 736/736 Área 3, 8/8 E2E 2→3 y 14/14 E2E integral; typecheck/build de áreas 1/2/3 aprobados.
- [ ] Continuar auditoría de adaptadores pendientes para exposición narrativa y revisar si sus métricas descriptivas pueden convertirse en hallazgos sin presentar proporciones como defectos.


## Continuación — exposición narrativa — 2026-11-30

- [x] Auditar las señales de exposición: distinguir repetición de información anotada de simples proporciones narración/diálogo.
- [x] Implementar adaptador conservador para repetición entre narración y diálogo; abstenerse de convertir métricas de predominio en defectos.
- [x] Confirmar typecheck, build y suite completa en CI sobre el snapshot del adaptador de exposición: #46352895157, 746/746 pruebas aprobadas. Integración 2→3 #46352895182 (446/446 + 746/746 + E2E 8/8) e integral #46352895168 (410/446/746 + E2E 14/14) también aprobadas; typecheck/build de las tres áreas verdes.
- [ ] Continuar con el siguiente auditor sin adaptador editorial y verificar si aporta evidencia localizada suficiente antes de diseñar una conversión.


## Continuación — adaptador editorial de ritmo narrativo — 2026-11-30

- [x] Revisar el contrato de `auditNarrativeRhythm` y confirmar que las señales aportan evidencia localizada.
- [x] Crear adaptador conservador para las tres señales de ritmo, preservando IDs, métricas y evidencias como candidatos informativos.
- [x] Añadir diez pruebas para mapeos, entradas malformadas, revisión incorrecta, límites, determinismo y conexión con el auditor fuente.
- [x] Confirmar typecheck/build y suite completa de Carpeta 3 en CI #46353301945: 756/756 aprobadas. Integración 2→3 #46353301876 (446/446 + 756/756 + E2E 8/8) e integral #46353301910 (416/446/756 + E2E 14/14) también aprobadas; typecheck/build de las tres áreas verdes.
- [ ] Continuar con la auditoría de agencia narrativa de personajes y objetivos/decisiones; comprobar si existe conversión editorial antes de crear módulos nuevos.


## Continuación — agencia narrativa de personajes — 2026-11-30

- [x] Revisar `auditCharacterNarrativeAgency` y sus cuatro señales; confirmar que ya aporta IDs de eventos y evidencias localizadas.
- [x] Implementar adaptador editorial conservador para las cuatro señales; no duplicar extracción de eventos ni inferir centralidad o causalidad.
- [x] Añadir once pruebas para correspondencias, preservación de evidencia, señales malformadas, snapshot, presupuesto, determinismo y conexión con el auditor fuente.
- [x] Confirmar typecheck/build y suite completa de Carpeta 3: CI #46353705704, 767/767 aprobadas. CI 2→3 #46353699016 (446/446 + 767/767 + E2E 8/8) e integral #46353699018 (416/446/767 + E2E 14/14) también aprobadas; typecheck/build de las tres áreas verdes.
- [ ] Continuar con `auditCharacterGoalsDecisionsAndConsequences`; revisar las nueve señales y distinguir conflictos deliberados de objetivos sin resolución anotada antes de diseñar el adaptador.


## Continuación — objetivos, decisiones y consecuencias — 2026-11-30

- [x] Revisar las nueve señales de `auditCharacterGoalsDecisionsAndConsequences` y sus condiciones de cobertura/evidencia.
- [x] Implementar adaptador editorial para las nueve señales con severidad informativa y revisión humana obligatoria.
- [x] Añadir once pruebas para correspondencias, metadatos, evidencia, abstención, snapshot, presupuesto, determinismo y conexión con el auditor fuente.
- [x] Confirmar typecheck/build y suite completa de Carpeta 3: CI #46353981354, 778/778 aprobadas. CI 2→3 #46353976321 (446/446 + 778/778 + E2E 8/8) e integral #46353946426 (416/446/778 + E2E 14/14) también aprobadas; typecheck/build de las tres áreas verdes.
- [ ] Próximo: revisar auditores de subtramas/preparación y el mapa de adaptadores; identificar señales restantes sin puente editorial y priorizar evidencia verificable.


## Adaptador editorial de cronología narrativa — 2026-11-30

- [x] Revisar `auditNarrativeTimeline`: la única señal emitida son inversiones de orden entre evidencia textual y cronología ya anotada; no son contradicciones automáticas.
- [x] Implementar `adaptNarrativeTimelineReportToEditorialFindings` con categoría `continuity/temporal-continuity`, severidad informativa y estado `candidate/unreviewed`.
- [x] Preservar ambas evidencias, línea temporal, IDs de afirmación y órdenes; validar snapshot con la taxonomía editorial.
- [x] Añadir 10 pruebas específicas de conversión, abstención, entradas inválidas, revisión incorrecta, presupuesto, determinismo, congelación y conexión con la auditoría fuente.
- [ ] Confirmar typecheck, build y suite completa de Carpeta 3 en CI sobre el mismo snapshot.
- [ ] Confirmar CI 2→3 y revisar la siguiente auditoría sin adaptador editorial, priorizando evidencia exacta y sin duplicar productores de Carpeta 2.


## Fixtures JSON Carpeta 2 → Carpeta 3 — 2026-11-30

- [x] Serializar con JSON las salidas reales de `discoverEntityMentions`, `discoverPronounAntecedentCandidates` y `discoverReviewedDescriptiveReferences` antes de pasarlas a sus adaptadores de Carpeta 3.
- [x] Mantener los casos de homónimos ambiguos, candidatos pronominales no confirmados y perfiles descriptivos aprobados con evidencias históricas en documentos separados.
- [x] Añadir regresión negativa para extracto manipulado después de serializar.
- [ ] Obtener CI verde del workflow 2→3 y de Carpeta 3 en el snapshot que contiene estas pruebas.
- [ ] Continuar con el registro por defecto de handlers tipados para los 27 IDs; no ejecutar análisis no solicitados.


## Frontera de snapshots del anfitrión — 2026-11-30

- [x] Definir proveedor tipado que recibe el proyecto y los `documentIds` solicitados; Carpeta 3 no abre archivos ni duplica la ingesta de Carpeta 1.
- [x] Validar que se devuelve exactamente un snapshot por documento, del mismo proyecto, con revisión, idioma, texto y formato válidos.
- [x] Reordenar snapshots conforme a la solicitud, rechazar IDs duplicados/ausentes/extra y entregar copias congeladas sin congelar objetos del anfitrión.
- [x] Añadir ocho pruebas de contrato para orden, integridad, proyecto, duplicados, metadatos inválidos, copia inmutable y preservación literal del texto.
- [ ] Ejecutar typecheck/build y suite en CI sobre este snapshot; esta sesión solo publicó los archivos y no ejecutó Node.
- [ ] Diseñar el contexto común de handler para recibir snapshots y datos narrativos serializados de Carpeta 2 sin introducir imports privados ni acceso a archivos.
- [ ] Conectar los 27 handlers de producción únicamente después de verificar la firma y cobertura de cada auditor real.



## Contexto común de handlers — 2026-11-30

- [x] Definir `LiteraryHandlerContext`: deadline/cancelación del executor, snapshots de Carpeta 1 resueltos por el anfitrión y contexto narrativo opcional de Carpeta 2.
- [x] Vincular los snapshots y el sobre narrativo al `projectId` explícito de la solicitud; rechazar documentos duplicados, proyecto ajeno y referencias narrativas fuera del conjunto resuelto.
- [x] Aislar snapshots y clonar profundamente el payload narrativo como DTO JSON; rechazar ciclos, accesores, símbolos, prototipos personalizados y valores no JSON.
- [x] Añadir nueve pruebas de contexto, inmutabilidad, preservación literal, cancelación delegada, identidad de proyecto y aislamiento de DTO.
- [ ] Adaptar el executor para que entregue este contexto común directamente a los handlers tras resolver documentos y, si aplica, pedir el sobre narrativo al puente de Carpeta 2.
- [ ] Ejecutar typecheck/build/tests y CI para este snapshot.
- [ ] Alinear `EngineLanguage` con el catálogo compartido y versionado de los 30 idiomas; no inventar códigos mientras no exista fuente verificable.
- [ ] Conectar handlers reales por operación una vez comprobadas sus firmas y cobertura.



## Integración del executor con el contexto — 2026-11-30

- [x] Extender las opciones de una ejecución explícita con `documentProvider` y `narrativeProvider` opcional.
- [x] Resolver los snapshots solicitados dentro del plazo de ejecución y antes de invocar el handler.
- [x] Construir `LiteraryHandlerContext` y entregarlo al handler seleccionado, conservando compatibilidad con llamadas antiguas sin proveedor documental.
- [x] Consultar Carpeta 2 solo cuando la solicitud explícita incluye proveedor narrativo y ya se resolvieron los documentos.
- [x] Añadir cuatro pruebas de integración executor→resolver→contexto, proveedor narrativo, fallo cerrado y compatibilidad heredada.
- [ ] Ejecutar typecheck/build/tests y CI; esta sesión publicó cambios remotos, no ejecutó Node.
- [ ] Definir política para que la vía de producción exija proveedor documental, sin romper los consumidores heredados hasta migrarlos.
- [ ] Conectar handlers reales tras revisar sus contratos de entrada/salida individualmente.


## Inventario de handlers reales — 2026-11-30

- [x] Inspeccionar los 27 IDs del dispatcher y localizar sus funciones de auditoría exportadas y contratos de entrada.
- [x] Documentar en `docs/INVENTARIO_HANDLERS_REALES.md` la correspondencia ID→módulo→función→Input.
- [x] Distinguir auditores existentes de handlers aún no conectados; identificar text-quality/style-metrics como candidatos a adaptación directa desde snapshot.
- [ ] Definir el DTO narrativo versionado con Carpeta 2 y mapear colecciones requeridas sin duplicar canon.
- [ ] Implementar y probar los dos adaptadores snapshot-first.
- [ ] Implementar adaptadores narrativos restantes y registro de handlers de producción tras validar contratos.


## Adaptadores snapshot-first — 2026-11-30

- [x] Implementar adaptadores reales para `text-quality` y `style-metrics` desde `LiteraryHandlerContext.documents`.
- [x] Crear factory de registro parcial que expone exclusivamente las dos operaciones verificadas.
- [x] Permitir al executor recibir el tipo parcial ya contemplado por el dispatcher, sin instalar handlers ficticios.
- [x] Rechazar contextos ausentes, proyecto/documento discordante y solicitudes multi-documento ambiguas.
- [x] Añadir pruebas de contrato para ambas operaciones, evidencia/revisión y operaciones no registradas.
- [ ] Ejecutar build, typecheck y suite de pruebas en un entorno habilitado y corregir los fallos que aparezcan.
- [ ] Acordar y validar el esquema DTO narrativo versionado con Carpeta 2 para adaptar las otras 25 operaciones.
- [ ] Definir política de producción que exija `documentProvider`; la vía heredada del executor sigue existiendo por compatibilidad.


## Contrato narrativo de entrada — 2026-11-30

- [x] Inspeccionar productores reales actuales de Carpeta 2 (menciones, antecedentes pronominales, perfiles descriptivos revisados y envolturas de handlers).
- [x] Documentar en `docs/CONTRATO_DTO_NARRATIVO_CARPETA_2_PARA_AREA_3.md` los datos existentes, límites semánticos y DTOs requeridos para afirmaciones, relaciones, cronología y motivaciones.
- [x] Establecer que IDs de entidad/mención no se reutilizan como IDs de afirmación o evento; la cronología no se infiere del orden del texto.
- [ ] Acordar con Carpeta 2 el productor versionado de afirmaciones y conectar recurrencia/relaciones con pruebas E2E JSON.
- [ ] Acordar productores de cronología y estados de motivación/conocimiento/memoria antes de crear handlers.


### Integridad del resultado parcial

- [x] Añadir caso de contrato que fuerza el límite de 5.000 hallazgos de `text-quality` y comprueba que estado parcial, truncamiento y omisiones sobreviven al executor.
- [ ] Ejecutar la nueva prueba y la suite completa en CI o entorno local habilitado.


### Integración explícita de recurrencia de entidades — 2026-11-30

- [x] Incorporar el ID separado `narrative-entity-recurrence` al dispatcher, sin reutilizar `narrative-assertion-recurrence`.
- [x] Conectar el DTO `entityMentionDiscovery` producido por Carpeta 2 al adaptador existente de recurrencia.
- [x] Exigir snapshot único y DTO narrativo del mismo proyecto/documento; conservar evidencia y revisión.
- [x] Excluir menciones ambiguas sin escoger homónimos.
- [x] Propagar estado parcial y omisiones.
- [x] Añadir pruebas para ejecución completa, upstream parcial y ausencia del DTO.
- [ ] Ejecutar typecheck, build y pruebas; no hay confirmación de ejecución todavía.


### Ajuste tras primera ejecución CI — 2026-11-30

La primera ejecución confirmó typecheck correcto, pero dos pruebas existentes fallaron porque aún fijaban la cantidad de IDs del dispatcher en 27. Al agregar la operación legítima, el número correcto pasó a 28. Se actualizaron ambas expectativas en `literary-quality-adapter.test.mjs` y `text-quality.test.mjs`. Pendiente la nueva ejecución CI sobre los commits de corrección.


### Puente pronominal hasta hallazgo editorial — 2026-11-30

- [x] Componer productor real `discoverPronounAntecedentCandidates`, adaptador de DTO `adaptNarrativePronounAntecedents` y adaptador editorial `adaptPronounAntecedentReportToEditorialFindings`.
- [x] Probar JSON roundtrip entre productor, DTO y adaptador editorial.
- [x] Verificar que ambigüedad pronominal produce solo hallazgo `candidate/unreviewed`, con evidencia exacta del pronombre y de cada antecedente candidato.
- [x] Verificar que no se confirma correferencia ni se modifica el manuscrito.
- [ ] No registrar todavía como operación del executor: es una transformación de hallazgos editoriales, no uno de los auditores narrativos con contrato de solicitud/resultados definido. Requiere decidir el contrato de agregación de hallazgos sin duplicar responsabilidades.
- [ ] Corregir en la carpeta propietaria 1 la prueba de serialización de perfiles: el regex `/Map|Set|undefined/` está detectando el nombre de propiedad `offsetMapModule`, no una instancia runtime Map. Carpeta 3 no modificará la carpeta 1.


### Puente de referencias descriptivas hasta hallazgo editorial — 2026-11-30

- [x] Componer el productor real `discoverReviewedDescriptiveReferences` con `adaptNarrativeDescriptiveReferences` y `adaptNarrativeDescriptiveReferencesToEditorialFindings`.
- [x] Cruzar JSON roundtrip en ambas fronteras.
- [x] Verificar que una descripción aprobada compartida por dos perfiles genera un hallazgo candidato/no revisado, sin resolver identidad.
- [x] Verificar evidencia principal en el documento objetivo y evidencia relacionada histórica de ambos perfiles, con documento/revisión/offsets exactos.
- [x] Verificar que los textos fuente e histórico permanecen intactos.
- [ ] Ejecutar la nueva prueba en CI; el commit de prueba aún no tiene resultado de workflow.
- [ ] Mantener esta composición como pipeline de adaptadores, no como handler de executor, hasta definir contrato de agregación de hallazgos editoriales.


### Resultado CI de referencias descriptivas — 2026-11-30

- [x] CI de Carpeta 3 para el commit `049803fc49f4a2663df25f7306c9466d31430270`: typecheck, build y pruebas automatizadas aprobados.
- [x] CI de integración 2→3 para ese commit: build/typecheck, suite de Carpeta 2, suite de Carpeta 3 y pruebas E2E aprobados.
- [x] Matriz 1→2→3: typecheck/build de las tres carpetas, suites 2 y 3 e integración real aprobados.
- [ ] La matriz global sigue fallando únicamente en la suite de Carpeta 1, en `1/tests/language-runtime-profile.test.mjs:145`: el regex `/Map|Set|undefined/` coincide con la clave de texto `offsetMapModule`. La corrección pertenece a Carpeta 1 y no se hará desde esta carpeta.


### Contrato de agregación de hallazgos editoriales — 2026-11-30

- [x] Los adaptadores de hallazgos pronominales y descriptivos exponen `status: complete | partial` y conservan warnings/omissions.
- [x] Crear `aggregateEditorialFindingBatches` para combinar resultados de adaptadores explícitos.
- [x] Preservar procedencia por `sourceId`, cantidad de hallazgos, estado y diagnósticos de cada fuente.
- [x] Propagar `partial` si alguna fuente llega parcial.
- [x] Rechazar IDs de fuente y de hallazgo duplicados; no fusionar ni descartar hallazgos silenciosamente.
- [x] Validar la forma del contrato editorial 1.1.0 y producir una copia JSON profunda, inmutable e independiente.
- [x] Añadir pruebas unitarias y E2E de agregación real 2→3 con pronombres y referencias descriptivas.
- [ ] Confirmar typecheck, build y suites en CI del commit final.
- [ ] Mantener el agregador fuera del registro de handlers: es un componente de composición de resultados, no una auditoría ni una operación solicitada por separado.


### Validación del lote editorial — CI 2026-11-30

- [x] Corregir el estrechamiento de tipo de `status` del reporte descriptivo tras validarlo en runtime.
- [x] CI Área 3 #46358612128: typecheck aprobado y **825/825 pruebas aprobadas**.
- [x] CI 2→3 #46358612042: typecheck/build de ambas áreas, suites de Carpeta 2 y 3 y pruebas E2E aprobadas.
- [ ] CI 1→2→3 #46358612044: typecheck/build de las tres áreas aprobados; suite de Carpeta 1 volvió a fallar antes de ejecutar las suites 2 y 3. El fallo es ajeno a Carpeta 3 y queda fuera del alcance de esta carpeta.


- [x] Limitar también el tamaño serializado del lote: máximo 16 MiB UTF-8, además del límite de nodos y hallazgos.
- [ ] Validar esta protección y la suite tras el último cambio en CI.


### CI del límite UTF-8 — resultado final 2026-11-30

- [x] Ajustar la fixture de prueba para que el dato excesivo alcance el clonador de lote y no falle antes en la validación de campos.
- [x] CI Área 3 #46358902844: typecheck y **826/826 pruebas aprobadas**.
- [x] CI 2→3 #46358902918: typecheck/build, suites de ambas áreas e integración E2E aprobados.
- [x] Matriz 1→2→3 #46358902971: typecheck/build, suites de carpetas 2 y 3 e integración real aprobados; la ejecución global queda en fallo únicamente por la suite de Carpeta 1.


### Preservación de limitaciones y primeros adaptadores de continuidad — 2026-11-30

- [x] Extender cada fuente del lote editorial con `limitations`, separado de warnings y omissions.
- [x] Validar y congelar las limitaciones por fuente, sin perder su procedencia.
- [x] Integrar mediante prueba de composición los adaptadores de acciones y conocimiento de personajes.
- [x] Preservar `candidate/unreviewed`, evidencia exacta, diagnósticos y limitaciones.
- [x] Probar que los elementos no convertibles quedan advertidos y no se inventan hallazgos.
- [ ] Confirmar CI de Carpeta 3 y 2→3 para esta entrega.


### Validación CI de limitaciones y adaptadores de personaje — 2026-11-30

- [x] CI Área 3 #46359316479: typecheck/build y **830/830 pruebas aprobadas**.
- [x] CI 2→3 #46359316392: typecheck/build de ambas carpetas, suites 2 y 3 e integración real aprobadas.
- [ ] CI 1→2→3 #46359316407: typecheck/build de las tres carpetas aprobados; suite de Carpeta 1 en ejecución al documentar este estado. Resultado global pendiente.


### Estado de completitud explícito y preservación de limitaciones — 2026-11-30

- [x] Los cinco adaptadores de personajes (acciones, conocimiento, desarrollo, conflictos/interacciones y consecuencias) exponen `status: complete | partial`.
- [x] Marcar `partial` cuando se omiten elementos de entrada no convertibles; nunca ocultar el conteo de omisiones.
- [x] Propagar las limitaciones específicas del informe de auditoría junto con las limitaciones del adaptador.
- [x] Validar las listas de limitaciones y acotar a 10.000 elementos las colecciones de señales/transiciones que lo requerían.
- [x] Componer los cinco adaptadores en un lote editorial y conservar sus fuentes, evidencias y limitaciones.
- [x] Área 3: typecheck/build y 835/835 pruebas aprobadas (CI #46359928770).
- [ ] Esperar resultado de las matrices 2→3 y 1→2→3 para el último commit.


### Resultado final de matrices CI — 2026-11-30

- [x] Área 3 #46359928770: typecheck/build y **835/835 pruebas**.
- [x] Integración 2→3 #46359928767: Carpeta 2 **463/463**, Carpeta 3 **835/835** e integración E2E **12/12**; compilación de ambas aprobada.
- [x] Integración 1→2→3 #46359928837: Carpeta 1 **466/466**, Carpeta 2 **463/463**, Carpeta 3 **835/835** e integración cruzada **18/18**; compilación de las tres aprobada.
- [x] Las tres matrices finalizaron con conclusión `success`.


### Extensión del contrato a seis adaptadores adicionales de personaje — 2026-11-30

- [x] Aplicar `status: complete | partial` y propagar limitaciones de origen en diálogo, objetivos/decisiones, memoria, motivación, agencia narrativa y relaciones.
- [x] Validar limitaciones acotadas y colecciones de entrada.
- [x] Añadir pruebas de estado parcial y conservación de limitaciones a los seis adaptadores.
- [x] Área 3: typecheck/build y 841/841 pruebas aprobadas (CI #46360389708).
- [x] 2→3: Carpeta 2 463/463, Carpeta 3 841/841 e integración E2E 12/12 (CI #46360389691).
- [ ] Esperar conclusión de CI 1→2→3 #46360389715.


### Cierre de validación tras ampliar a once adaptadores — 2026-11-30

- [x] Área 3 #46360389708: typecheck/build y 841/841 pruebas.
- [x] 2→3 #46360389691: Carpeta 2 463/463, Carpeta 3 841/841, E2E 12/12.
- [x] 1→2→3 #46360389715: Carpeta 1 466/466, Carpeta 2 463/463, Carpeta 3 841/841, integración cruzada 18/18.
- [x] Las tres matrices concluyeron `success`.


### Contrato común para adaptadores de diálogo — 2026-11-30

- [x] Aplicar status: complete | partial a dialogue-quality y conversation-flow.
- [x] Validar y propagar las limitaciones declaradas por cada auditoría fuente.
- [x] Probar resultado completo, resultado parcial por señales omitidas y rechazo de limitaciones malformadas.
- [x] Área 3 #46362091335: typecheck/build y 845/845 pruebas aprobadas.
- [x] 2→3 #46362091324: Carpeta 2 473/473, Carpeta 3 845/845 e integración E2E 12/12 aprobadas.
- [ ] Revisar y actualizar los adaptadores restantes de causalidad, exposición, ritmo, subtramas, preparación y cronología con el mismo contrato, respetando los contratos específicos de cada auditoría.
- [ ] Revalidar la matriz 1→2→3 después de corregir el fallo de tipado en 1/src/language-candidate-evaluation.ts; esa corrección corresponde al área 1 y no se hará desde esta carpeta.


### Revalidación CI del snapshot de diálogo — 2026-11-30

- [x] Confirmar Área 3 CI #46362298987: typecheck, build y suite automatizada aprobados.
- [x] Confirmar integración 2→3 CI #46362299099: compilación/typecheck, suites de Áreas 2 y 3 y E2E aprobados.
- [ ] Mantener pendiente la propagación uniforme de `status: complete | partial` y limitaciones de origen en causalidad, exposición, ritmo, subtramas, preparación y cronología. Las diez pruebas ya existentes de cronología están cubiertas por la suite verde, pero no sustituyen esa mejora de contrato.
- [ ] La matriz 1→2→3 #46362298973 sigue bloqueada antes de las suites por TS2339 en `1/src/language-candidate-evaluation.ts`; corresponde a Carpeta 1 y no se modifica aquí.


### Contrato uniforme de cobertura — seis adaptadores narrativos

- [x] Añadir contrato compartido para validar y conservar limitaciones de auditoría fuente.
- [x] Incorporar `status: complete | partial` en causalidad, exposición, ritmo, subtramas, preparación y cronología.
- [x] Marcar parcialidad ante señales omitidas y material ambiguo excluido por el productor.
- [x] Añadir tres pruebas de contrato por adaptador (18 pruebas nuevas).
- [ ] Ejecutar y revisar CI de Área 3, integración 2→3 y matriz 1→2→3 sobre el snapshot resultante.


### Cierre de cobertura de adaptadores y validación CI — 2026-11-30

- [x] Seis adaptadores propagan limitaciones fuente y estado `complete/partial`.
- [x] Área 3: typecheck/build y 863/863 pruebas aprobadas (CI #46362992327).
- [x] Integración 2→3: Carpeta 2 473/473, Carpeta 3 863/863, E2E 12/12 aprobadas (CI #46362992436).
- [ ] Matriz 1→2→3: Carpeta 2, Carpeta 3 y E2E aprobados; Carpeta 1 487/488 por fallo preexistente/externo en `language-candidate-evaluation.test.mjs:110` (CI #46362992448). Derivar corrección a Carpeta 1.


### Integración de diagnósticos de los seis adaptadores con el lote editorial

- [x] Homogeneizar los resultados con `status`, `findings`, `warnings`, `omissions` y `limitations`.
- [x] Emitir omisiones explícitas por señales no convertibles y por exclusiones ambiguas del productor.
- [x] Centralizar la generación de diagnósticos y exportar el contrato compartido.
- [x] Extender las pruebas de los seis adaptadores para validar los diagnósticos normalizados.
- [ ] Verificar typecheck, suite de Área 3 e integraciones 2→3 y 1→2→3 en CI.


### Cierre de integración de diagnósticos con agregador editorial — 2026-11-30

- [x] Los seis adaptadores entregan `status`, `findings`, `warnings`, `omissions` y `limitations`.
- [x] Área 3 CI #46363589461: 863/863 pruebas; typecheck/build aprobados.
- [x] Integración 2→3 CI #46363589473: Carpeta 2 473/473, Carpeta 3 863/863, E2E 12/12.
- [x] Matriz 1→2→3 CI #46363589460: Carpeta 1 488/488, Carpeta 2 473/473, Carpeta 3 863/863, E2E 18/18.
- [x] Las tres matrices concluyeron `success` sobre el snapshot `ad9c051e27273ceb6a91ab5889244cc44d103fd8`.


### Precisión del catálogo de capacidades ejecutables

- [x] Separar las 28 operaciones reconocidas por el dispatcher de las tres capacidades con handler integrado.
- [x] `getCapabilities()` anuncia solo `text-quality`, `style-metrics` y `narrative-entity-recurrence`.
- [x] Mantener los 28 IDs reconocidos para registros de handlers externos y validar que un ID conocido no equivale a handler disponible.
- [x] Añadir prueba de contrato para esta distinción.
- [ ] Validar el cambio de capacidades en las tres matrices CI.


### Integración del handler de recurrencia de afirmaciones

- [x] Registrar `narrative-assertion-recurrence` y exponerlo como cuarta capacidad ejecutable.
- [x] Consumir `payload.assertionDiscovery` con estado, referencias, advertencias y omisiones explícitas.
- [x] Validar evidencia contra el snapshot exacto mediante el analizador de recurrencia.
- [x] Propagar estado parcial del productor y exclusiones ambiguas.
- [x] Probar ejecución completa, ejecución parcial, exclusión ambigua y ausencia del DTO.
- [x] Área 3 CI: 868/868; integración 2→3: 473/473 + 868/868 + E2E 12/12; matriz 1→2→3: 491/491 + 473/473 + 868/868 + E2E 18/18.
- [ ] Verificar y conectar el productor real `assertionDiscovery` en Carpeta 2.


### Actualización del plan: cerrar el productor de recurrencia de afirmaciones

- [x] Comprobar si Carpeta 2 generaba el DTO `assertionDiscovery`.
- [x] Incorporar productor y handler reales en Carpeta 2 para recurrencias de oraciones literales.
- [x] Publicar artefacto `narrative.assertion-recurrence-candidates` con el DTO por documento.
- [x] Mantener evidencia, revisión, estado, advertencias y omisiones al pasar a Carpeta 3.
- [x] Validar pruebas de Carpeta 2 477/477, Carpeta 3 868/868 y E2E 2→3 12/12.
- [ ] Verificar la matriz 1→2→3 en el commit con documentación final.


### Resultado de CI del snapshot documentado — 2026-11-30

El commit final de documentación `c1f846b35a76e33db7313e948681fababfe14360` quedó validado en las matrices pertinentes:
- Área 3: 868/868 pruebas aprobadas.
- Integración 2→3: Carpeta 2 477/477, Carpeta 3 868/868 y E2E 12/12 aprobadas.
- Matriz global 1→2→3: compilación/typecheck de las tres áreas aprobado; Carpeta 2 477/477; Carpeta 3 868/868; E2E 18/18. La matriz global conserva un fallo ajeno a estos cambios en Carpeta 1: `1/tests/language-corpus-manifest.test.mjs:109`, prueba «acepta etiquetas unknown y mixed con revisión gold doble»; esperaba `valid` y recibió `rejected` (505/506 en Carpeta 1). No se modificó Carpeta 1.


### Verificación del puente 2→3 — 2026-11-30

- [x] Probar el productor real de recurrencia de afirmaciones.
- [x] Probar el JSON roundtrip del DTO entre áreas.
- [x] Ejecutar el consumidor mediante el executor de Carpeta 3, no mediante llamada directa al analizador.
- [x] Verificar identidad y offsets de evidencias contra el snapshot.
- [ ] Confirmar CI del commit que contiene esta prueba.


### CI confirmado para la prueba E2E de recurrencia — 2026-11-30

Validación del commit de código `fbb424ebec7efddf26214a85213fa63405ba9cde` (HEAD de código antes de estos apuntes documentales):
- Área 3: typecheck/build y 868/868 pruebas aprobadas.
- Integración 2→3: Carpeta 2 477/477, Carpeta 3 868/868 y E2E 13/13 aprobadas.
- Matriz 1→2→3: typecheck/build aprobado; Carpeta 1 506/506, Carpeta 2 477/477, Carpeta 3 868/868 y E2E 19/19 aprobadas.

La prueba añadida verifica el productor real de Carpeta 2, el JSON roundtrip y la ejecución del handler de Carpeta 3 con evidencia ligada al snapshot. No quedan fallos en estas ejecuciones para el commit indicado.


### Puente de proveedor Carpeta 2 → executor Carpeta 3

- [x] Conectar la E2E al proveedor real exportado por Carpeta 2.
- [x] Eliminar el armado manual del envelope y `assertionDiscovery` en la prueba de integración.
- [x] Mantener el JSON roundtrip y la validación/inmutabilidad del DTO en el contexto de Carpeta 3.
- [x] Comprobar agrupación y evidencia exacta en el resultado del executor.
- [ ] Confirmar CI del último cambio.


### CI del proveedor directo y la E2E — 2026-11-30

Para el código del proveedor `provideNarrativeAssertionRecurrence` y la prueba E2E actualizada, las ejecuciones específicas finalizaron correctamente: Área 3 868/868; integración 2→3: Carpeta 2 482/482, Carpeta 3 868/868 y E2E 13/13. La matriz global compiló las tres áreas y pasó Carpeta 2 482/482, Carpeta 3 868/868 y E2E 19/19, pero reportó 2 fallos ajenos a estos cambios en Carpeta 1 (510/512): `1/tests/language-corpus-evaluation.test.mjs:86` esperaba `canonical-text-digest-mismatch` y recibió `canonical-text-length-mismatch`; `1/tests/language-corpus-manifest.test.mjs:92` esperaba versión `1.0.0` y recibió `1.1.0`. No se modificó Carpeta 1.


### Matriz de cobertura del proveedor narrativo

- [x] Proveedor común despacha dos operaciones conocidas sin ejecutar productores ajenos a la solicitud.
- [x] La operación de entidades requiere catálogo explícito, validado y perteneciente al proyecto solicitado.
- [x] Ambas rutas usan envelope versionado compartido, sin mezclar sus DTO específicos.
- [x] La prueba E2E de entidades verifica proveedor → JSON → executor → handler y evidencia ligada al snapshot.
- [x] La E2E de afirmaciones existente permanece activa.
- [ ] Confirmar CI del último commit.


### CI final confirmado para el proveedor narrativo unificado — 2026-11-30

Commit validado `dfaa5a6cc70a4edb0a32c55f102729f371bc90f9`:
- Compilación y typecheck de las áreas 1, 2 y 3: aprobados.
- Carpeta 1: 513/513 pruebas aprobadas.
- Carpeta 2: 485/485 pruebas aprobadas.
- Carpeta 3: 868/868 pruebas aprobadas.
- Integración real global 1→2→3: 20/20 pruebas aprobadas.
- Workflow específico Carpeta 2→3: 485/485, 868/868 y 14/14 E2E aprobadas.
- Workflow Área 3: 868/868 pruebas aprobadas.

No quedan fallos en estas ejecuciones para el commit indicado. El proveedor común `provideNarrativeKnowledge` tiene pruebas para ambas operaciones, y las dos rutas están verificadas a través del executor de Carpeta 3. La función `provideNarrativeAssertionRecurrence` conserva compatibilidad y también valida la solicitud antes de decidir si aplica.


## Continuación — LIT-015, primera entrega de informe priorizado (2026-11-30)

- [x] Conservar la relación `findingId → sourceId` en el lote editorial.
- [x] Construir informe ordenado por gravedad declarada, con bandas transparentes y desempate determinista.
- [x] Conservar evidencia UTF-16 navegable, estado de evidencia, revisión, explicación, impacto y recomendación existente.
- [x] Propagar complete/partial, fuentes, warnings, omissions y limitations.
- [x] Añadir pruebas positivas, negativas, determinismo y procedencia.
- [x] Confirmar typecheck, build, suite de Carpeta 3 e integraciones 2→3 y 1→2→3 en CI.
- [ ] Completar calibración de confianza, alternativas editoriales y navegación visual del anfitrión; no inferirlas en esta entrega.

**Estado honesto:** LIT-015 parcial. Próximo paso: revisar el resultado de CI del snapshot; después definir con evidencia y evaluación un protocolo de confianza, sin introducir puntuaciones arbitrarias.


### 2026-11-30 — Corrección de tipado y versionado del informe LIT-015

La primera ejecución del workflow 2→3 encontró dos errores TS2352/TS2379 en el nuevo módulo de informe: estrechamiento de tipos al validar DTOs y propiedades opcionales exactas. Se corrigió el acceso al hallazgo mediante el tipo público validado, manteniendo las comprobaciones de estructura.

También se elevó `EDITORIAL_FINDING_BATCH_VERSION` a 1.1.0 porque `findingSources` amplía el contrato de salida. El informe exige ahora esa versión explícita. Se añadió una prueba del versionado. El resultado de CI del commit correctivo queda pendiente.


### Validación de LIT-015 parcial — 2026-11-30

Commit de código: `8a0d94a14ed0394775f1f6e647f6939335abd57b`.
- Área 3 #46367882289: typecheck/build y 875/875.
- 2→3 #46367882345: Área 2 485/485, Área 3 875/875 y E2E 14/14.
- Global 1→2→3 #46367882247: Área 1 513/513, Área 2 485/485, Área 3 875/875 y E2E 20/20; typecheck/build de las tres áreas aprobados.
- [x] Los tres workflows concluyeron success.

LIT-015 permanece parcial: confianza sin calibrar, alternativas no generadas y navegación visual delegada al anfitrión.


### Continuación — integridad de evidencia UTF-16 (2026-11-30)

- [x] Detectar asimetría: evidencia relacionada rechazaba rangos que cortan pares sustitutos; evidencia primaria no.
- [x] Unificar la validación de fronteras UTF-16 para evidencia primaria y relacionada.
- [x] Añadir pruebas negativas para inicio/final dentro del par y positiva para carácter suplementario completo.
- [x] Documentar el contrato y la limitación corregida.
- [ ] Confirmar typecheck, build y suite de Carpeta 3 en CI.
- [ ] Confirmar integración 2→3 y matriz global 1→2→3 del snapshot.

**Estado:** implementación preparada; validación pendiente. No se modifica el alcance de LIT-015 ni se introduce confianza no calibrada.


### Continuación — validación de taxonomía en el agregador editorial (2026-11-30)

- [x] Detectar que el lote aceptaba etiquetas no vacías pero desconocidas tras JSON roundtrip.
- [x] Revalidar dominio contra FINDING_DOMAINS.
- [x] Revalidar categoría contra FINDING_CATEGORIES.
- [x] Revalidar gravedad contra FINDING_SEVERITIES.
- [x] Revalidar alcance contra FINDING_SCOPES.
- [x] Añadir pruebas negativas independientes para las cuatro dimensiones serializadas.
- [x] Ordenar el helper UTF-16 compartido en el módulo de taxonomía.
- [ ] Confirmar typecheck/build y suite completa de Carpeta 3.
- [ ] Confirmar workflows de integración 2→3 y 1→2→3.

**Estado:** cambio implementado y documentado; CI pendiente. El informe mantiene prioridad basada en gravedad declarada y confianza no calibrada.


### Continuación LIT-015 — evidencia cruzada en informes (2026-11-30)

- [x] Detectar pérdida de `relatedEvidence` entre el hallazgo multi-snapshot y el informe priorizado.
- [x] Exponer evidencia relacionada separada de la primaria, con localizador, relación y procedencia.
- [x] Validar estructura y metadatos de relación antes de proyectar al informe.
- [x] Añadir prueba del recorrido constructor multi-snapshot → lote → informe.
- [ ] Confirmar typecheck, build y suite de Carpeta 3 en CI.
- [ ] Confirmar integración 2→3 y matriz global 1→2→3 para el commit correspondiente.

**Estado:** implementación y documentación publicadas; validación pendiente. La conservación de pasajes relacionados no implica que la señal editorial esté confirmada.

### Resultado parcial de CI — evidencia cruzada (2026-11-30)

- [x] Área 3 #46463671626: typecheck/build/suite en success.
- [x] Integración 2→3 #46463671543: build, suites de Carpetas 2 y 3 y E2E en success.
- [ ] Matriz global 1→2→3 #46463671602: pendiente de finalización.


### Continuidad relacional — empates de cronología (2026-11-30)

- [x] Detectar que un desempate técnico por posición textual/ID podía convertirse en una transición narrativa implícita.
- [x] Excluir transiciones que dependan de eventos con `chronologyOrder` empatado, incluidas las fronteras del grupo empatado.
- [x] Exponer `excludedUnorderedEventPairs` en el reporte.
- [x] Añadir prueba con empate intermedio y eventos anteriores/posteriores.
- [x] Actualizar versión y documentación de auditoría a 0.2.0.
- [ ] Confirmar typecheck, build y suite de Carpeta 3.
- [ ] Confirmar integración 2→3 y matriz global 1→2→3 para el commit resultante.

**Criterio:** un empate no establece precedencia. La auditoría no debe escoger arbitrariamente un evento como antecedente ni declarar un cambio de relación sin orden suficiente.

### CI aprobado — empates cronológicos en relaciones (2026-11-30)

- [x] Área 3 #46464395359: typecheck/build/suite.
- [x] Integración 2→3 #46464395388: build, suites 2 y 3, E2E.
- [x] Integración global 1→2→3 #46464395375: build/typecheck 1, 2 y 3, suites 1/2/3 y E2E cruzado.

**Resultado:** los tres workflows concluyeron `success` para el código corregido del commit `ba90256a9146290c4572e41f90bf08f23c74ac8b`. La integración del productor de eventos relacionales desde Carpeta 2 continúa pendiente; el éxito de CI valida los contratos y las pruebas existentes, no activa una capability upstream que aún no existe.

### Propagación de consecuencias — empate cronológico (2026-11-30)

- [x] Separar progenitor estrictamente posterior de progenitor empatado en `chronologyOrder`.
- [x] Excluir enlaces empatados de cadenas sin etiquetarlos como inversión temporal.
- [x] Añadir señal específica `impact-parent-chronology-unordered`.
- [x] Mapear la señal a hallazgo informativo (prioridad info).
- [x] Añadir pruebas de auditoría y adaptador.
- [x] Actualizar contratos documentales y versiones.
- [ ] Confirmar typecheck, build y suite de Carpeta 3.
- [ ] Confirmar integración 2→3 y matriz global 1→2→3.

**Criterio:** un empate temporal representa orden no establecido, no contradicción. Solo un orden estrictamente inverso puede producir la señal de progenitor no anterior.

### Repercusiones entre tramas — empate cronológico (2026-11-30)

- [x] Distinguir el empate de orden de una inversión temporal estricta.
- [x] Excluir vínculos empatados de los recuentos de repercusión.
- [x] Añadir `impact-events-chronology-unordered`.
- [x] Mapear el empate a hallazgo informativo, sin prioridad major.
- [x] Añadir pruebas para auditoría y adaptador.
- [x] Actualizar versiones y documentación técnica.
- [ ] Confirmar typecheck, build y suite de Carpeta 3.
- [ ] Confirmar integración 2→3 y matriz global 1→2→3.

**Criterio:** el mismo `chronologyOrder` no demuestra precedencia ni contradicción; la señal de inversión se reserva al orden estrictamente inverso.

### Ciclos repetidos de subtramas — 2026-11-30

- [x] Revisar todos los eventos de abandono en lugar de solo el primero.
- [x] Revisar todas las resoluciones en lugar de solo la primera.
- [x] Evitar que eventos intermedios no terminales oculten una actividad posterior relevante.
- [x] Añadir prueba con múltiples ciclos de abandono, avance y resolución.
- [x] Actualizar versión y documentación técnica.
- [ ] Confirmar typecheck, build y suite de Carpeta 3.
- [ ] Confirmar integración 2→3 y matriz global 1→2→3.

**Criterio:** cada ciclo debe ser revisado por separado; una reapertura es una señal editorial, no un defecto confirmado.

### Validación de cronología narrativa — 2026-11-30

- [x] Unificar `chronologyOrder` con el contrato ordinal no negativo de las demás auditorías.
- [x] Rechazar valores negativos y fraccionarios.
- [x] Añadir prueba de regresión.
- [x] Actualizar versión y documentación de cronología.
- [ ] Confirmar typecheck, build y suite de Carpeta 3.
- [ ] Confirmar integración 2→3 y matriz global 1→2→3.

**Criterio:** el orden temporal anotado debe ser un entero seguro no negativo; el módulo no infiere su valor.

### Presupuesto de resultados cronológicos — 2026-11-30

- [x] Limitar a 10.000 inversiones por ejecución para mantener alineación con el adaptador.
- [x] Rechazar explícitamente el exceso sin truncar resultados silenciosamente.
- [x] Añadir vía rápida para cronologías ya ordenadas.
- [x] Añadir pruebas de presupuesto y orden monotónico.
- [x] Actualizar versión y documentación de auditoría/adaptador.
- [ ] Confirmar typecheck, build y suite de Carpeta 3.
- [ ] Confirmar integración 2→3 y matriz global 1→2→3.

**Criterio:** toda respuesta devuelta está completa; si excede el límite, la operación falla explícitamente y puede repetirse por lotes.

### Validación del adaptador cronológico — 2026-11-30

- [x] Rechazar posiciones ordinales negativas en señales de entrada.
- [x] Acotar IDs de timeline y afirmaciones a 256 caracteres.
- [x] Registrar señales omitidas como cobertura parcial.
- [x] Añadir pruebas de regresión y actualizar documentación/versionado.
- [ ] Confirmar suite y typecheck de Carpeta 3.
- [ ] Confirmar integración 2→3 y global 1→2→3.

### Integridad de referencias ambiguas — 2026-11-30

- [x] Validar `relatedAssertionId` antes de excluir referencias ambiguas.
- [x] Mantener exclusión de nodos ambiguos del grafo de relaciones.
- [x] Añadir prueba de regresión para identificador destino vacío.
- [x] Versionar auditor y actualizar contrato/documentación.
- [ ] Confirmar typecheck y pruebas de Carpeta 3.
- [ ] Confirmar integraciones 2→3 y 1→2→3.

### Enlaces de preparación y resolución — 2026-11-30

- [x] Indexar setups respaldados por ID para detectar destinos que pertenecen a otro hilo.
- [x] Emitir señal específica ante payoff enlazado a setup de hilo distinto.
- [x] Mantener la comprobación de resolución parcial dentro del mismo hilo.
- [x] Añadir prueba de regresión y actualizar documentación.
- [ ] Confirmar workflow de Área 3.
- [ ] Confirmar integraciones 2→3 y 1→2→3.


### Reparación de CI — enlaces setup/payoff entre hilos (2026-11-30)

- [x] Corregir la referencia al índice global `setupsById` en la auditoría de preparación.
- [x] Emitir la señal de enlace entre hilos con evidencia del setup y del payoff.
- [x] Incorporar el mapeo informativo de continuidad en el adaptador y versionarlo a 0.2.0.
- [x] Añadir prueba del mapeo del adaptador; conservar la regresión existente del auditor.
- [x] Documentar el contrato y registrar el bloqueo de CI que motivó la reparación.
- [ ] Confirmar typecheck, build y suite de Área 3.
- [ ] Confirmar integración 2→3 y matriz global 1→2→3 para el commit documentado.

**Criterio:** una referencia a un setup existente en otro hilo debe ser visible como enlace inconsistente; nunca debe desaparecer silenciosamente ni convertirse en una fusión implícita de hilos.

### Ajuste de pruebas del adaptador setup/payoff (2026-11-30)

- [x] Corregir la expectativa del total de señales convertibles: cinco tipos admitidos.
- [x] Leer la explicación desde el campo público `finding.explanation`, no desde `finding.value`.
- [ ] Revalidar typecheck, build y suite completa de Área 3.
- [ ] Revalidar integraciones 2→3 y 1→2→3.

**Estado:** aserciones corregidas tras observar 888/890 pruebas aprobadas en la primera ejecución; el nuevo CI debe confirmar el resultado final.

### Resultado de objetivos — evidencia positiva y precedencia temporal (2026-11-30)

- [x] Evitar que consecuencias `unknown`, `unrelated`, `blocks-goal` o `changes-goal` prueben el cumplimiento de un objetivo.
- [x] Exigir consecuencia `advances-goal` del mismo personaje y línea temporal, estrictamente posterior al objetivo.
- [x] Diferenciar empate cronológico con `goal-outcome-chronology-unordered`, sin declarar ausencia de resultado.
- [x] Mapear el empate a hallazgo informativo de continuidad temporal.
- [x] Añadir pruebas positivas y negativas para efectos y órdenes cronológicos.
- [x] Versionar auditoría y adaptador a 0.2.0 y actualizar documentación.
- [x] Área 3 CI #46469547334: typecheck/build y 895/895 pruebas aprobadas (snapshot 97d1129e).
- [x] Integración 2→3 CI #46469547354: compilación, suites de Áreas 2 y 3 y pruebas E2E aprobadas.
- [ ] Confirmar la matriz global 1→2→3; sigue en ejecución al registrar este estado.

**Criterio:** un objetivo no se considera respaldado por cualquier consecuencia nominalmente enlazada; hace falta una consecuencia positiva y posterior. Los empates no prueban precedencia.

### Matriz completa de fases de objetivos — versión 0.3.0 (2026-11-30)

- [x] Exponer conteos independientes para established, pursued, challenged, changed y unknown.
- [x] Mantener separados fulfilled, abandoned, paused y resumed.
- [x] Añadir prueba que cubre las nueve fases posibles en una misma línea temporal.
- [x] Actualizar versiones de auditoría/adaptador y documentación.
- [ ] Confirmar typecheck, build y suite de Área 3.
- [ ] Confirmar integración 2→3 y matriz global 1→2→3.

**Criterio:** suspensión, modificación e indeterminación no se equiparan a abandono ni cumplimiento.

### Relaciones entre personajes — integridad de IDs y cronología (2026-11-30)

- [x] Rechazar `chronologyOrder` negativo, fraccionario o no seguro.
- [x] Exigir `eventId` único incluso en eventos excluidos por ambigüedad.
- [x] Mantener la exclusión de eventos ambiguos de la progresión relacional.
- [x] Añadir pruebas de regresión y actualizar contrato/documentación a 0.3.0.
- [x] Área 3 CI #46470595046: success.
- [x] Integración 2→3 CI #46470595006: success.
- [x] Matriz global 1→2→3 CI #46470595087: success.

**Criterio:** la ambigüedad reduce la participación del evento en el análisis, no la exigencia de integridad del registro; el orden cronológico debe ser ordinal y no negativo.


### Evolución de personajes — identidad y empates cronológicos (2026-11-30)

- [x] Exigir orden cronológico entero seguro no negativo.
- [x] Validar unicidad de `eventId` también para eventos ambiguos excluidos.
- [x] Excluir transiciones adyacentes que dependan de grupos con `chronologyOrder` empatado.
- [x] Exponer `excludedUnorderedEventPairs` para informar la cobertura temporal omitida.
- [x] Añadir pruebas de cronología negativa, colisión de IDs y empates con vecinos.
- [x] Actualizar auditoría y adaptador documental a la fuente 0.2.0.
- [x] Área 3 CI #46471299499: typecheck/build y 899/899 pruebas aprobadas.
- [x] Integración 2→3 CI #46471299449: success.
- [x] Matriz global 1→2→3 CI #46471299255: success.

**Criterio:** la posición textual y el ID sirven para orden estable de salida, nunca para decidir cuál evento narrativo ocurrió primero cuando la fuente los marca con igual orden.


**Ajuste de fixture tras CI inicial:** se corrigieron los offsets de búsqueda de dos extractos en la prueba de empates cronológicos. La validación final queda pendiente del workflow del commit correctivo.


### Conocimiento y memoria — precedencia temporal conservadora (2026-11-30)

- [x] Rechazar `chronologyOrder` negativo, fraccionario o no seguro.
- [x] Comprobar unicidad de `eventId` incluso para entradas ambiguas excluidas.
- [x] Excluir órdenes empatados de la progresión temporal de conocimiento.
- [x] Excluir órdenes empatados de formación/olvido/uso/corrección de memoria.
- [x] Exponer `excludedUnorderedEvents` en ambos informes.
- [x] Versionar fuentes y adaptadores a 0.2.0.
- [x] Añadir pruebas de regresión y documentar las reglas.
- [x] Área 3 CI #46472433054: typecheck/build y 904/904 pruebas aprobadas.
- [x] Integración 2→3 CI #46472433058: success.
- [x] Matriz global 1→2→3 CI #46472433588: success.

**Criterio:** offsets textuales e IDs pueden estabilizar una salida, pero no establecen precedencia narrativa si la fuente registra el mismo orden cronológico.


**Ajuste de incertidumbre tras CI inicial:** cuando una formación/adquisición está empatada, su exclusión no debe convertirse en prueba de que nunca existió. Se añadió lógica para suprimir falsas señales de uso anterior y una prueba adicional para adquisición empatada anterior a un uso. La validación final corresponde al CI del nuevo snapshot.


### Acciones de personajes — unicidad de identidad (2026-11-30)

- [x] Validar unicidad de `characterId/actionId` antes de excluir referencias ambiguas.
- [x] Añadir regresión para colisión entre referencia ambigua y respaldada.
- [x] Versionar auditoría y adaptador a 0.2.0.
- [x] Actualizar documentación y bitácora.
- [x] Área 3 CI #46472887747: typecheck/build y 905/905 pruebas aprobadas.
- [x] Integración 2→3 CI #46472887794: success.
- [x] Matriz global 1→2→3 CI #46472887736: success.

**Criterio:** la ambigüedad no convierte una identidad duplicada en una identidad válida.


### Motivaciones e interacciones de conflicto — integridad de identidades (2026-11-30)

- [x] Comprobar duplicados de referencia/evidencia de motivación antes de excluir ambigüedad.
- [x] Comprobar IDs de eventos de conflicto en todo el lote.
- [x] Comprobar IDs de interacciones en todo el lote.
- [x] Añadir regresiones para duplicados entre registros ambiguos y respaldados.
- [x] Versionar auditorías y adaptadores a 0.2.0.
- [x] Documentar contratos y límites.
- [x] Área 3 CI #46474037889: typecheck/build y 908/908 pruebas aprobadas.
- [x] Integración 2→3 CI #46474037672: success.
- [ ] Integración global #46474037881: bloqueada por errores TypeScript en Carpeta 1 (`canonical-document-language-segmentation.ts`, líneas 590, 732, 772–775); fuera del alcance de esta tarea.

**Criterio:** los registros ambiguos no participan en inferencias, pero sí deben respetar integridad de identidad y evidencia.

**Corrección CI:** compilación inicial detectó la declaración ausente del conjunto `conflictEventIds`; ya se añadió. La validación pendiente debe corresponder al nuevo snapshot posterior a este arreglo.

**Ajuste de recuento tras CI:** se separó el contador de interacciones respaldadas del conjunto global de IDs (que incluye ambiguas para validar unicidad). Esto mantiene la semántica de exclusión y el recuento de entradas válidas.


### Agencia narrativa — integridad de identidad y evidencia (2026-11-30)

- [x] Validar `eventId` único en todo el lote antes de excluir ambigüedad.
- [x] Validar rangos de evidencia únicos en todo el lote.
- [x] Añadir regresiones para duplicados ambiguo/respaldado.
- [x] Versionar fuente y adaptador a 0.2.0.
- [x] Actualizar documentación y bitácora.
- [x] Área 3 CI #46474854359: typecheck/build y 910/910 pruebas aprobadas.
- [x] Integración 2→3 CI #46474854296: success.
- [x] Matriz global 1→2→3 CI #46474854312: success; typecheck/build de las tres áreas aprobados; Área 1 560/560, Área 2 495/495, Área 3 910/910 y E2E 20/20; 0 fallos y 0 omitidas.

**Criterio:** ambigüedad no exime de integridad referencial; los eventos ambiguos no participan en inferencias.

**Corrección CI:** el índice de IDs global incluye entradas ambiguas solo para validar unicidad; el contador `indexedEvents` cuenta exclusivamente eventos respaldados. La regresión de exclusión de ambiguos quedó corregida y validada en el snapshot global #46474854312.


### Cronología narrativa — integridad de identidades y evidencias (2026-11-30)

- [x] Auditar el orden de validación de eventos ambiguos y respaldados en `auditNarrativeTimeline`.
- [x] Validar `assertionId` único en todo el lote antes de excluir ambigüedad.
- [x] Validar rangos de evidencia únicos por `timelineId` en todo el lote.
- [x] Mantener eventos ambiguos fuera de `indexedEvents`, agrupaciones e inversiones temporales.
- [x] Añadir regresiones para colisión de ID ambiguo/respaldado y rango duplicado ambiguo/respaldado.
- [x] Versionar auditoría fuente a 0.4.0; el adaptador editorial permanece en 0.2.0 sin cambio de contrato.
- [x] Documentar la distinción entre integridad del lote e inclusión inferencial.
- [ ] Confirmar typecheck/build y suite de Carpeta 3 en CI.
- [ ] Confirmar integración 2→3 y matriz global 1→2→3 en el snapshot final.

**Criterio:** la ambigüedad impide inferir cronología, pero no exime de unicidad de identidad ni de evidencia. Una colisión debe fallar de forma explícita; no debe resolverse descartando silenciosamente el registro ambiguo.


### Adaptador de cronología — validación defensiva de evidencias (2026-11-30)

- [x] Validar identidad documental/revisión antes de convertir señales en hallazgos.
- [x] Omitir señales locales con extracto que no coincide con el snapshot y registrar cobertura parcial.
- [x] Rechazar explícitamente evidencia de otro proyecto, documento o revisión.
- [x] Rechazar offsets fuera de rango, no enteros o que dividan pares sustitutos UTF-16.
- [x] Añadir pruebas para extractos alterados y offsets que dividen pares sustitutos.
- [x] Mantener intactos la API y el contrato 0.2.0 del adaptador.
- [ ] Confirmar typecheck, build y suite completa de Carpeta 3 en CI.
- [ ] Confirmar integraciones 2→3 y 1→2→3 sobre el commit final.

**Incidencia de validación:** la primera ejecución detectó que una evidencia de otra revisión se estaba clasificando como omisión local. Se ajustó la frontera: las evidencias ajenas se rechazan; solo los defectos de localización dentro de la identidad esperada se omiten con cobertura parcial.


### Coherencia narrativa global — límites de evidencia Unicode (2026-11-30)

- [x] Revisar validación literal de evidencias de observaciones y enlaces.
- [x] Detectar offsets que dividen pares sustitutos UTF-16 en inicio o fin.
- [x] Rechazar evidencia parcial de caracteres Unicode antes de agrupar observaciones.
- [x] Añadir pruebas independientes para evidencia de observación y evidencia de enlace.
- [x] Documentar la frontera de integridad sin cambiar el contrato ni la versión 0.1.0.
- [ ] Confirmar typecheck, build y suite de Carpeta 3 en CI.
- [ ] Confirmar integración 2→3 y matriz global 1→2→3 sobre el commit final.

**Criterio:** un rango de evidencia debe delimitar caracteres completos. Que slice() reproduzca una unidad UTF-16 aislada no convierte esa mitad en evidencia textual válida.


### Adaptador de menciones de entidades — límites Unicode (2026-11-30)

- [x] Revisar la frontera de evidencia entre la extracción de entidades de Carpeta 2 y recurrencia de Carpeta 3.
- [x] Rechazar offsets de evidencia que dividen pares sustitutos UTF-16.
- [x] Añadir pruebas para mitades alta y baja de caracteres suplementarios.
- [x] Documentar la validación en el contrato de integración sin modificar APIs ni versiones.
- [ ] Confirmar typecheck, build y suite completa de Carpeta 3 en CI.
- [ ] Confirmar integraciones 2→3 y 1→2→3 sobre el commit documental final.

**Frontera de responsabilidad:** Carpeta 2 sigue siendo responsable de descubrir y resolver menciones; Carpeta 3 valida evidencia y analiza recurrencia. No se duplica extracción ni se modifica el manuscrito.


### Auditorías de continuidad — integridad de evidencia Unicode (2026-11-30)

- [x] Revisar validación de evidencia en evolución de personajes, memoria y relaciones.
- [x] Rechazar offsets de inicio o fin que dividen pares sustitutos UTF-16.
- [x] Añadir pruebas de regresión independientes para las tres auditorías.
- [x] Documentar la protección sin alterar contratos ni versiones.
- [ ] Confirmar typecheck, build y suite de Carpeta 3 en CI.
- [ ] Confirmar integración 2→3 y matriz global 1→2→3 en el commit final.

**Alcance:** la Carpeta 3 continúa consumiendo eventos, identidades y cronología aportados por sus fuentes; esta corrección solo refuerza la integridad de la evidencia textual y no duplica extracción ni resuelve identidades.


### Continuidad de objetos narrativos — versión 0.1.0 (2026-11-30)

- [x] Crear auditor consumidor de eventos de objetos con identidad estable y cronología explícita.
- [x] Revisar uso posterior a pérdida/destrucción y reaparición posterior a destrucción.
- [x] Validar snapshot, evidencia Unicode, IDs, duplicados, ambigüedad y empates temporales.
- [x] Añadir pruebas automatizadas y exportación pública desde `src/index.ts`.
- [x] Documentar límites y dependencia del productor de Carpeta 2.
- [ ] Ejecutar typecheck, build y suite completa de Carpeta 3.
- [ ] Confirmar integración 2→3 y matriz global 1→2→3.
- [ ] Ampliar el contrato cuando Carpeta 2 entregue eventos de ubicación y custodia con procedencia verificable.

**Frontera:** Carpeta 3 consume identidades y eventos; no vuelve a extraer entidades ni decide por sí misma quién posee un objeto.


### Integración de continuidad de objetos al informe editorial común (2026-11-30)

- [x] Crear adaptador de señales de objetos a `EngineFinding` y taxonomía editorial existente.
- [x] Conservar ambas evidencias, IDs de evento, identidad del objeto y línea temporal.
- [x] Marcar hallazgos como `candidate/unreviewed` e informativos, sin confirmar contradicciones.
- [x] Propagar exclusiones y señales omitidas como cobertura parcial y diagnósticos.
- [x] Añadir pruebas de conversión, evidencia obsoleta, Unicode, límites, determinismo e inmutabilidad.
- [x] Documentar cómo incorporar la salida al lote editorial común.
- [ ] Validar typecheck, build, suite completa y workflows de integración sobre el commit final.
- [ ] Conectar el productor upstream de eventos de objetos con identidades estables y evidencia.


### Endurecimiento de estados de objetos (2026-11-30)

- [x] Separar recuperación tras pérdida de reparación tras destrucción.
- [x] Mantener el objeto como no disponible después de `destroyed → found`.
- [x] Exigir un evento explícito `repaired` para restablecer disponibilidad tras destrucción.
- [x] Añadir pruebas para uso después de destrucción y recuperación explícita.
- [x] Actualizar versión y documentación a 0.2.0.
- [ ] Validar build, suite Area 3 e integraciones 2→3 y 1→2→3.
- [ ] Desarrollar auditoría de posesión/ubicación con transferencias explícitas y evidencia.

## Bitácora — auditoría de custodia de objetos — 2026-11-30

- [x] Revalidar CI de la corrección de continuidad 0.2.0: Carpeta 3, integración 2→3 e integración 1→2→3 aprobadas para el commit c87c089de02417d1aba8d33b2f6fdb66cb4373ea (runs #46478205350, #46478205467 y #46478205341).
- [x] Inspeccionar contratos públicos de Carpeta 2 y Carpeta 3, taxonomía editorial y auditor actual de objetos.
- [x] Confirmar que el contrato genérico de Carpeta 2 no define eventos tipados de objetos, transferencias, poseedores o trayectos de ubicación; el inventario de 2/src no muestra un productor específico de eventos de custodia.
- [x] Documentar en docs/AUDITORIA_CONTINUIDAD_OBJETOS.md el contrato upstream mínimo, reglas de abstención y reparto de responsabilidades.
- [ ] Solicitar/implementar en Carpeta 2 el productor tipado de eventos de objetos con evidencia exacta, identidad estable, poseedor anterior/nuevo y ubicación origen/destino.
- [ ] Obtener fixtures reales del productor y acordar versionado/serialización del contrato entre áreas.
- [ ] Implementar en Carpeta 3 el consumidor de custodia y ubicación, adaptador editorial y pruebas positivas, negativas, ambiguas, empates temporales y evidencia obsoleta.

Decisión técnica: no se añade aún un auditor de custodia basado en holderCharacterId/locationId aislados. Esos campos no demuestran transferencia ni trayecto. El trabajo de Carpeta 3 se reanuda en cuanto exista el contrato upstream; mientras tanto se mantiene la auditoría de disponibilidad de objetos ya implementada, sin ampliar sus afirmaciones.
## Bitácora — contrato y consumidor de eventos de objetos — 2026-11-30

- [x] Recibir el contrato versionado 0.1.0 de Carpeta 2 con evidencia ligada a proyecto/snapshot.
- [x] Añadir adaptador en Carpeta 3 que valida versión, proyecto, documento y revisión del lote antes de invocar el auditor de continuidad existente.
- [x] Añadir pruebas del flujo lote→auditor, rechazo de sobre incompatible y conservación de eventos ambiguos.
- [ ] Confirmar CI de los últimos commits de ambas áreas.
- [ ] Esperar productor semántico real de Carpeta 2 y crear E2E texto→evento→auditor→hallazgo editorial.

El adaptador no extrae eventos, no infiere posesión ni modifica el manuscrito. El contrato de Carpeta 2 es un validador de DTO; el extractor semántico aún no existe.
### Avance del consumidor de eventos de objetos — validación específica 2026-11-30

- [x] El adaptador de lote ahora compone auditoría de continuidad y `adaptNarrativeObjectReportToEditorialFindings` en una sola operación, preservando dos evidencias y estado `candidate/unreviewed`.
- [x] Prueba unitaria añadida para el recorrido lote validado→auditor→hallazgo editorial.
- [x] CI específica 2→3 del SHA `59e1018bf995722c729c50280c223db25affaf54`: Carpeta 2 **502/502**, Carpeta 3 **941/941** y suite E2E existente **14/14**; workflow success [#46479849790](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46479849790).
- [ ] Productor semántico de eventos de objetos en Carpeta 2 y E2E real desde texto siguen pendientes; las 14 pruebas E2E aprobadas son las existentes y no incluyen todavía un productor real de objetos.
### Dependencia actualizada de Carpeta 2 — 2026-11-30

Carpeta 2 incorporó descubrimiento léxico de menciones de acciones sobre objetos y lo expuso por el proveedor narrativo. Sus resultados son exclusivamente `review-required` o `ambiguous`; no contienen cronología narrativa confirmada ni roles de transferencia. Por diseño, todavía no se deben convertir directamente en eventos consumibles por el auditor de Carpeta 3. La conexión lote validado→auditor→hallazgo editorial permanece disponible para eventos que sí hayan sido confirmados por un productor/revisor con evidencia y cronología explícitas.
### Verificación de la dependencia de eventos de objetos — 2026-11-30

Carpeta 2 ya publica descubrimiento léxico de menciones candidatas y la operación del proveedor narrativo. Sus propuestas no se consumen aún como hechos por el auditor de Carpeta 3: requieren revisión/confirmación semántica y cronología explícita. La integración 2→3 y la verificación global 1→2→3 quedaron aprobadas para el SHA `8d2b75387742f81dd8e1a088636f140d271c81e6` (runs #46482599799 y #46482599996).
### Puerta de revisión de eventos de objetos — 2026-11-30

Carpeta 2 añadió una función de promoción explícita: solo candidatos confirmados por una decisión externa, con cronología narrativa y roles requeridos, pueden formar el lote de eventos soportados. El adaptador de Carpeta 3 puede consumir ese lote sin duplicar extracción. La revisión semántica automática sigue pendiente; no se aceptan propuestas léxicas sin confirmar.
### E2E de continuidad de objetos desde Carpeta 2 — 2026-11-30

Se añadió una prueba real 2→3 que consume el descubrimiento del proveedor de Carpeta 2, su lote revisado/validado y el adaptador de continuidad de esta carpeta tras JSON roundtrip. Comprueba `lost → used`, hallazgo editorial `candidate/unreviewed`, dos evidencias ancladas y ausencia de modificación del texto. CI específica aprobada en el commit `1686c8dfed8df549cd5c47c02497968859461586` ([run #46484416679](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46484416679)). El análisis semántico automático y la extracción sintáctica siguen pendientes.
### Entrada contextual de eventos de objetos desde Carpeta 2 — 2026-11-30

Carpeta 2 incorpora alertas locales configurables para negación, modalidad, condicionalidad y discurso referido. Los candidatos marcados por estos contextos permanecen `ambiguous` y no pueden promoverse a eventos soportados mediante la revisión normal. El consumidor de Carpeta 3 mantiene su contrato sin cambios y recibe únicamente lotes validados. La integración 2→3 aprobó 518/518 pruebas de Área 2, 941/941 de Área 3 y 15/15 E2E; la matriz global 1→2→3 aprobó 571/571, 518/518, 941/941 y 21/21 E2E, respectivamente, en el commit `fe650d330500bbe4fde621f2481a9c748d1a128d`.
### Conservación de acciones múltiples en el productor de Carpeta 2 — 2026-11-30

El productor upstream ahora conserva cada acción detectada junto a los objetos de la oración como propuesta separada; las relaciones no resueltas quedan `ambiguous` y no se promueven automáticamente. El contrato del consumidor de Carpeta 3 no cambia. La CI Área 2→3 aprobó 518/518, 941/941 y 15/15 E2E; la matriz global 1→2→3 aprobó 571/571, 518/518, 941/941 y 21/21 E2E, en el commit `864b84ff0aa1edcb0ab3318426c91dc180b728e2`.
### Evidencia de acciones múltiples del productor — 2026-11-30

El productor de Carpeta 2 conserva propuestas separadas y ahora delimita la evidencia de cada acción usando la mención de objeto más cercana. Esta delimitación no eleva la propuesta a relación sintáctica confirmada; las combinaciones con varias acciones o menciones siguen siendo ambiguas. El contrato de eventos y el adaptador de Carpeta 3 permanecen sin cambios.


### Continuidad de objetos — precedencia de destrucción sobre pérdida (2026-11-30)

Se corrigió una transición de estado que podía debilitar una destrucción ya registrada. En la versión 0.2.1, un evento posterior `lost` no reemplaza la causa `destroyed`; el objeto permanece no disponible hasta un evento explícito `repaired`. La recuperación `found` sigue siendo suficiente únicamente para una pérdida no precedida por destrucción.

Se añadieron dos regresiones para `destroyed → lost → found → used` y `destroyed → lost → used`. La primera debe conservar tanto la señal de reaparición como el uso posterior a destrucción; la segunda debe vincular el uso a la destrucción original. No se cambia la API del auditor ni se infieren hechos desde el texto.

**Archivos:** `src/narrative-object-continuity-audit.ts`, `tests/narrative-object-continuity-audit.test.mjs`, `package.json`, `docs/AUDITORIA_CONTINUIDAD_OBJETOS.md`, más esta documentación operativa.

**Validación:** cambios publicados en commits secuenciales; typecheck, build, suite completa e integraciones 2→3 / 1→2→3 quedan pendientes de ejecución CI del snapshot final. No se afirma que las pruebas hayan pasado hasta comprobar esos workflows.


### Validación CI — precedencia de destrucción sobre pérdida (snapshot 83d1e8a1, 2026-11-30)

- Área 3 #46490817130: **943/943 pruebas aprobadas**, typecheck y build correctos.
- Integración 2→3 #46490817172: workflow **success**; compilación/typecheck de ambas áreas, suites de Carpetas 2 y 3 y **21/21 E2E** aprobadas.
- Matriz global 1→2→3 #46490817074: workflow **success**; Área 1 **586/586**, Área 2 **534/534**, Área 3 **943/943** y E2E **21/21**, sin fallos ni pruebas omitidas.
- Las dos regresiones de precedencia de estado están incluidas en las 943 pruebas del Área 3.
- SHA validado: `83d1e8a1e04c57bf4f7507bf72996562f4639e33`.

La validación acredita el snapshot indicado. Los commits documentales posteriores deben conservar la misma suite y se vuelven a comprobar mediante CI cuando corresponda.


### Auditoría de memoria — no inferir ausencia de formación (2026-11-30)

Se corrigió `character-memory-audit`: si el lote no contiene ningún evento `formed`, no se genera `memory-used-before-formation`. La señal requiere una primera formación ordenada posterior al uso y se suprime si una formación empatada pudo ocurrir antes o en el mismo orden. La ausencia de evidencia de formación no equivale a evidencia de inexistencia del recuerdo.

Se añadieron dos pruebas de regresión: uso sin ningún evento de formación y formación empatada anterior al uso con otra formación posterior. Se conserva la detección del uso anterior a una formación posterior inequívoca. Documentación actualizada en `docs/AUDITORIA_MEMORIA_PERSONAJES.md`.

**Validación pendiente:** typecheck, build, suite de Área 3, integración 2→3 y contratos globales 1→2→3 del nuevo snapshot. No se anticipa resultado de CI.


### 2026-11-30 — Continuidad del conocimiento tras el olvido (versión 0.2.1)

- **Objetivo:** completar el tratamiento del evento `forgotten` ya presente en el contrato de conocimiento.
- **Problema detectado:** el auditor aceptaba eventos de olvido, pero no evaluaba el uso posterior de información olvidada; el evento quedaba sin efecto sobre la progresión.
- **Decisión técnica:** emitir `relied-on-after-forgetting` solo cuando existe olvido ordenado, uso posterior `relied-on` y no hay readquisición ni evento empatado intermedio que impida establecer precedencia. Una adquisición posterior restablece el estado anotado.
- **Archivos modificados:** `src/character-knowledge-audit.ts`, `src/character-knowledge-finding-adapter.ts`, `tests/character-knowledge-audit.test.mjs`, `tests/character-knowledge-finding-adapter.test.mjs`, `docs/AUDITORIA_CONOCIMIENTO_PERSONAJES.md`.
- **Pruebas añadidas:** olvido seguido de uso; readquisición antes del uso; evento empatado que impide inferencia; adaptación editorial con ambas evidencias y rechazo de evidencia relacionada ausente.
- **Límites:** la señal no afirma error psicológico ni impide que el autor describa una recuperación espontánea; requiere anotación explícita de adquisición para restablecer el estado en este contrato.
- **Validación real:** Área 3 aprobada en CI (typecheck, build y 956/956 pruebas; 0 fallos, 0 omitidas). Integración 2→3 y global 1→2→3 ejecutaron 956/956 pruebas de Área 3 y 15/15 o 21/21 E2E, respectivamente, pero ambos workflows terminaron fallando por una prueba ajena en Carpeta 2: `2/tests/entity-mentions.test.mjs`, que espera una lista de capabilities sin `narrative-object-event-review.explicit-decision-gated`, presente en la salida actual. No se modificó Carpeta 2 por ser área propietaria. Logs: Área 3 https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46493012346; 2→3 https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46493012212; global https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46493012330.
- **Compatibilidad:** cambio aditivo en razones del reporte; no cambia los campos requeridos de entrada ni el contrato general de integración.


### 2026-11-30 — Procedencia de información entre personajes (versión 0.3.0)

- **Objetivo:** auditar transmisiones de información cuando la fuente identifica expresamente al personaje comunicador.
- **Problema detectado:** el contrato ya aceptaba `sourceId`, pero no contrastaba la adquisición del destinatario con la adquisición registrada por la fuente.
- **Decisión técnica:** generar `acquired-before-source-knew` solo si el destinatario adquiere la misma identidad de conocimiento y línea temporal antes de la primera adquisición registrada de la fuente. No se infiere desconocimiento cuando faltan eventos de la fuente.
- **Archivos modificados:** `src/character-knowledge-audit.ts`, `src/character-knowledge-finding-adapter.ts`, `tests/character-knowledge-audit.test.mjs`, `tests/character-knowledge-finding-adapter.test.mjs`, `docs/AUDITORIA_CONOCIMIENTO_PERSONAJES.md`.
- **Pruebas añadidas:** transmisión anterior a la adquisición de la fuente; ausencia de eventos de fuente; adquisición previa o empatada; separación por identidad de conocimiento y línea temporal; conversión editorial que exige fuente y evidencia relacionada.
- **Límites:** la señal puede deberse a una fuente indirecta, conocimiento anterior al fragmento o anotación incompleta. No afirma imposibilidad de transmisión ni deduce secretos no registrados.
- **Validación:** pendiente de CI para typecheck, build, suite Área 3 e integraciones 2→3 y 1→2→3.
- **Compatibilidad:** ampliación aditiva de razones de revisión y metadatos de evidencia; no modifica la estructura de integración general.


### 2026-11-30 — Integridad de cronología en diálogos y revelaciones (versión 0.2.0)

- **Hallazgo:** la auditoría trataba una pregunta y su respuesta con el mismo `chronologyOrder` como si la respuesta precediera a la pregunta. También admitía órdenes negativos y podía no detectar IDs duplicados cuando una de las intervenciones era ambigua.
- **Cambios:** `character-dialogue-audit.ts` 0.2.0 exige orden seguro no negativo, valida `utteranceId` en todo el lote y distingue `answer-question-order-unresolved` de `answer-precedes-question`. La validación de participantes se mantiene independiente del orden.
- **Adaptador:** `character-dialogue-finding-adapter.ts` 0.2.0 convierte el empate en señal informativa de continuidad temporal con evidencia de ambas intervenciones.
- **Pruebas:** empate cronológico, orden negativo, colisión de ID ambiguo/respaldado y conversión editorial del nuevo motivo.
- **Límites:** no se infiere el punto de vista del lector ni se interpreta una revelación como error; `not-yet-known` puede describir precisamente una revelación intencional. El productor de anotaciones y la integración upstream siguen pendientes.
- **Validación:** pendiente de CI para typecheck, build, suite Área 3 e integraciones.


## Validación de la corrección de cronología de diálogos — snapshot `e3e04e5fc2f94d6217deca2ceed609818f462b9f`

- Área 3 #46494638476: **success**, typecheck y build correctos, **958/958 pruebas aprobadas**, 0 fallos y 0 omitidas.
- Integración 2→3 #46494638502: **success**.
- Matriz global 1→2→3 #46494638480: seguía en ejecución al registrar esta evidencia; no se declara aprobada.
- Los commits posteriores solo ajustaron la expectativa de una prueba y el nombre descriptivo de esa prueba; dispararon nuevas ejecuciones para el snapshot actualizado.


### 2026-11-30 — Auditoría explícita de perspectivas y revelaciones (versión 0.1.0)

- **Nuevo consumidor:** `narrative-perspective-audit.ts` representa por separado lector, narrador y personaje; consume actos explícitos `concealed`, `hinted`, `revealed` y `referenced` por identidad informativa y línea temporal.
- **Regla de estado:** una pista no revela; solo una ocultación explícita establece estado oculto; una referencia posterior durante ese estado genera señal candidata. La ausencia de eventos no prueba desconocimiento.
- **Cronología:** los empates entre ocultación/referencia o revelación/referencia no permiten inferir precedencia; ocultación y revelación empatadas dejan el estado indeterminado. Se conservan todas las primeras revelaciones empatadas.
- **Adaptador:** `narrative-perspective-finding-adapter.ts` convierte únicamente señales con evidencia exacta de referencia y ocultación en hallazgos `candidate/unreviewed`, severidad informativa.
- **Pruebas:** perspectivas independientes; pistas; secuencias ocultar/revelar; información y timelines aislados; empates; ambigüedad; IDs duplicados; evidencia exacta; salida inmutable; adaptación editorial y no promoción a coherencia global.
- **Responsabilidades:** no duplica la progresión de conocimiento de personajes ni la auditoría de diálogo. El productor upstream de perspectivas y la integración de extremo a extremo quedan pendientes en su área responsable.
- **Validación:** CI del snapshot de código y pruebas pendiente de confirmación.


## Validación de auditoría de perspectivas — snapshot `27ab0efa872eb61b9d4ce43db9c9569b69ee7c7e`

- Área 3 #46496057523: **success**, TypeScript y build correctos, **979/979 pruebas aprobadas**, 0 fallos y 0 omitidas.
- Integración 2→3 #46496057292: **success**.
- Integración global 1→2→3 #46496057095: **success**.
- La señal de referencia durante ocultación explícita mantiene severidad informativa y evidencia de ambos eventos; no se promueve automáticamente a error ni a observación global confirmada.


## Validación final de auditoría de perspectivas — snapshot `c8e52f1532c737f5c6ff7cba795c1854295166cc`

- Área 3 #46496494964: **success**, typecheck/build correctos, **980/980 pruebas aprobadas**, 0 fallos y 0 omitidas.
- Integración 2→3 #46496494760: **success**.
- Integración global 1→2→3 #46496494807: **success**.
- El contador de eventos no ordenables cuenta IDs únicos y los empates no se convierten en precedencias inventadas.
- **Siguiente dependencia:** el productor de Área 2 debe emitir el contrato tipado de perspectiva/revelación descrito en `AUDITORIA_PERSPECTIVAS_NARRATIVAS.md`. Carpeta 3 permanece como consumidora y no modifica la extracción upstream.


### Inventario de dependencias de perspectivas upstream

- Se revisaron los contratos de Área 2: el adaptador de participantes conversacionales aporta hablante/destinatario y pronombres no resueltos, pero no identidad de secreto, POV, lector, focalización del narrador ni secuencia de ocultación/revelación.
- El proveedor narrativo actual publica recurrencia de entidades/afirmaciones, eventos de objetos y relaciones de acción; no publica eventos de perspectiva.
- Se documentó que `narrator-reported` no equivale a perspectiva del narrador. No se añadió una conversión heurística ni se modificó Área 2.
- La integración queda condicionada a un productor tipado explícito de perspectivas/revelaciones.


### 2026-11-30 — Puente de procedencia para perspectivas narrativas (versión 0.1.0)

- Se inspeccionaron en solo lectura los productores de Área 2 `narrative-information-exposure-discovery.ts` y `narrative-information-concealment-discovery.ts`.
- Se comprobó que exposición declara expresamente `readerKnowledge: not-established` y `focalization: unresolved`; ocultación declara `deceptionEstablished: false` e `intentEstablished: false`. No se convierten esas señales en conocimiento/revelación/engaño confirmados.
- Se añadió `narrative-perspective-source-adapter.ts`, que vincula DTOs serializables de esos candidatos con anotaciones explícitas de perspectiva, secreto, timeline, cronología y evento, preservando evidencia y estados.
- Se añadieron 9 pruebas de contrato: adaptación, orden diegético explícito, exclusión de ambiguos, candidatos huérfanos, evidencia fuera de rango, snapshots ajenos, IDs duplicados, estados ambiguos y salida inmutable.
- Se exportó el adaptador desde el índice público. No se modificó código de Área 2.
- Validación CI de este bloque: pendiente.


### Proyección explícita de candidatos de Área 2

- Se añadieron `adaptInformationExposureCandidate` y `adaptInformationConcealmentCandidate` para normalizar las formas públicas observadas de ambos descubridores sin imports cruzados.
- Las pruebas verifican que la exposición no se convierte en conocimiento del lector y que una señal de ocultación no confirma engaño ni intención.
- Se añadió validación de `reviewStatus: candidate` y se conserva la obligación de anotar perspectiva, identidad informativa y cronología explícitas.
- Suite del bloque ampliada a 12 pruebas de puente; CI del snapshot final pendiente.


## Validación CI del puente de perspectivas — snapshot `a3dd9ddf3057d4ee3750851dac5cba578c29636f`

- Área 3 #46498243267: **success**, typecheck/build correctos, **992/992 pruebas**, 0 fallos y 0 omitidas.
- Integración Área 2→3 #46498243311: **success**, Área 2 546/546, Área 3 992/992, integración 15/15.
- Integración global 1→2→3 #46498243324: **success**, Área 1 611/611, Área 2 546/546, Área 3 992/992, E2E 21/21.
- Los normalizadores de candidatos upstream conservan la incertidumbre declarada por Área 2; la cronología y perspectiva solo se incorporan por anotación explícita.


### 2026-11-30 — Adaptador editorial de hilos abiertos upstream (0.1.0)

- Se revisó el productor anfitrión `narrative-open-thread-audit.ts`: ya agrupa promesas, preguntas, conflictos, amenazas, compromisos, objetos y misterios con evidencias por rol.
- Para evitar duplicación, Carpeta 3 no añade otro descubridor ni altera el productor; incorpora `narrative-open-thread-finding-adapter.ts`, que transforma evaluaciones upstream en candidatos de la taxonomía editorial.
- Se preservan los cinco estados de origen mediante mapeos conservadores; todos los resultados permanecen `candidate/unreviewed`.
- El adaptador valida snapshot exacto, revisión, offsets, extractos, estado stale, identidad de hilo, límites y truncamiento; incorpora projectId únicamente después de verificar evidencia.
- Se añadieron 12 pruebas de estados, evidencias por rol, snapshot, stale, límite, truncamiento, duplicación, inmutabilidad y no promoción global.
- Se documentó el límite de propiedad y la secuencia de integración en `docs/INTEGRACION_HILOS_ABIERTOS_UPSTREAM.md`.
- No se modificó código anfitrión ni las carpetas 1 y 2.
- CI de este bloque: pendiente.


## Validación CI del adaptador de hilos abiertos — snapshot de código `82c06f2133f54f2a6d01efd55bed335507f09f1f`

- Área 3 #46500572172: **success**; typecheck/build y **1.004/1.004 pruebas**, 0 fallos y 0 omitidas.
- Integración Área 2→3 #46500572128: **success**; Área 2 546/546, Área 3 1.004/1.004 y 15/15 pruebas de integración.
- Integración global 1→2→3 #46500572220: **success**; Área 1 611/611, Área 2 546/546, Área 3 1.004/1.004 y E2E 21/21.
- La primera ejecución detectó tres errores TS7006/TS7053 en la validación del DTO. Se tiparon explícitamente las colecciones y el estado indexado; el snapshot corregido superó typecheck, build y las tres integraciones.


## Operación explícita de perspectivas — 2026-11-30

- [x] Registrar narrative-perspective-audit en el dispatcher.
- [x] Conectar el auditor al registro snapshot-first con anotaciones options.events.
- [x] Propagar ambigüedad y orden empatado como partial.
- [x] Añadir pruebas de ejecución y evidencia.
- [ ] Confirmar typecheck/build y suite Área 3 en CI del commit.
- [ ] Conectar productor upstream solo cuando Área 2 publique DTO tipado de perspectiva/revelación.


## Integración de hilos abiertos al executor — 2026-11-30

- [x] Registrar `narrative-open-thread-findings` como operación explícita.
- [x] Reutilizar el adaptador editorial existente sobre el snapshot exacto.
- [x] Propagar truncamiento upstream y evidencia omitida como estado `partial`.
- [x] Añadir cuatro pruebas de ejecución del handler.
- [ ] Ejecutar y confirmar typecheck/build/suite Área 3 en CI.
- [ ] Acordar con Área 2 el campo versionado de informe de hilos abiertos antes de declarar integración automática 2→3.


## Ajuste de catálogo público y pruebas de regresión — 2026-11-30

- [x] Actualizar las expectativas de capacidades ejecutables en las pruebas del adaptador y text-quality.
- [x] Actualizar el número de operaciones reconocidas a 29.
- [ ] Reejecutar typecheck/build/suite y las integraciones 2→3 y global 1→2→3.


- [x] Ajustar el total de IDs reconocidos a 30 tras la segunda ejecución de CI.
- [ ] Confirmar nueva suite y matriz de integración sobre el commit corregido.


- [x] Typecheck/build y 1.012/1.012 pruebas Área 3 aprobadas en el snapshot `18f8394`.
- [ ] Confirmar matriz 2→3 y global 1→2→3 sobre el nuevo snapshot de código con comprobación de cancelación.


## Cierre de validación — hilos abiertos

- [x] Typecheck/build y suite Área 3 aprobados: 1.012/1.012.
- [x] Integración Área 2→3 aprobada: Área 2 555/555, Área 3 1.012/1.012, integración 15/15.
- [x] Matriz global 1→2→3 aprobada en el snapshot anterior: Área 1 631/631, Área 2 555/555, Área 3 1.012/1.012, E2E 21/21.
- [ ] Integración automática del productor de hilos abiertos desde el payload de Área 2: pendiente de que su contrato público exponga el DTO. La operación de Área 3 ya acepta el informe explícito en options.report.


## 2026-11-30 — Operación de informe priorizado

- [x] Conectar agregador y generador de informe al executor.
- [x] Registrar `editorial-prioritized-report` como capacidad ejecutable.
- [x] Propagar parcialidad, warnings, omissions y procedencia.
- [x] Cubrir entradas ausentes, fuentes duplicadas y cancelación.
- [ ] Confirmar typecheck/build/suite y matrices 2→3 y 1→2→3 en CI.


## Cierre de la operación de informe priorizado — 2026-11-30

- [x] Implementar y registrar `editorial-prioritized-report`.
- [x] Conservar procedencia, diagnósticos y parcialidad.
- [x] Typecheck/build y suite Área 3: 1.016/1.016 aprobadas.
- [x] Integración 2→3: Área 2 555/555, Área 3 1.016/1.016, integración 15/15.
- [x] Integración global 1→2→3: Área 1 659/659, Área 2 555/555, Área 3 1.016/1.016, E2E 21/21.
- [ ] Siguiente brecha: orquestación explícita de los analizadores ejecutables que alimentan `options.sources`; no inferir ni inventar fuentes ausentes.


## 2026-11-30 — Orquestación explícita inicial de fuentes editoriales

- [x] Añadir `editorial-analysis-workflow` al catálogo y al registro snapshot-first.
- [x] Ejecutar únicamente fuentes declaradas en `options.sourceRequests`.
- [x] Conectar perspectivas y hilos abiertos con sus adaptadores editoriales existentes.
- [x] Agregar resultados y crear el informe priorizado conservando procedencia y parcialidad.
- [x] Añadir pruebas positivas, negativas, de parcialidad, evidencia y cancelación.
- [ ] Ampliar el registro de fuentes solo cuando cada operación tenga un adaptador editorial tipado y probado.
- [ ] Ejecutar typecheck/build/tests y confirmar CI Área 3, 2→3 y 1→2→3 del nuevo snapshot.


## Corrección de catálogo — 2026-11-30
- [x] Actualizar expectativas de capacidades en las pruebas del adaptador público y text-quality (32 IDs reconocidos).
- [x] Repetir typecheck/build/tests y las integraciones 2→3 y 1→2→3 sobre el snapshot corregido.


## Validación CI — commit funcional `8695ef883d883aabe20c63063262d3614bfd14cd` — 2026-11-30

- Área 3 #46506126775: **success**; typecheck/build y **1.020/1.020 pruebas**, 0 fallos.
- Integración Área 2→3 #46506126770: **success**; Área 2 **562/562**, Área 3 **1.020/1.020**, integración **15/15**.
- Integración global 1→2→3 #46506127145: **success**; Área 1 **659/659**, Área 2 **562/562**, Área 3 **1.020/1.020**, E2E **21/21**.
- Typecheck y build de las tres áreas aprobaron. La integración global confirma el contrato compartido y el flujo E2E en este snapshot.
- La primera ejecución falló por tres expectativas antiguas del catálogo; tras actualizar las listas y el contador a 32, las tres puertas quedaron verdes.
- **Estado de esta entrega:** implementada y validada en el commit funcional indicado. El commit documental posterior no modifica código.


## Siguiente incremento — composición de referencias pronominales y descriptivas — 2026-11-30

- [x] Reutilizar el adaptador de candidatos pronominales de Área 2 y su conversor editorial.
- [x] Reutilizar el adaptador de referencias descriptivas aprobadas y su conversor editorial.
- [x] Validar evidencia actual e histórica con snapshots exactos.
- [x] Integrar ambas fuentes en `editorial-analysis-workflow` como solicitudes explícitas.
- [x] Elevar el límite de fuentes de tres a cinco sin permitir operaciones duplicadas.
- [x] Añadir pruebas de éxito, evidencia histórica ausente y propagación parcial.
- [ ] Ejecutar typecheck/build/suite y CI 2→3 y 1→2→3 en el snapshot publicado.
- [ ] Conectar automáticamente el payload de Carpeta 2 solo cuando el anfitrión acuerde el contrato de transporte de snapshots históricos; no inferirlos.

## 2026-11-30 — Ampliación del workflow editorial con causalidad

- [x] Reutilizar auditor causal y adaptador editorial existentes.
- [x] Admitir una sexta fuente explícita `narrative-causality-findings`.
- [x] Exigir cobertura, eventos y vínculos tipados; validar evidencia en snapshot.
- [x] Preservar correlación/causalidad separadas y hallazgos candidatos.
- [x] Añadir pruebas de éxito, parcialidad por ambigüedad y rechazo de entrada incompleta.
- [ ] Confirmar typecheck, build, suite Área 3 y matrices 2→3 / 1→2→3 en CI.
- [ ] Conectar productor upstream solo cuando exista DTO causal versionado y transporte de evidencias acordado.

## Cierre de causalidad anotada en workflow — 2026-11-30

- [x] Typecheck/build y suite Área 3: 1.030/1.030.
- [x] Integración 2→3: Área 2 574/574, Área 3 1.030/1.030, E2E 15/15.
- [!] CI global: typecheck/build y E2E 21/21 correctos; dos pruebas de expectativas textuales en Área 1 fallaron. Se documentan sin modificar código fuera de 3/.

## 2026-11-30 — Workflow de relaciones entre personajes

- [x] Reutilizar auditor de progresión y adaptador editorial existentes.
- [x] Añadir séptima fuente explícita `character-relationship-findings`.
- [x] Validar perspectiva, relación, línea temporal, orden y evidencia en snapshot.
- [x] Propagar ambigüedad y pares sin orden inequívoco como parcialidad.
- [x] Añadir pruebas positivas, ambiguas y malformadas.
- [x] Typecheck/build y suite Área 3: 1.033/1.033; integración 2→3: Área 2 587/587, Área 3 1.033/1.033, E2E 15/15; matriz global: Área 1 687/687, Área 2 587/587, Área 3 1.033/1.033, E2E 21/21.
- [ ] Conectar productor upstream solo cuando exista DTO versionado con semántica y evidencias acordadas.


## 2026-11-30 — Coherencia narrativa global

- [x] Conectar el auditor global existente como handler snapshot-first.
- [x] Exigir observaciones y enlaces explícitos, sin generar relaciones por similitud.
- [x] Reutilizar validación de proyecto/documento/revisión/offsets UTF-16 del auditor.
- [x] Propagar exclusiones ambiguas como resultado parcial.
- [x] Registrar la operación como capacidad ejecutable y actualizar expectativas de catálogo.
- [x] Añadir pruebas de contradicción explícita, ambigüedad e input incompleto.
- [ ] Ejecutar typecheck/build y suite completa de Área 3 en CI.
- [ ] Confirmar integración 2→3 y global 1→2→3 sobre el mismo commit.
- [ ] Acordar el DTO versionado upstream para observaciones y enlaces antes de declarar conexión automática desde Área 2.


## Cierre CI — coherencia narrativa global — 2026-11-30

- [x] Typecheck/build y suite Área 3: 1.036/1.036.
- [x] Integración Área 2→3: Área 2 587/587, Área 3 1.036/1.036, integración 15/15.
- [x] Integración global en el snapshot funcional: Área 1 710/710, Área 2 587/587, Área 3 1.036/1.036, E2E 21/21.
- [ ] Acordar DTO versionado upstream para observaciones y enlaces globales; no se declara transporte automático.


### Seguimiento externo de matriz global

- [x] Área 3 y 2→3 continúan verdes en el snapshot documental posterior.
- [!] Matriz global posterior bloqueada por una aserción de mayúsculas/minúsculas en Área 1 (format-capability-matrix.test.mjs:79); no modificar carpeta ajena.
- [ ] Repetir matriz global cuando Área 1 publique la corrección y confirme la suite completa.


### Cierre de la incidencia externa ING-001A

- [x] Área 1 corrigió las aserciones sensibles a capitalización.
- [x] Matriz global posterior aprobada: Área 1 745/745, Área 2 587/587, Área 3 1.036/1.036, E2E 21/21.
- [x] Área 3 y 2→3 también verdes en el mismo snapshot de documentación.


## 2026-11-30 — Contrato versionado de coherencia global

- [x] Definir el DTO serializable anfitrión→Área 3 con versión, productor e identidad del snapshot.
- [x] Validar versión exacta, producerId, proyecto/documento/revisión y límites de listas.
- [x] Conectar el handler al DTO versionado y conservar procedencia en la respuesta.
- [x] Actualizar mapa de integración y contrato técnico.
- [x] Añadir pruebas unitarias de DTO y pruebas de ejecución del handler.
- [ ] Ejecutar typecheck, build y suite completa de Área 3 en CI.
- [ ] Confirmar integraciones 2→3 y global 1→2→3 sobre el snapshot funcional.
- [ ] Coordinar productor upstream solo si el anfitrión o Área 2 puede emitir el sobre con observaciones revisadas y relaciones explícitas.


## Cierre CI — DTO versionado de coherencia global

- [x] Área 3: typecheck/build y 1.046/1.046 pruebas.
- [x] Integración 2→3: 15/15 pruebas.
- [x] Integración global: Área 3 1.046/1.046 y E2E 21/21.
- [ ] Verificar en el anfitrión la composición real del DTO a partir de observaciones revisadas y vínculos explícitos; la emisión automática upstream no está demostrada.


## 2026-11-30 — Integración de continuidad de objetos en informe editorial

- [x] Reutilizar el adaptador de lote de eventos y el adaptador de hallazgos ya existentes.
- [x] Añadir prueba de integración desde eventos versionados hasta lote y reporte priorizado.
- [x] Verificar en la prueba conservación de las dos evidencias, procedencia, estado de revisión y prioridad declarada.
- [x] Añadir caso de cobertura parcial por eventos ambiguos y rechazo de evidencia de revisión distinta.
- [ ] Ejecutar typecheck/build y suite Área 3 en CI para el commit de esta prueba.
- [ ] Confirmar workflows 2→3 y 1→2→3 sobre el mismo snapshot.
- [ ] No declarar transporte automático desde Área 2: el productor debe entregar el lote versionado al adaptador.


## 2026-11-30 — Integración de progresión de relaciones de personajes en informe editorial

- [x] Reutilizar auditoría y adaptador de relaciones existentes; no duplicar extracción ni semántica.
- [x] Añadir prueba de extremo a extremo hasta lote editorial e informe priorizado.
- [x] Verificar preservación de evidencia doble, identidad relacional y estado de revisión humana.
- [x] Cubrir eventos ambiguos y empates cronológicos sin inferir transiciones.
- [ ] Ejecutar typecheck/build y suite completa de Área 3 en CI.
- [ ] Confirmar integración 2→3 y global 1→2→3 para el commit funcional.
- [ ] Evaluar si el contrato upstream aporta eventos relacionales con identidad/perspectiva/orden explícitos; no inferirlos desde texto libre.


## 2026-11-30 — Integración de arcos de personaje en el informe editorial

- [x] Conectar adaptadores existentes de motivaciones, objetivos/decisiones y agencia narrativa con el agregador común.
- [x] Verificar informe priorizado con procedencia independiente por fuente y evidencias preservadas.
- [x] Verificar que los candidatos siguen sin revisión y que la confianza permanece sin calibrar.
- [x] Cubrir una fuente parcial junto a otra completa, conservando avisos y limitaciones sin descartar resultados válidos.
- [ ] Confirmar CI de Área 3 y los dos workflows de integración cruzada para este commit.
- [x] Integrar diálogo y memoria en el informe editorial común; la composición con conocimiento queda como siguiente ampliación a evaluar sin duplicar fuentes ya incluidas.


## Corrección de integración de arcos — 2026-11-30

- [x] Corregir el fixture de objetivos/decisiones: cada `itemId` debe tener una evidencia emparejada; la prueba enviaba dos IDs y una evidencia, por lo que el adaptador la omitía correctamente y marcaba la fuente como parcial.
- [ ] Confirmar nueva ejecución de CI tras la corrección.


- [x] Ajustar la expectativa de orden del informe: `report.items` sigue la priorización editorial, no el orden de entrada de fuentes. Se conserva la aserción separada del orden de `report.sources`.
- [ ] Confirmar CI posterior a los dos ajustes de fixture.


## Integración editorial de diálogo y memoria — 2026-11-30

- [x] Conectar la auditoría real de intervenciones conversacionales y su adaptador con el lote editorial común.
- [x] Conectar la auditoría real de continuidad de recuerdos y su adaptador con el mismo lote.
- [x] Verificar evidencias primarias y relacionadas, procedencia por fuente, estado candidate/unreviewed y confianza no calibrada.
- [x] Cubrir una fuente parcial junto a otra completa; propagar advertencias y limitaciones sin perder hallazgos válidos.
- [ ] Confirmar CI de Área 3 y las integraciones cruzadas para el nuevo test.
- [ ] Continuar con el inventario de adaptadores existentes que aún no tengan integración al informe priorizado, sin crear auditores duplicados.

- [x] CI Área 3 del snapshot `b29256bcb5d6b79f6068ff92a2992af7fca5c388`: typecheck/build correctos y **1056/1056 pruebas aprobadas**.
- [ ] Cerrar la validación de integración 2→3 y la matriz global 1→2→3 para el mismo snapshot.


## Integración editorial del conocimiento de personajes — 2026-11-30

- [x] Conectar `auditCharacterKnowledgeProgression` y `adaptCharacterKnowledgeReportToEditorialFindings` al agregador y priorizador comunes.
- [x] Verificar precedencia de uso/adquisición con evidencia de ambos eventos y procedencia independiente.
- [x] Verificar que las señales siguen candidate/unreviewed y que la confianza no se presenta como calibrada.
- [x] Cubrir razón epistemológica no registrada: omisión controlada, parcialidad y conservación del hallazgo válido.
- [ ] Confirmar CI Área 3 y las puertas cruzadas para el commit de esta integración.
- [ ] Evaluar la incorporación de conocimiento al workflow ejecutable solo después de revisar el contrato de solicitud y el propietario de los eventos upstream.

- [x] CI Área 3 del commit funcional `038eaebad1218b746c813229eec95dd215790e98`: typecheck/build y **1058/1058 pruebas aprobadas**.
- [ ] Integración 2→3 y global 1→2→3: bloqueadas por 2 pruebas de conformidad de almacenamiento en Área 2 (636/638); registrar y resolver en la carpeta propietaria 2, sin alterar Área 3.


## Integración editorial de acciones y consecuencias — 2026-11-30

- [x] Conectar auditoría acción-motivación y su adaptador al lote editorial.
- [x] Conectar auditoría de propagación de consecuencias y su adaptador al mismo lote.
- [x] Verificar procedencia separada, evidencias ancladas al snapshot, estado candidate/unreviewed y confianza no calibrada.
- [x] Confirmar CI Área 3 y workflows cruzados del commit funcional.
- [ ] Evaluar la siguiente composición de conflictos/interacciones y desarrollo de personaje, sin convertir anotaciones en extracción semántica.

- [x] CI del commit funcional `cf8d506ea6de6bce6d659bf080d8c400dfb511bb`: Área 3 **1059/1059**, Área 2→3 y matriz global 1→2→3 aprobadas.


## Integración editorial de conflictos y desarrollo — 2026-11-30

- [x] Conectar auditoría de interacciones en conflictos y su adaptador al agregador/priorizador común.
- [x] Conectar auditoría de desarrollo de personajes y su adaptador al mismo informe.
- [x] Cubrir cronología posterior a resolución y transición de aspecto personal anotada.
- [x] Verificar evidencia exacta, procedencia, estados candidate/unreviewed y confianza no calibrada.
- [x] Cubrir una fuente parcial junto a otra completa y la propagación de omisiones.
- [ ] Confirmar CI Área 3 y validaciones cruzadas del commit funcional.
- [ ] Continuar con inventario de adaptadores restantes y separar composiciones locales de operaciones disponibles en el workflow principal.

- [x] CI Área 3 del commit funcional `61547397fbd562dd0b5044742c819a4f282dc3e8`: typecheck/build y **1061/1061 pruebas aprobadas**.
- [ ] Confirmar resultado final de integración Área 2→3 y matriz global 1→2→3 para el mismo commit.

- [x] Integración Área 2→3 #46538803609 y matriz global 1→2→3 #46538803578: **success** para el commit funcional.


## Ampliación del workflow ejecutable — conflictos y desarrollo (2026-11-30)

- [x] Registrar `character-conflict-interaction-audit` como fuente explícita del `editorial-analysis-workflow`.
- [x] Registrar `character-development-audit` como fuente explícita del mismo workflow.
- [x] Mantener DTOs de anotaciones explícitos, validación de evidencia contra snapshot y estados parciales/omisiones.
- [x] Añadir prueba del dispatcher real con ambas fuentes y escenario de cobertura parcial.
- [ ] Confirmar CI Área 3 y validaciones cruzadas del nuevo commit.

- [x] CI del commit funcional `91f62afb08492c1f2bb3da5f69a96db422898966`: Área 3 **1063/1063**; Área 2→3 y global 1→2→3 **success**.


## Ampliación del workflow — acciones y repercusiones (2026-11-30)

- [x] Añadir `character-action-audit` con `options.references` explícitas.
- [x] Añadir `character-consequence-propagation-audit` con `options.impacts` explícitos.
- [x] Preservar exclusiones ambiguas y omisiones por fuente.
- [x] Añadir pruebas del executor/dispatcher con escenario completo y parcial.
- [ ] Confirmar CI del nuevo commit.

- [x] CI del commit funcional `241e9443776bd20fd5d174a68d12310e013d409f`: Área 3 **1065/1065**; Área 2→3 y global 1→2→3 **success**.


## Ampliación del workflow — agencia y motivaciones (2026-11-30)

- [x] Registrar `character-narrative-agency-audit` con cobertura y eventos explícitos.
- [x] Registrar `character-motivation-audit` con referencias explícitas.
- [x] Propagar cobertura parcial y anotaciones ambiguas como omisiones, sin ocultarlas.
- [x] Añadir prueba de ejecución real y preservación de la otra fuente cuando agencia es parcial.
- [ ] Cerrar CI del snapshot funcional y comprobar la matriz cruzada.

- [x] CI Área 3 del commit `8ba3105dc7cec9a8f4a3d54fbceb8469f7aa8b67`: typecheck/build y **1067/1067 pruebas aprobadas**.
- [ ] Resolver/confirmar la matriz cruzada: Área 2→3 presenta 14 fallos en pruebas de contratos/handlers de otras áreas; no atribuidos a esta integración.


## Ampliación del workflow — objetivos, decisiones y consecuencias (2026-11-30)

- [x] Registrar `character-goal-decision-audit` con cobertura, objetivos, decisiones y consecuencias explícitas.
- [x] Reutilizar auditoría y adaptador existentes y propagar cobertura parcial/elementos ambiguos.
- [x] Añadir prueba del executor real para cobertura completa y parcial.
- [ ] Confirmar CI del nuevo snapshot y separar bloqueos cruzados de otros módulos.

- [x] CI Área 3 del snapshot funcional que incluye objetivos/decisiones: **1069/1069 pruebas aprobadas**, typecheck/build correctos.
- [ ] Puerta Área 2→3 mantiene 2 fallos en planificación de object-action/object-event graph; no son pruebas de Área 3. Integración global pendiente.


## Ampliación del workflow — memoria y conocimiento (2026-11-30)

- [x] Registrar `character-memory-audit` con eventos de memoria explícitos.
- [x] Registrar `character-knowledge-audit` con eventos epistemológicos explícitos.
- [x] Propagar eventos ambiguos, empates cronológicos y señales no convertibles como parcialidad/omisiones.
- [x] Añadir integración al executor real con escenarios completo y parcial.
- [ ] Confirmar CI de Área 3 y puertas cruzadas para este snapshot.


## Inventario y cobertura de adaptadores — 2026-11-30

- [x] Verificar 27 adaptadores y 27 pruebas unitarias homónimas.
- [x] Identificar 16 fuentes activas del workflow y 11 adaptadores aún no registrados como fuentes.
- [x] Documentar la diferencia entre prueba unitaria, composición local y ejecución real del workflow en `docs/MATRIZ_COBERTURA_ADAPTADORES_EDITORIALES.md`.
- [ ] Diseñar contratos y pruebas del siguiente grupo sin duplicar diálogo, flujo conversacional ni calidad del diálogo.


## Integración de diálogo de personajes — 2026-11-30

- [x] Registrar `character-dialogue-audit` con intervenciones explícitas y enlaces de pregunta/respuesta declarados.
- [x] Reutilizar auditor y adaptador de diálogo existentes.
- [x] Propagar intervenciones ambiguas y señales no convertibles como resultado parcial.
- [x] Añadir prueba del executor/registro real con escenarios completo y parcial.
- [ ] Confirmar CI de este snapshot.

La matriz de cobertura queda actualizada a 17 fuentes ejecutables y 10 adaptadores todavía sin fuente en workflow.


## Flujo conversacional y calidad del diálogo — 2026-11-30

- [x] Registrar `conversation-flow-audit` con turnos explícitos y umbrales opcionales.
- [x] Registrar `dialogue-quality-audit` con intervenciones segmentadas y umbrales opcionales.
- [x] Mantener separadas sus responsabilidades y propagar exclusiones ambiguas/no convertibles.
- [x] Añadir prueba del executor real para ambas fuentes y estado parcial.
- [ ] Confirmar CI de este snapshot.

Cobertura actual: 19 fuentes ejecutables, ocho adaptadores aún sin fuente en workflow.


## Dependencias de contexto narrativo — 2026-11-30

- [x] Registrar `narrative-context-gap-audit` con dependencias explícitas y evidencia exacta.
- [x] Reutilizar auditor y adaptador existentes; respetar estados missing, introduced-later e intentionally-withheld.
- [x] Propagar dependencias ambiguas y señales no convertibles como parcialidad.
- [x] Añadir prueba del executor/registro real para resultados completos y parciales.
- [ ] Confirmar CI del snapshot.

Cobertura: 20 fuentes ejecutables; siete adaptadores sin fuente registrada.


## Validación del workflow ampliado — 2026-11-30

- [x] TypeScript/build y suite Área 3: **1077/1077** (#46543016040).
- [x] Integración Área 2→3: success, **656/656** pruebas de contrato y consumidor (#46543016041).
- [x] Integración global 1→2→3: success; las suites incluidas reportan 861/861, 656/656, 1077/1077 y 21/21 (#46543016127).
- [x] Verificar 20 operaciones declaradas, límite de 20 fuentes y 27 adaptadores/27 pruebas unitarias.
- [x] Corregir la matriz: existen ocho archivos de integración de workflow que cubren las veinte fuentes en grupos.


## PRIORIDAD RECTORA — 30 IDIOMAS: OBTENCIÓN ANTES QUE INTERPRETACIÓN

Leer y obedecer `docs/PRIORIDAD_30_IDIOMAS_OBTENCION_E_INTERPRETACION.md` antes de elegir la siguiente tarea. Este bloque reemplaza el orden anterior cuando haya conflicto.

### Fase A — obtención y preservación de datos (prioridad absoluta)
- [ ] Auditar el estado real de adquisición para cada uno de los 30 idiomas de la matriz: formatos, decodificación, Unicode, detección/variante, segmentación, offsets, estructura y cobertura.
- [ ] Cerrar los perfiles y pruebas independientes de cada idioma; cubrir escrituras CJK, tailandesa y RTL, texto mixto, diacríticos y variantes.
- [ ] Verificar evidencia literal y offsets contra el original, pérdidas, omisiones, duplicados, truncamientos y límites por formato.
- [ ] Validar el flujo 1→2→3 con fixtures multilingües, manteniendo la propiedad de cada área y sin duplicar módulos ajenos.
- [ ] Superar la Puerta A: 30/30 idiomas con evidencia y CI aprobada; no basta con detectar el idioma o aceptar su código.

### Fase B — interpretación correcta (desarrollo paralelo; aceptación dependiente de evidencia)
- [ ] Desarrollar desde ahora, en paralelo con Fase A, morfología, sintaxis, semántica, referencias, entidades, coreferencia, diálogo, eventos, relaciones, tiempo, causalidad, conocimiento y pragmática. Utilizar contratos, fixtures sintéticos identificados y corpus externos admitidos individualmente cuando estén disponibles. No esperar al cierre 30/30 para implementar o probar componentes independientes.
- [ ] Validar cada fenómeno con corpus, métricas, ambigüedades y revisión humana cuando corresponda; no extrapolar resultados entre idiomas.
- [ ] Superar Puerta B con evidencia 30/30 antes de declarar interpretación multilingüe completa.

**Estado honesto al añadir esta prioridad:** ambas fases siguen abiertas; este cambio es documental y no acredita implementación ni validación de ningún idioma adicional.

## Correcciones detectadas por CI — consumidor de 30 idiomas

- [x] Hacer parciales los mapas de reglas lingüísticas específicas de `text-quality`; idiomas sin reglas específicas se abstienen.
- [x] Cambiar el test de idioma inválido de `fr` a `xx` tras ampliar el catálogo.
- [x] Añadir smoke tests de aceptación para los 30 códigos sin afirmar comprensión gramatical.
- [ ] Confirmar CI del commit `6eb4bc75ff9c12e9899f9c6241e02bec9dc6dbf5`.
- [ ] Separar y escalar el fallo de Área 2 `narrative-graph-envelope.ts:717` (tipo readonly), sin editar fuera de `3/`.
- [ ] Completar propuesta contractual coordinada antes de modificar las copias del contrato.

## E2E real de adquisición TXT — 30 idiomas

- [x] Añadir fixtures de 30 idiomas que pasan bytes UTF-8 por el lector real de Área 1.
- [x] Comprobar modelo canónico, reconstrucción exacta, cobertura y offsets byte↔UTF-16.
- [x] Comprobar aceptación del snapshot resultante en el resolver de Área 3.
- [ ] Ejecutar la nueva E2E: el workflow global está bloqueado por el typecheck de Área 2 en `2/src/narrative-graph-envelope.ts:717`.
- [ ] Extender pruebas a BOM/UTF-16/UTF-32 y casos de codificación admitidos por cada formato.
- [ ] Añadir lectores EPUB/DOCX/PDF/OCR y evidencia por idioma/formato cuando existan contratos y fixtures reales.
- [ ] No confundir estas pruebas TXT con detección de idioma/variante; LANG-02 sigue pendiente en la matriz de Área 1.

- [x] Confirmar CI local Área 3: #46545117664 SUCCESS, typecheck/build y 1082/1082 pruebas.
- [ ] Desbloquear la ejecución de la E2E real cuando Área 2 resuelva su error TS2322 en `narrative-graph-envelope.ts:717`; la propuesta está en `docs/BLOQUEO_INTEGRACION_AREA2_NARRATIVE_GRAPH_ENVELOPE.md`.

- [ ] Escalar a Áreas 1/2 el bloqueo UTF-32: lector/mapa admiten UTF-32LE/BE, pero modelo canónico y adaptador no; requisitos en `docs/BLOQUEO_ADQUISICION_UTF32_CANONICAL.md`.

- [x] Confirmar snapshot documental final en CI Área 3 #46545401672: 1082/1082, typecheck/build SUCCESS.
- [ ] Reanudar E2E real de 30 idiomas cuando Área 2 resuelva el TS2322; no declarar adquisición completa por la suite local.

## Corrección de alcance de prueba 1→3 — 2026-11-30

- [x] Retirar la prueba E2E que importaba `../../../1/dist/index.js`; ese acoplamiento contradice el contrato común.
- [x] Añadir prueba de round-trip JSON del DTO upstream en `tests/multilingual-document-snapshot.test.mjs`.
- [ ] Obtener fixtures serializados y trazables producidos por Área 1 para probar contratos de salida reales sin importar su implementación.
- [ ] Acordar mecanismo E2E 1→3 independiente y ejecutar prueba en CI.
- [ ] No marcar LANG-01 como validado por aceptar 30 códigos o por conservar fixtures de texto en el consumidor.

CI 2→3 #46545636433: typecheck/build, suite de Área 3 e integración 2→3 pasaron; un test unitario de Área 2 falla por expectativa de versión obsoleta (0.12.26 vs 0.12.27). El TS2322 mencionado en notas anteriores no se reprodujo en este run.

## CI cruzada tras corregir la prueba acoplada — 2026-11-30

- [x] Área 3 #46545993745: typecheck y 1083/1083 pruebas aprobadas.
- [x] Área 1 en workflow global #46545993566: suite aprobada.
- [x] Pruebas reales de integración cruzada en #46545993566: aprobadas.
- [x] Prueba real Área 2→3 en #46545993509: aprobada.
- [ ] Área 2: corregir en su carpeta la expectativa de versión obsoleta en `2/tests/domain-extraction-audit-adapter.test.mjs:200` (espera 0.12.26; salida 0.12.27). No modificar desde Área 3.
- [ ] Obtener fixtures serializados reales del productor Área 1 para ampliar validación de adquisición 30 idiomas sin imports cruzados.

## Repriorización tras reauditoría del HEAD `d09c6aed1c96df74f191738153a357adc5adebc0`

1. **Bloqueo inmediato — UTF-32:** mantener abierta la incidencia `docs/BLOQUEO_ADQUISICION_UTF32_CANONICAL.md`. Área 1 debe alinear validadores del modelo canónico y BOM de cuatro bytes; Área 2 debe ampliar el adaptador. Área 3 solo aporta contrato de aceptación, fixture serializado y prueba de consumo.
2. **Evidencia del productor:** obtener de Área 1 snapshots/fixtures serializados auténticos, con procedencia, commit productor, formato, encoding, BOM, longitud y mapa de offsets. Consumirlos sin importar código ni artefactos privados de otras carpetas.
3. **Cobertura de 30 idiomas:** conservar los 30 registros LANG-01 como pendientes hasta que haya fixtures de fuente real y pruebas ejecutadas por cada idioma; el fixture del consumidor no acredita lectura ni detección.
4. **CI:** los workflows recientes #46546265798 y #46546265787 están verdes. Revisar los casos concretos incluidos antes de interpretar el verde como validación de una codificación o idioma.
5. **Puerta A/Fase B:** no cambiar estados de puerta ni iniciar interpretación como prioridad hasta demostrar la adquisición completa para los 30 idiomas.

## Validación del guardrail propio — resultado

La prueba de imports directos se ejecutó en el workflow Área 3 #46547545851: typecheck/build correctos y **1085/1085 tests aprobados**. La integración Área 2→3 #46547545876 también finalizó SUCCESS. La integración global #46547545859 también finalizó SUCCESS. Los tres workflows están verdes para el commit de código `30d66444404712b395babaa0d1fffc63b29c7e05`. Se marca validado el control estático de imports de `3/src/`, no la auditoría completa de dependencias transitivas ni la independencia absoluta del toolchain.


## P0 — Puerta de admisión de corpus real (readiness 0.2.0) — 2026-11-30

- [x] Inspeccionar el contrato real del manifiesto LNG-003D 1.1.0 de Área 1.
- [x] Incorporar al DTO de consumo tipo de registro, idioma(s) gold, base de derechos, clasificación de datos y disposición PII.
- [x] Rechazar explícitamente registros sintéticos, mixtos/desconocidos y discordancias de idioma.
- [x] Validar tags BCP 47 por forma sintáctica e identificadores ISO 15924 por forma canónica.
- [ ] Coordinar con Área 1 campos/attestations de originalidad y adjudicación gold; separar proveedor y titular.
- [ ] Recibir paquetes serializados de corpus auténtico, con revisión humana, permisos y procedencia trazables, por cada idioma.
- [ ] Ejecutar CI y revisar typecheck, build y pruebas del snapshot.
- [ ] Mantener Puerta A abierta y no declarar aceptación integral hasta evidencia 30/30. **La puerta no bloquea el desarrollo paralelo de Fase B**; solo limita la aceptación y la integración que dependan de esos paquetes.

Las casillas completadas describen trabajo escrito; la validación CI debe verificarse en el commit resultante.


## Resultado CI — readiness 0.2.0 (commit de código `adef76233c454a95fdf99d9af959792a18fa0cf2`)

- [x] Área 3 quality #46552439233: typecheck/build correctos; **1120/1120** pruebas.
- [x] Integración Área 2→3 #46552439047: build de ambas áreas; Área 2 **699/699**, Área 3 **1120/1120**, integración **15/15**.
- [x] Integración global #46552439067: build de Áreas 1/2/3; Área 1 **892/892**, Área 2 **699/699**, Área 3 **1120/1120**, integración global **21/21**.
- [x] Corregir el primer fallo de typecheck (accesos de índice posiblemente indefinidos en el parser BCP 47) antes de aceptar la ejecución final.

Los resultados prueban el contrato y las suites técnicas; no convierten fixtures sintéticos en corpus reales ni cambian la cobertura lingüística.


## 2026-11-30 — Resumen explícito de evaluación para 30 idiomas

- [x] Extender el informe gold para que siempre emita una fila por cada uno de los 30 idiomas.
- [x] Exponer por idioma documentos test/evaluados, fenómenos presentes, cantidad gold, unidades analizadas/abstenidas, cobertura y estado.
- [x] Distinguir `not-evaluated`, `partial` y `measured`; `measured` se limita a los grupos de fenómeno realmente incluidos.
- [x] Añadir pruebas que demuestran que una ejecución con datos de un solo idioma no oculta los otros 29.
- [ ] Conectar paquetes auténticos de Área 1 y anotaciones gold adjudicadas, sin usar fixtures sintéticos como corpus.
- [ ] Ejecutar métricas por idioma/variante/fenómeno/género cuando exista evidencia autorizada.


## 2026-11-30 — Resumen explícito de evaluación para 30 idiomas

- [x] Extender el informe gold para que siempre emita una fila por cada uno de los 30 idiomas.
- [x] Exponer por idioma documentos test/evaluados, fenómenos presentes, cantidad gold, unidades analizadas/abstenidas, cobertura y estado.
- [x] Distinguir `not-evaluated`, `partial` y `measured`; `measured` se limita a los grupos de fenómeno realmente incluidos.
- [ ] Conectar paquetes auténticos de Área 1 y anotaciones gold adjudicadas, sin usar fixtures sintéticos como corpus.
- [ ] Ejecutar métricas por idioma/variante/fenómeno/género cuando exista evidencia autorizada.


## CI completada — interpretación multilingüe 0.2.0 (2026-11-30)

- [x] Implementar informe fijo de cobertura de los 30 idiomas.
- [x] Añadir pruebas de idioma sin gold y cobertura gold de un único idioma.
- [x] Aprobar CI de Área 3: 1122/1122.
- [x] Aprobar integración Área 2→3: 715/715, 1122/1122 y 15/15.
- [x] Aprobar integración global: Área 1 892/892, Área 2 715/715, Área 3 1122/1122 y 21/21.

La aprobación es técnica. Próximo bloqueo material: paquetes auténticos de Área 1, derechos/custodia verificados y gold adjudicado por idioma/variante/fenómeno. Estado corpus real: 0/30.


## Siguiente bloqueo de interpretación — alcance gold completo

- [x] Distinguir un grupo sin anotaciones porque no se revisó de un negativo exhaustivamente adjudicado.
- [x] Registrar dos revisores distintos y adjudicación a nivel de unidad documento/fenómeno.
- [x] Exponer unidades gold revisadas y pendientes por idioma/fenómeno.
- [ ] Recibir anotaciones gold reales de Área 1/revisores competentes para el piloto es/zh/ar.
- [ ] Validar integridad, derechos, partición test y offsets con originales autorizados antes de publicar métricas lingüísticas.


## Estado de validación del evaluador 0.3.0

- [x] Área 3 CI del código y pruebas: **1123/1123**, cero fallos.
- [ ] Integración Área 2→3 y global del commit documental final: en ejecución en última consulta.
- [ ] Paquetes auténticos y gold adjudicado por idioma: pendiente, 0/30.


## Avance 2026-11-30 — integridad de identidad documental

- [x] Agrupar extractos por documento fuente y comprobar coherencia de propietario, referencia y digest original.
- [x] Invalidar todos los registros de una identidad documental cuando cruza particiones.
- [x] Rechazar digests originales o canónicos repetidos entre identidades documentales diferentes.
- [x] Añadir pruebas de duplicación, fuga, metadatos incoherentes y extractos legítimos de un mismo documento.
- [x] Área 3 CI: 1126/1126, cero fallos; integración Área 2→3: 715/715 + 1126/1126 + 15/15.
- [ ] Confirmar integración global del mismo commit.
- [ ] Recibir originales autorizados y evidencia de Área 1; adquisición acreditada 0/30.


- [x] Integración global confirmada para readiness 0.3.0: Área 1 892/892, Área 2 715/715, Área 3 1126/1126, integración 21/21, cero fallos (run #46554548817).


## Avance 2026-11-30 — cobertura de adquisición por variante

- [x] Añadir alcance opcional `targetVariantTagsByLanguage` derivado del registro de variantes de Área 1.
- [x] Validar tags BCP 47, duplicados y pertenencia de cada registro al alcance declarado.
- [x] Informar variantes objetivo, cubiertas y ausentes por idioma.
- [x] Bloquear el estado candidate-ready cuando falta una variante declarada.
- [x] Mantener `not-scoped` cuando el productor no entrega la lista, sin presumir cobertura.
- [x] Añadir pruebas para cobertura completa, variante ausente, registro fuera de alcance y mapa inválido.
- [x] CI de Área 3: 1129/1129, cero fallos.
- [ ] Confirmar integración global del commit de readiness 0.4.0.
- [ ] Recibir archivos originales autorizados, recursos gold y revisiones humanas por variante. Adquisición real sigue 0/30.


- [x] Integración global readiness 0.4.0: Área 1 892/892, Área 2 715/715, Área 3 1129/1129, integración 21/21, cero fallos (run #46555196084).
- [x] Integración Área 2→3: Área 2 715/715, Área 3 1129/1129, integración 15/15, cero fallos (run #46555196076).


## Avance 2026-11-30 — readiness 0.5.0

- [x] Detectar el falso estado de preparación cuando `variantCoverage` es `not-scoped`.
- [x] Añadir bloqueo `target-variant-scope-not-declared` para cada idioma sin alcance explícito.
- [x] Exigir el mapa de variantes procedente de Área 1 para que cada idioma pueda ser candidate-ready.
- [x] Añadir prueba negativa con documentos estructuralmente completos pero sin alcance declarado.
- [ ] Confirmar CI de Área 3 e integración de commits 0.5.0.
- [ ] Obtener del productor Área 1 el mapa maestro y los originales autorizados para los 30 idiomas; corpus real 0/30.


- [x] Corregir sintaxis de fixture detectada en la primera ejecución CI.
- [x] CI Área 3 readiness 0.5.0: **1130/1130**, cero fallos (#46555835300 y #46555844153).
- [x] Integración Área 2→3: **715/715 + 1130/1130 + 15/15**, cero fallos (#46555844133).
- [ ] Confirmar integración global #46555844154.


## Avance 2026-11-30 — evaluación de fuente MOT para adquisición

- [x] Contrastar el artículo primario de Multilingual Open Text Release 1 (LREC 2022) y extraer los conteos de artículos publicados por idioma.
- [x] Identificar 16/30 idiomas objetivo con presencia en MOT y 14/30 ausentes en esta versión.
- [x] Documentar las variantes regionales limitadas (francés y portugués africanos), el género periodístico, la fuente editorial única y la necesidad de verificar originalidad por documento.
- [x] Crear `docs/MOT_EVALUACION_CANDIDATA_30_IDIOMAS.md` con matriz individual de los 30 idiomas, límites y acciones verificables.
- [ ] Obtener del responsable de Área 1 un inventario de originales recuperables y el DTO/snapshot generado por el lector propio.
- [ ] Revisar derechos, privacidad, atribución, originalidad y variante por documento antes de capturar o admitir.
- [ ] Conseguir una segunda fuente/titular y otro género por idioma; no asumir que MOT cumple el umbral de readiness.
- [ ] Completar alcance regional/escritural en `targetVariantTagsByLanguage` desde los manifiestos del productor.
- [ ] Ejecutar readiness 0.5.0 solo con evidencia original verificada. **Instrucción histórica sustituida:** la frase «mantener Fase B bloqueada hasta Puerta A» no es operativa; Fase B se desarrolla en paralelo y Puerta A condiciona la aceptación e integración dependiente.
 
**Resultado honesto:** MOT es candidato documental para 16/30 idiomas; documentos descargados/admitidos 0; corpus reales acreditados 0/30.


## Ampliación de búsqueda — cruce Common Corpus + MOT

- [x] Cruzar la lista visible de 12 códigos objetivo de Common Corpus con los 16 idiomas de MOT Release 1.
- [x] Documentar la unión candidata de 22/30 y los 8 idiomas sin presencia en ambas listas: hi, sv, he, ro, cs, da, no, ta.
- [x] Crear `docs/MATRIZ_CONSOLIDADA_FUENTES_CANDIDATAS_30_IDIOMAS.md` con estado por idioma y orden de investigación.
- [ ] Conseguir originales autorizados y revisar registro por registro para los grupos A, B y C.
- [ ] Identificar fuentes primarias para el grupo D sin sustituirlas por traducciones.
- [ ] Obtener segundo propietario/fuente y segundo género por idioma; mantener readiness 0/30 hasta evidencia.

**Importante:** 22/30 es cobertura de pistas de búsqueda, no corpus adquirido ni idiomas candidate-ready.


## Avance 2026-11-30 — nuevas fuentes primarias candidatas para 8 idiomas

- [x] Investigar fuentes institucionales/comunitarias para los ocho códigos ausentes en Common Corpus y MOT: hi, sv, he, ro, cs, da, no, ta.
- [x] Documentar Språkbanken (sv), htext/Knesset (he), ParlaMint/ParlSpeech/ParlLawSpeech (cs, da, no, sv), Wikisource (hi, ro, ta) y JRC-Acquis como recurso paralelo no original.
- [x] Registrar riesgos de licencia por release/obra, traducciones, variantes y géneros en `docs/NUEVAS_FUENTES_PRIMARIAS_CANDIDATAS_8_IDIOMAS.md`.
- [ ] Recibir del productor Área 1 el esquema/endpoint/carpeta autorizada de intake y el inventario real de corpus existentes fuera del repositorio público.
- [ ] Verificar cada release y documento, derechos, privacidad, idioma original, variantes, titulares y proveedor antes de autorizar captura.
- [ ] Obtener paquetes originales autorizados y snapshots/digests propios de Área 1; ejecutar readiness 0.5.0 solo con alcance de variantes explícito.
 
**Resultado:** 8/8 idiomas tienen una ruta de búsqueda documentada; 0 documentos descargados/admitidos; corpus reales acreditados 0/30.


## Dependencia bloqueante formalizada — paquete real de Área 1

- [x] Crear `docs/SOLICITUD_PAQUETE_ADQUISICION_AREA1.md` con los campos, attestations y evidencias mínimos que Área 3 necesita recibir.
- [x] Definir solicitud de inventario de corpus privados/existentes, mecanismo autorizado de custodia/intake, esquema y variantes objetivo.
- [ ] Recibir respuesta de Área 1 y paquete piloto auténtico (es/zh/ar) con originales autorizados, manifiestos, snapshots, digests y reporte de extracción.
- [ ] Resolver en contrato los campos de originalidad, titular/proveedor, custodia, adjudicación gold y cobertura de extracción antes de readiness.
 
**Bloqueo actual:** no hay mecanismo de entrega ni paquete real recibido en esta tanda; no simular la adquisición desde Área 3.

## Nueva tarea de adquisición documental — 2026-11-30

**Completada (documental):** evaluación de cuatro candidatos externos en hindi, rumano y tamil; ver `docs/EVALUACION_CANDIDATOS_EXTERNOS_HI_RO_TA_2026-11-30.md`. La evaluación distingue licencia de compilación y derechos de las obras subyacentes y descarta usar recursos externos como sustitutos de paquetes funcionales propios.

**Hallazgos:** IITB Hindi (CC BY-NC 4.0, licencias fuente individuales); ELRC_1144 Romanian (acceso público sin licencia visible en el catálogo); Thamizhmalai (Apache-2.0 declarado, procedencia/derechos web insuficientes); Tamil Literature Corpus (CC BY-NC-SA 4.0, titularidad de colaboradores pendiente).

**Siguiente prioridad:** solicitar/acreditar corpus propios creados o encargados con cesión al proyecto mediante el intake de Área 1. Para evaluación externa, resolver por escrito derechos y finalidad antes de cualquier descarga. No tocar el lector/productor de Área 1 desde Área 3.

**Estado histórico al 2026-11-30:** 0 descargas; 0 recursos externos admitidos; 0/30 corpus reales acreditados; Puerta A abierta. La frase «interpretación profunda bloqueada» describe una regla de aquella fecha y queda sustituida por el mandato vigente de desarrollo paralelo. No usar este snapshot para inferir el estado actual de adquisición, CI o aceptación.

## Tarea documental completada — auditoría UD 2.19 de 30 idiomas (2026-11-30)

Nuevo informe: `docs/AUDITORIA_COBERTURA_UD_2_19_30_IDIOMAS.md`. La ficha CLARIN del release UD 2.19 enumera nominalmente los 30 idiomas objetivo; release con 402 treebanks/226 lenguas. Se actualiza el inventario a presencia nominal 30/30, pero no la admisión: treebanks aprobados 0, descargas 0, corpus reales completos 0/30. La licencia es mixta por treebank y puede no cubrir los textos subyacentes; variantes y continuidad deben verificarse individualmente. Siguiente acción: seleccionar treebanks concretos por idioma y revisar su README, LICENSE, fuente, particiones y continuidad; solo tras aprobación jurídica evaluar descarga aislada. No usar el release completo como corpus propio.

## Auditoría concreta de candidatos UD — 2026-11-30

**Completado:** selección preliminar de un treebank por idioma y lectura de metadatos README en 29/30 repositorios. Informe `docs/SELECCION_PRELIMINAR_TREEBANKS_UD_30_IDIOMAS.md`. Diez candidatos declaran NC; dos son grammar-examples (bn, el); Dutch-Alpino sigue sin README recuperado. No se han leído LICENSE.txt, validado derechos de texto fuente ni descargado corpus.

**Siguiente prioridad:** recuperar el README faltante, revisar LICENSE.txt de cada candidato, identificar texto fuente/titular/continuidad/particiones y decidir elegibilidad de evaluación externa. Mantener adquisición de recursos propios separada. Estado: 0 descargas, 0 admitidos, 0/30 corpus reales completos.

## Control de LICENSE.txt y conflictos UD — 2026-11-30

**Completado:** recuperación/lectura de 29/30 LICENSE.txt de los candidatos. Dos bloqueos nuevos: Italian-ISDT contiene conflicto interno NC-SA 3.0/BY-SA 3.0; Turkish-IMST difiere entre README NC-SA 4.0 y LICENSE NC-SA 3.0. Dutch-Alpino pendiente. El informe de selección fue actualizado.

**Siguiente paso:** pedir aclaración a titulares para los dos conflictos, recuperar los archivos de Dutch-Alpino y revisar titularidad/derechos de los textos originales en cada candidato. No descargar hasta resolver licencias y finalidad. Estado: 0 descargas; 0 admitidos; 0/30 corpus propios completos.

## Avance 2026-11-30 — verificación de texto incluido y variantes UD

- [x] Reintentar repositorios con README.md y README.txt: 30/30 recuperados; LICENSE.txt 30/30.
- [x] Revisar metadato Includes text: yes en 30/30; aclarar que no concede derechos sobre textos fuente.
- [x] Corregir Dutch-Alpino: README.txt y LICENSE.txt sí existen; CC BY-SA 4.0; news.
- [x] Identificar Chinese-GSD como Traditional Chinese y GSDSimp como conversión de script desde tradicional, no fuente simplificada original.
- [x] Identificar mezcla pt-PT/pt-BR en Portuguese-Bosque y derechos subyacentes de terceros en English-EWT.
- [ ] Confirmar titularidad y derechos por texto/fuente para los candidatos sin bloqueos.
- [ ] Resolver conflictos Italian-ISDT/Turkish-IMST y valores Parallel no triviales en zh/ja.
- [ ] Recibir datos propios encargados y autorizados mediante el intake de Área 1.

**Resultado sin cambiar puertas:** derechos de textos fuente aprobados 0/30; descargas 0; paquetes propios READY_OFFLINE 0/30. Informe: `docs/SELECCION_PRELIMINAR_TREEBANKS_UD_30_IDIOMAS.md`.

## Avance 2026-11-30 — auditoría de procedencia y continuidad UD

- [x] Leer metadatos de fuente, licencia, transformación y particiones en los README seleccionados; documentar riesgos concretos por idioma.
- [x] Crear `docs/AUDITORIA_PROCEDENCIA_CONTINUIDAD_TREEBANKS_UD_30.md`.
- [x] Marcar French-GSD/Thai-TUD como inadecuados para contexto largo por sentence shuffle.
- [x] Identificar riesgos de split documental en Ukrainian-IU, Romanian-RRT y Dutch-Alpino.
- [x] Identificar derechos mixtos en English-EWT, posible conflicto de licencia original en AnCora, variantes mezcladas en Portuguese-Bosque y mezcla de fuentes/traducciones en Polish-PDB.
- [ ] Resolver derechos de texto subyacente con cada proveedor/titular.
- [ ] Obtener originales propios encargados con derechos a favor del proyecto mediante Área 1.
- [ ] Recibir y evaluar DTOs reales con sourceOrigin, custodia, adjudicación, digest y particiones verificadas.

Estado sin cambio: 0/30 corpus propios completos, 0 treebanks externos admitidos, 0 descargas.

## Avance 2026-11-30 — auditoría de voz Common Voice 27.0

- [x] Consultar el catálogo oficial Common Voice 27.0 para los 30 idiomas.
- [x] Registrar locales/variantes separados: zh-CN/zh-TW/zh-HK y nb-NO/nn-NO.
- [x] Documentar licencia CC0-1.0 del catálogo y requisitos de derechos/privacidad del proyecto Common Voice.
- [x] Clasificar Common Voice como fuente complementaria de voz/ASR y transcripción breve, no corpus literario.
- [ ] Solicitar confirmación a Área 1 de una ruta separada para evaluación externa; no usar intake de paquetes propios.
- [ ] Seleccionar release/locale, archivar fichas individuales, descargar en custodia autorizada y verificar MP3↔TSV, duplicados y hashes.
- [ ] Mantener adquisición de documentos originales y corpus propios para G-DATA-30.

Resultado: presencia catalográfica 30/30; descargas 0; recursos admitidos 0; paquetes propios READY_OFFLINE 0/30.

## Handoff a Área 1 — solicitud de ruta externa Common Voice

- [x] Crear `docs/SOLICITUD_AREA1_RUTA_EVALUACION_EXTERNA_COMMON_VOICE.md` con campos y controles propuestos.
- [x] Añadir al puente Área 1→3 la separación entre paquete propio y corpus externo de evaluación.
- [ ] Obtener respuesta de Área 1: ruta separada existente, aceptada o rechazada.
- [ ] No descargar Common Voice ni usar `stage:own-data` hasta resolver la ruta y la custodia.
- [ ] Si se habilita, verificar MP3↔TSV, hashes, duplicados, locale, privacidad y particiones por voz/prompt.

## Nueva tarea P0 — encargo de corpus propios 30 idiomas

- [x] Crear `docs/PLAN_OPERATIVO_ADQUISICION_CORPUS_PROPIO_30_IDIOMAS.md` con requisitos por documento, derechos, brief de autores y matriz inicial de 30 idiomas.
- [ ] Designar responsable de encargos y custodio privado de contratos.
- [ ] Aprobar brief y plantilla de cesión/licencia mediante revisión legal.
- [ ] Reclutar/encargar creadores competentes por idioma; registrar únicamente contactos y acuerdos reales en custodia privada.
- [ ] Recibir 3 documentos originales por idioma de al menos 2 fuentes/creadores y 2 géneros, con test documental disjunto.
- [ ] Revisar gold con dos revisores y adjudicación.
- [ ] Entregar archivos locales a Área 1 para staging y auditoría; Área 3 solo consume DTO.
- [ ] No cambiar G-DATA-30 hasta que los 30 paquetes superen sus gates.

## Avance LNG-011A.3 — Leipzig Corpora Collection y corrección Common Voice

- [x] Auditar el listado oficial Leipzig para los 30 códigos objetivo.
- [x] Documentar la limitación de oraciones aleatorias y ausencia de documentos completos.
- [x] Marcar derechos de Leipzig como pendientes por corpus/descarga; no descargar.
- [x] Corregir la interpretación de Common Voice: CC0 para uso computacional, acceso mediante MDC, no mirror/re-share, no identificación de hablantes.
- [ ] Seleccionar fichas concretas Leipzig por idioma y archivar licencia/condiciones por descarga.
- [ ] Definir un flujo aislado de evaluación externa para Common Voice que no use el intake de paquetes propios.
- [ ] Continuar encargos/creación de corpus originales con derechos a favor del proyecto para los paquetes propios.

## LNG-011B.2 — preparación operativa de encargos y recepción local — 2026-11-30

- [x] Confirmar que Área 1 incorporó intake local seguro para recursos originales/encargados, con copia byte-exacta, SHA-256 y revisión pendiente por defecto.
- [x] Revisar los 30 manifiestos remotos: todos existen y todos tienen `resources: []`; registry `tracking-only`.
- [x] Crear brief para autores/creadores con entregables, derechos, privacidad, variantes, familias y requisitos de corpus/gold: `docs/BRIEF_ENCARGO_RECURSOS_ORIGINALES_30_IDIOMAS.md`.
- [x] Crear tablero operativo 30/30 con estados separados y control de recepción: `docs/REGISTRO_OPERATIVO_RECEPCION_30_IDIOMAS.md`.
- [ ] Identificar/contactar creadores y acordar encargos con derechos revisados; no se han realizado contactos en esta tanda.
- [ ] Recibir archivos originales localmente fuera del repositorio público.
- [ ] Ejecutar intake y auditoría local de Área 1; verificar hashes y revisión lingüística independiente.
- [ ] Emitir evidencia al Área 3 y evaluar cada idioma/variante.

## LNG-011C.1 — cobertura de variantes de Área 1 — 2026-11-30

- [x] Leer los 30 manifiestos y transcribir literalmente `targetVariantTags`.
- [x] Crear `docs/AUDITORIA_VARIANTES_OBJETIVO_30_IDIOMAS.md` con 93 variantes objetivo.
- [x] Confirmar 0 recursos y 0 variantes cubiertas en el estado remoto actual.
- [x] Detectar necesidad de resolver alcance noruego Bokmål/Nynorsk y separar escrituras/regiones chinas y registros árabes.
- [ ] Alinear con Área 1 las variantes objetivo ambiguas; Área 3 no edita sus manifiestos.
- [ ] Preparar encargos por variante y no solo por idioma base.
- [ ] Recibir/validar originales, derechos, privacidad, hashes y revisiones.

## LNG-011C.2 — auditoría de locales externos Common Voice 27.0 — 2026-11-30

- [x] Consultar catálogo MDC v27.0 y localizar al menos un locale Scripted Speech por cada uno de los 30 idiomas base.
- [x] Documentar locales exactos, variantes no demostradas y aptitud limitada a evaluación ASR/voz.
- [x] Confirmar que noruego aparece como nb-NO/nn-NO; solicitar conciliación de alcance con Área 1.
- [x] Mantener separado Common Voice de los paquetes propios y del intake de Área 1.
- [ ] Verificar fichas/condiciones de cada locale antes de cualquier uso operativo.
- [ ] Diseñar con Área 1 un DTO externo agregado y flujo privado temporal, si se aprueba evaluación de voz.
- [ ] No afirmar descarga/inspección/hash: esta tanda solo revisó catálogo.




## LNG-012 — corpus semilla original propio, 30 idiomas — 2026-11-30

- [x] Redactar individualmente un texto original por cada uno de los 30 idiomas base, sin usar un texto maestro traducido.
- [x] Guardar el conjunto JSONL y su manifiesto SHA-256 en `data/corpus-original-seed-30/`.
- [x] Añadir pruebas de cobertura, unicidad, procedencia declarada, no traducción y digest.
- [x] Documentar autoría asistida y límites de validación.
- [ ] Revisión lingüística independiente por idioma; no fingir hablantes/revisores ni adjudicación.
- [ ] Ampliar contenido original por variante regional y por género, manteniendo separados los textos creados de los corpus empíricos.
- [ ] Crear anotaciones gold candidatas y someterlas a revisión/adjudicación real antes de evaluación.
- [ ] Definir con Área 1 el mecanismo de ingestión de los textos propios sin editar su carpeta desde Área 3.
- [ ] Mantener bloqueada la declaración de corpus real/READY_OFFLINE hasta satisfacer el contrato de evidencia y los umbrales por variante.



## Avance de corpus original — 2026-11-30

- [x] Redactar dos piezas originales adicionales por cada idioma base (60 textos nuevos).
- [x] Registrar los 60 textos en `data/corpus-original-seed-30/expansion-60.jsonl`, con IDs únicos y estado ORIGINAL_AUTHORED_UNREVIEWED.
- [x] Ampliar las pruebas para validar la distribución 2×30 y las declaraciones de procedencia/no traducción/no terceros.
- [ ] Extender la composición a las 67 variantes regionales aún no cubiertas.
- [ ] Obtener revisión lingüística independiente y confirmación de titularidad/autoría humana antes de cualquier uso como gold.
- [ ] Mantener separado el material redactado internamente de la adquisición empírica; no aumentar readiness con estas piezas.

## Ampliación regional — 2026-11-30

- [x] Redactar una pieza original para 20 variantes regionales y registrarla con su etiqueta específica.
- [x] Añadir manifiesto de procedencia y test automatizado de cobertura, unicidad y estado no validado.
- [ ] Completar las 47 variantes restantes sin reciclar textos de otras regiones como si fueran originales regionales.
- [ ] Someter cada variante a revisión lingüística independiente; no atribuir validación nativa por la etiqueta.
- [ ] Mantener el material redactado separado de la adquisición empírica y de readiness.


## Actualización de corpus propio — 2026-11-30

- [x] Redactar piezas originales para las 47 etiquetas regionales restantes y registrar procedencia en JSONL/manifiesto.
- [x] Extender la prueba automatizada para cobertura exacta, unicidad, longitud Unicode y estado de no validación.
- [ ] Obtener revisión lingüística humana independiente por variante y confirmación de titularidad/autoría; no simular firmas ni aprobaciones.
- [ ] Adquirir y verificar documentos empíricos originales bajo la política del proyecto; los textos redactados no satisfacen esa puerta.
- [ ] Mantener la readiness de adquisición en 0/97 hasta que existan evidencias reales y completas.

## Política vinculante de datos originales — 2026-12-01

- [x] Formalizar en docs/POLITICA_DATOS_ORIGINALES_SIN_TERCEROS.md la exclusión total de corpus, textos, diccionarios, traducciones, modelos, anotaciones y recursos de terceros.
- [x] Separar explícitamente pruebas sintéticas, textos originales asistidos no revisados y documentos humanos originales encargados al proyecto.
- [x] Mantener bloqueada la admisión de los 157 textos asistidos y el readiness empírico 0/97.
- [ ] Continuar desarrollo de código y pruebas únicamente con fixtures sintéticos propios, sin material de terceros.
- [ ] Recibir documentos humanos originales encargados al proyecto por canal privado/local, con derechos y revisiones verificables; no simular contactos, recepción ni aprobación.
- [ ] Ejecutar el puente JSONL de Área 1 solo cuando exista un lote original propio real y verificable.

Estado: 157 textos propios asistidos/no revisados; 0 documentos humanos recibidos; 0 documentos empíricos admitidos; 0/97 variantes listas; 0 recursos de terceros incorporados.

## Control de duplicados entre idiomas — 2026-12-01

- [x] Extender readiness para detectar SHA-256 de fuente repetido entre idiomas base distintos.
- [x] Extender readiness para detectar SHA-256 de texto canónico repetido entre idiomas base distintos.
- [x] Rechazar todos los registros implicados con razones explícitas, evitando que un mismo documento se contabilice como cobertura multilingüe duplicada.
- [x] Añadir prueba de regresión con fixtures sintéticos propios para las colisiones cruzadas de fuente y texto canónico.
- [ ] Confirmar typecheck, build y suite de Carpeta 3 en CI; el commit no reporta checks de estado todavía.



## Avance — integridad Unicode multilingüe

- [x] Implementar inspección de valores escalares y sustitutos aislados con offsets UTF-16.
- [x] Comparar NFC de forma informativa, sin mutar el documento.
- [x] Detectar controles bidireccionales, caracteres invisibles/de formato, controles no permitidos y U+FFFD.
- [x] Informar mezcla de finales de línea LF/CRLF/CR.
- [x] Añadir pruebas sintéticas propias y exportar API pública.
- [x] Documentar límites y riesgos de falsos positivos RTL/ZWJ/ZWNJ.
- [ ] Confirmar typecheck, build y suite completa en CI para el HEAD de esta tanda.
- [ ] Continuar con análisis ortográfico y morfológico específico por idioma sin presentar heurísticas como validación humana.


## Intake de originales humanos propios — 2026-12-01

- [x] Añadir clasificador que excluye fixtures sintéticos y textos asistidos no revisados del corpus empírico.
- [x] Exigir referencias privadas de original y custodia, autoría, concesión directa de derechos, originalidad, privacidad aprobada, dos revisiones independientes, SHA-256, longitud y fecha de recepción.
- [x] Bloquear materiales de terceros y traducciones desde una semilla compartida.
- [x] Limitar el resultado máximo a `awaiting-independent-verification`; el módulo no puede admitir documentos ni autenticar declaraciones.
- [x] Añadir pruebas con fixtures sintéticos y documentación de límites.
- [ ] Ejecutar typecheck/build/tests en CI para el HEAD resultante; no declarar validación técnica hasta observar el workflow.
- [ ] Definir con Área 1 el flujo privado de recepción, cálculo independiente de digest y DTO, sin modificar su código desde Carpeta 3.
- [ ] Recibir documentos humanos originales realmente encargados y verificar cada referencia fuera del repositorio público.
- [ ] Mantener corpus empírico admitido en 0 y readiness 0/97 hasta superar todas las revisiones.


## Verificación CI de intake y preservación — 2026-12-01

- [x] Corregir aceptación de códigos de idioma ISO de dos caracteres en el intake.
- [x] Corregir expectativas de orden de estilos de salto de línea según aparición en el texto original.
- [x] Completar longitud mínima de dos fixtures CJK propios sin promoverlos a corpus empírico.
- [x] Type-check, build y suite completa verificados en GitHub Actions, commit de código `982bbc920baf962549764b8b38f7c1f328782ca0`: 1.172 pruebas, 1.172 correctas, 0 fallidas.
- [ ] Revalidar el HEAD documental posterior si su workflow no ha terminado; no confundir CI de commit anterior con CI del HEAD más reciente.


## 2026-12-01 — auditoría tipográfica propia para 30 idiomas

- [x] Añadir analizador de puntuación independiente de terceros, con reglas conservadoras para perfiles de separación por espacios y perfiles CJK sin imposición de espacios.
- [x] Detectar espacio antes de coma/punto, posible falta de espacio posterior, espaciado francés ante ; : ? ! y repetición consecutiva de signos.
- [x] Preservar offsets UTF-16 y fragmentos de evidencia; no modificar texto ni aplicar correcciones.
- [x] Añadir pruebas sintéticas por los 30 códigos, decimales, puntuación francesa, CJK, signos repetidos, emoji y límites.
- [ ] Ejecutar typecheck/build/suite completa del commit exportado y corregir cualquier regresión.
- [ ] Crear reglas regionales explícitas (p. ej. pt-BR/pt-PT, zh-Hans/zh-Hant, no-Bokmål/no-Nynorsk) solo con especificación y revisión humana.
- [ ] Calibrar precisión/recall por idioma con documentos humanos propios y gold adjudicado; actualmente no hay corpus humano acreditado.


## Validación del analizador de puntuación — 2026-12-01

- [x] Type-check y build correctos en GitHub Actions.
- [x] Suite completa de Área 3: 1.180/1.180 pruebas aprobadas, 0 fallidas (`ea6ba7718729112085c1a6eaf7ccbb0e1ffa6283`).
- [ ] Revisar por separado los workflows de integración cruzada; no inferir su estado desde CI del paquete Área 3.

## Contexto regional — siguiente capa técnica

- [x] Implementar `multilingual-locale-context.ts` para validar etiquetas regionales/script sin confundirlas con el idioma base.
- [x] Añadir pruebas para pt-BR/pt-PT, zh-Hans/zh-Hant, nb-NO/nn-NO, en-US/en-GB, discrepancias y etiquetas malformadas.
- [ ] Consultar resultado de CI del HEAD exportado.
- [ ] Construir especificaciones de variantes regionales solo con revisión humana y documentación original propia; no inferir convenciones a partir del nombre del locale.
- [ ] No calibrar ni afirmar interpretación lingüística regional sin corpus humano propio y gold adjudicado.

## Ajuste del parser regional

El primer workflow encontró una expectativa incorrecta en el fixture noruego: la API contractual declara el idioma base `no`, no `nb` ni `nn`. Se corrigió el ejemplo a `no-NO` y se añadieron validaciones de idioma base admitido y unicidad de variantes. No crear equivalencias de códigos sin una decisión explícita del contrato.

## Reconciliación de catálogo

El resolver de locale debe usar el catálogo target versionado para comprobar pertenencia exacta de cada etiqueta a su grupo base. No deducir equivalencias de idiomas ni cambiar el catálogo por inferencia. Las pruebas recorren las 97 etiquetas declaradas. Comprobar CI posterior antes de marcar validado.

## Integración del catálogo regional en ingesta

La ingesta debe validar idioma y variante contra `TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE` antes de procesar un registro. No aceptar etiquetas no catalogadas ni cambiar casing/alias automáticamente. Consultar `docs/INGESTA_IDIOMA_VARIANTE.md`. Esta validación no reemplaza revisión de originalidad, derechos, privacidad ni revisión independiente. Confirmar CI del HEAD.


## 2026-12-01 — QA de extracción sensible a escrituras

- [x] Añadir observación de proporción de escritura esperada para snapshots largos, sin convertirla en detector de idioma ni bloqueo de admisión.
- [x] Marcar controles bidi para revisión contextual y ampliar cobertura a ALM/LRM/RLM.
- [x] Preservar texto original y no eliminar ZWJ/ZWNJ, marcas combinantes ni selectores de variación.
- [x] Propagar observaciones a informes por variante e idioma y añadir pruebas sintéticas.
- [x] Documentar límites y no añadir dependencias funcionales externas.
- [ ] Ejecutar typecheck, build y suite en CI; no hay resultado de ejecución disponible para esta tanda.
- [ ] Recibir documentos humanos originales autorizados y revisiones independientes; adquisición empírica sigue 0/30 idiomas y 0/97 variantes.


### 2026-12-01 — Conflicto de interés en revisión gold

- Se añadió una comprobación global que impide que un titular de fuente figure como revisor gold de cualquier registro del corpus, también entre idiomas.
- Motivo de rechazo: `gold-reviewer-is-source-owner`.
- Pruebas añadidas: auto-revisión del mismo registro y conflicto cruzado entre idiomas.
- Límite: compara identificadores declarados; no autentica personas ni detecta alias. La verificación independiente real sigue pendiente.
- Commits: `4468066` (regla) y `fca8a13` (pruebas).
- Sin nuevos documentos humanos recibidos; corpus empírico admitido y variantes empíricas validadas permanecen en cero.


## 2026-12-01 — Contrato de anotación gold por span

- [x] Definir nueve familias iniciales de anotación lingüística.
- [x] Validar vínculo de anotación a registro, idioma y variante.
- [x] Definir offsets UTF-16 y bloquear límites que corten pares sustitutos.
- [x] Añadir esquema JSON y pruebas unitarias.
- [x] Preservar juicios independientes y desacuerdos en lugar de sobrescribirlos.
- [ ] Definir y revisar taxonomías de etiquetas y directrices por idioma/tarea.
- [ ] Incorporar anotadores humanos independientes, adjudicación documentada y métricas de acuerdo.
- [ ] Ejecutar typecheck/build/tests en un entorno CI verificable.


**Guía de anotación:** el marco común v0.1.0 está en `docs/GUIA_ANOTACION_GOLD_30_IDIOMAS.md`. No reemplaza los anexos específicos ni la revisión humana; ver el estado 0/97 variantes con anexo aprobado.


## Guía gold y adjudicación

Leer `docs/GUIA_ANOTACION_GOLD_30_IDIOMAS.md` y conservar juicios individuales separados de adjudicaciones. Las anotaciones usan `reviewUnitId`; las adjudicaciones deben pasar por `validateMultilingualGoldAdjudication` antes de alimentar el evaluador. No crear gold de producción sin anexos revisados por humanos.


### Nota de coherencia: titulares y particiones

La regla anti-fuga impide que un mismo sourceOwnerId aparezca en más de una partición. Por tanto, para cubrir simultáneamente development, validation y test sin fuga de titular, la distribución efectiva necesita tres titulares distintos (uno por partición), aunque el umbral histórico de metadatos exprese dos titulares como mínimo. Se mantiene el mínimo contractual de dos como umbral inferior, pero ningún paquete con solo dos titulares puede completar las tres particiones bajo esta salvaguarda. Esta tensión debe resolverse formalmente antes de cambiar el contrato de Área 1; no rebajar la regla anti-fuga para hacer pasar fixtures.


### 2026-12-01 — Verificación CI y corrección de fixtures de procedencia

- [x] Type-check de Área 3 aprobado en GitHub Actions.
- [x] Build y suite completa aprobados: 1.248/1.248 pruebas, 0 fallidas, en commit 145b88d0d76ccd1dfee212d54ebd65efab9a25ab.
- [x] Corregidos fixtures de 97 variantes para usar snapshots únicos y escrituras explícitas Hans/Hant cuando el tag lo declara.
- [x] Corregidos fixtures de registros repetidos de un mismo documento para conservar titular, referencia de fuente, digest y snapshot coherentes.
- [x] Corregido el fixture de normalización para usar realmente un acento Unicode descompuesto, no una secuencia literal de escape.
- Se corrigió además el acceso indexado estricto del parser BCP 47 con charAt y fallback seguro.
- La CI aprobada acredita compilación y comportamiento de pruebas; no acredita calidad lingüística, autenticidad del corpus ni validación humana.


## 2026-12-01 — Catálogo de revisión para las 97 variantes

- [x] Implementar perfiles exactos para las 97 etiquetas regionales, derivados del catálogo versionado existente.
- [x] Mantener subtags explícitos de escritura (p. ej., Hans/Hant) separados de subtags regionales y conservar nb/nn dentro del grupo contractual no.
- [x] Crear 30 anexos operativos por idioma y un índice que enumera las 97 etiquetas.
- [x] Añadir pruebas de cardinalidad, estados de aprobación, consultas exactas y propiedades inmutables.
- [ ] Ejecutar typecheck/build/tests en CI y corregir cualquier fallo antes de marcar técnicamente validado.
- [ ] Someter cada anexo/variante/tarea a revisión humana independiente; aprobación 0/97.

Los anexos no generan corpus ni sustituyen la prioridad P0 de adquisición de originales propios. El estado empírico permanece 0/30 idiomas y 0/97 variantes.



## Puerta de aprobación de directriz por variante y tarea — 2026-12-01

El validador de anotaciones comprueba ahora que `variantTag` pertenezca exactamente al catálogo de 97 perfiles y que su grupo de corpus coincida con `language`. La adjudicación solo puede convertirse en `InterpretationGoldAnnotation` si recibe un registro de aprobación de directriz para la misma variante, idioma, tarea y versión (`schemas/multilingual-locale-guideline-approval.schema.json`). Ese registro exige dos referencias de revisores distintas y un aprobador diferente. La ausencia de aprobación, el tag fuera de catálogo, la discordancia de alcance o la autoaprobación bloquean la salida gold.

El nuevo control es una puerta estructural: las referencias no autentican identidades, no demuestran independencia efectiva ni certifican calidad lingüística. Los perfiles siguen todos en `draft-unreviewed`; no se ha aprobado ninguna directriz real y el test usa un registro sintético exclusivamente para probar la compuerta. La revisión de cada variante/tarea sigue pendiente.



## Cobertura de directrices por variante y tarea — 2026-12-01

Se implementó `src/multilingual-locale-guideline-coverage.ts`, exportado desde `src/index.ts`. Calcula los 873 alcances esperados (97 variantes × 9 tareas) y clasifica cada uno como `approved-structure`, `pending`, `invalid` o `duplicate-scope`. Una aprobación cubre únicamente su combinación exacta de idioma, tag BCP 47, tarea y versión; no se propaga a variantes hermanas ni a otras tareas. El informe detecta referencias de aprobación duplicadas y conflictos por múltiples aprobaciones para el mismo alcance.

Se añadieron seis pruebas para estado inicial 873/873 pendiente, aprobación de alcance único, discordancias, roles repetidos, duplicados y cobertura de 30 idiomas/9 tareas. La etiqueta `approved-structure` solo significa que los campos declarados superan controles estructurales: los identificadores de revisores no autentican personas ni demuestran independencia real. No existe aún ninguna aprobación humana cargada; el resultado real debe permanecer en 0 aprobaciones y 873 pendientes.

La suite debe verificarse en CI antes de marcar esta etapa como validada. No cambia la adquisición: 0 documentos humanos acreditados, 0 admitidos, 0/97 variantes empíricas validadas y 0/97 anexos gold aprobados.


## Prioridad P0 permanente — producción de contenido 30/30 y 97 variantes

Consultar obligatoriamente `docs/PRIORIDAD_OPERATIVA_INCLUSION_REAL_30_IDIOMAS.md` al comenzar. No iniciar otra tarea secundaria mientras se pueda avanzar la producción de textos en los 30 idiomas.

- [ ] Mantener lotes consecutivos de textos sintéticos originales que cubran los 30 idiomas en cada entrega; cada idioma debe tener tareas y textos propios, no traducciones de una semilla compartida.
- [ ] Crear contenido regional específico para las 97 etiquetas BCP-47; no contar filas de cola, referencias base ni placeholders como textos regionales.
- [ ] Publicar matrices de conteo por idioma y variante: textos producidos, revisados, pendientes y humanos admitidos, sin mezclar categorías.
- [ ] Ampliar la variedad de tareas, géneros, registros, estructuras y fenómenos en todos los idiomas.
- [ ] Mantener pruebas automáticas de cobertura 30/30 y de no duplicación/traducción de semilla, procedencia y separación sintético/humano.
- [ ] Mantener el flujo de recepción humana auténtica separado: consentimiento, derechos, custodia, privacidad, hashes verificados y revisión independiente. Nunca rellenar este contador con textos del asistente.

**Criterio para cerrar cada lote:** contenido no vacío y nuevo para los 30 idiomas, pruebas correspondientes, documentación de rutas/cantidades y resultado CI observado.


## COMPRENSIÓN-30 — integración longitudinal de conocimiento en expedientes

- [x] Proyectar observaciones explícitas de conocimiento/memoria a expedientes de acontecimientos solo con coincidencia exacta de documento, revisión y evidencia contenida.
- [x] Preservar timeline, orden editorial/cronológico, estado ambiguo/empate, dominio y procedencia declarada sin inferir causalidad.
- [x] Añadir señales y métricas de revisión para observaciones ambiguas y empates.
- [x] Añadir pruebas sintéticas positivas/negativas para spans, documento, revisión y proyecto.
- [ ] Verificar type-check, build y suite completa en CI para este incremento.
- [ ] Integrar en siguiente fase referencias indirectas y decisiones posteriores mediante IDs/eventos explícitos, sin inferir causalidad desde proximidad temporal.


### Estado de validación — integración longitudinal de conocimiento

- [x] Área 3 type-check/build y suite: workflow #47446481662 SUCCESS, 2.667/2.667.
- [ ] Verificar CI del commit final del fixture negativo `e7ce077a60ae662a7ccd1f2db8bb2c19e9519ac2`.
- [ ] Esperar y revisar integración Área 2→3 #47446481633; no declararla aprobada mientras siga ejecutándose.
- [ ] Continuar con referencias indirectas y decisiones posteriores mediante enlaces explícitos y evidencia exacta.


### Incidencia posterior en HEAD compartido

- [x] El incremento de expedientes de conocimiento/memoria superó Área 3 en commit `e7ce077a60ae662a7ccd1f2db8bb2c19e9519ac2` (#47446481662, 2.667/2.667).
- [ ] Resolver el error TypeScript `TS2339` en el módulo `multilingual-morphosyntax-candidate-analysis.ts` añadido posteriormente, o validar el HEAD corregido antes de declarar CI global vigente.
- [ ] Reejecutar integración Área 2→3 y transversal; las ejecuciones posteriores fueron canceladas y no cuentan como aprobadas.



## COMPRENSIÓN-30 — proyección de continuidad referencial en expedientes

- [x] Aceptar el informe NarrativeReferenceChainContextReport en la síntesis centrada en acontecimientos.
- [x] Proyectar claims indirectos solo con evidencia exacta del extremo coincidente contenida en el acontecimiento (proyecto/documento/revisión/span).
- [x] Preservar endpoint, claim, anotación, relación, estado ambiguo, continuidad, evidencia de ambos extremos y not-confirmed.
- [x] Señalar ambigüedad y conflicto de identidad; añadir contadores por acontecimiento.
- [x] Pruebas positivas/negativas y CI Área 3 #47448088383: 2.679/2.679 PASS.
- [ ] No ampliar trabajo de Fase 3 hasta que la prioridad maestra permita avanzar: Fase 1 sigue incompleta según el inventario de paquetes propios (0/30 READY_OFFLINE; 60/1.358 pares familia-variante íntegros; cero aprobados).
- [ ] Cuando se abra la Fase 3, ejecutar interpretación reproducible sobre los escritos persistidos y reportar resultados reales por idioma, no solo tests o módulos.

**Restricción vigente:** la Fase 2 cuenta con 3.076 escritos originales asistidos por IA según inventario, pero estos no son datos humanos ni gold y no sustituyen la puerta de Fase 1. La existencia de código en 3/ no autoriza a declarar las fases previas cerradas.


- [x] Recuperar type-check global de Área 3 tras corregir TS2322 de dimensiones de revisión en el módulo de análisis léxico contextual; workflow #47448664442 SUCCESS, 2.679/2.679.
- [ ] No ampliar Fase 3 hasta que Fase 1 esté cerrada según la prioridad maestra; la puerta de datos propios permanece 0/30 READY_OFFLINE.


## COMPRENSIÓN-30 — decisiones y consecuencias de personajes en expedientes (2026-12-04)

- [x] Añadir entrada opcional `characterArcs` a la síntesis de acontecimientos.
- [x] Proyectar decisiones, cambios de estado y consecuencias únicamente con coincidencia de evento y evidencia contenida exactamente en el acontecimiento.
- [x] Preservar personaje, anotación, cronología, timeline, estado y relaciones; mantener ambigüedad/no enlace sin promoverlos a hechos confirmados.
- [x] Añadir métricas por acontecimiento y pruebas positivas/negativas.
- [ ] Confirmar CI Área 3 sobre el commit de pruebas; resolver cualquier fallo de type-check/build/tests.
- [ ] Añadir comparaciones de decisiones y consecuencias entre capítulos, con evidencia explícita y causalidad separada de la sucesión temporal.
- [ ] Usar LitBank CC BY 4.0 para entrenamiento/evaluación en inglés tras validar formato, atribución, splits y derechos de cada texto fuente; no usarlo como evidencia multilingüe.
- [ ] No incorporar GLUCOSE CC BY-NC 4.0 hasta confirmar compatibilidad no comercial.

**Ejecución paralela:** mantener trabajo independiente en áreas 1, 2 y 3 al mismo tiempo. Los gates de cierre son controles de evidencia y métricas, no una orden de esperar para desarrollar.


### LitBank — importación y evaluación de alineación

- [x] Incorporar una muestra de Alice's Adventures in Wonderland con capas de correferencia, entidades, eventos y citas/atribución; fuente fijada y licencia CC BY 4.0 documentada.
- [x] Añadir manifiesto de procedencia y atribución.
- [x] Implementar evaluador de integridad de spans y cobertura de atribución; prueba CI 2.695/2.695 PASS en #47450744032.
- [ ] Mapear anotaciones LitBank a contratos internos y medir precision/recall/F1 por tarea; separar gold externo de datos sintéticos y humanos propios.
- [ ] Ampliar evaluación a otros idiomas con fuentes que permitan expresamente almacenamiento y entrenamiento/evaluación.
- [ ] Ejecutar y registrar el comando `npm run eval:litbank` en CI del HEAD final después de completar los cambios de política.


## Interpretación de decisiones con contexto epistemológico — 2026-12-05

- [x] Añadir observaciones previas de conocimiento/memoria a decisiones cuando coinciden personaje, timeline, documento y revisión y son cronológicamente anteriores.
- [x] Preservar estados ambiguos y empates con señal de revisión, sin inferir causalidad o motivación.
- [x] Añadir métricas y pruebas positivas/negativas; CI #47452298438, 2.702/2.702 PASS.
- [ ] Definir un orden global de documentos/capítulos explícito antes de proyectar contexto entre capítulos.
- [ ] Mapear etiquetas LitBank a contratos internos y medir precisión/recobrado/F1 en entidades, eventos, correferencia y atribución de diálogo.
- [ ] Ampliar muestras narrativas anotadas a otros idiomas usando datos externos licenciados o anotaciones humanas consentidas.


## Contexto dialogal y cadenas decisión-consecuencia — 2026-12-05

- [x] Añadir turnos de diálogo previos a decisiones por personaje, timeline, documento y revisión; conservar ambigüedad y evidencia.
- [x] Enlazar decisión y consecuencia mediante IDs de anotación y evidencia exacta de ambos acontecimientos.
- [x] Distinguir arista causal anotada apoyada/ambigua/candidata de relación sin causalidad explícita.
- [x] Pruebas negativas de atribución, cronología, documentos y spans; CI #47453097610, 2.702/2.702 PASS.
- [ ] Evaluar preguntas/respuestas de narrativas completas con un dataset gold que tenga licencia clara para texto y anotaciones.
- [ ] Auditar por obra las licencias de StorySparkQA/FairytaleQA y otros recursos candidatos antes de importarlos.
- [ ] Añadir orden global de capítulos para razonamiento entre documentos sin inferir causalidad por secuencia.


## 2026-12-05 — orden editorial global explícito

- [x] Implementar un constructor tipado del orden editorial de todos los documentos de una obra.
- [x] Validar revisión exacta, documentos inventariados, IDs canónicos y unicidad de posiciones.
- [x] Devolver cobertura completa/parcial y enumerar documentos sin orden, sin inferencias automáticas.
- [x] Separar formalmente orden editorial de cronología narrativa.
- [x] Añadir pruebas positivas, negativas, parciales y de inmutabilidad.
- [x] Documentar e incluir exportación pública.
- [ ] Verificar typecheck, build y suite completa en CI sobre el HEAD final.
- [ ] Conectar la salida validada con los consumidores de conocimiento y síntesis de acontecimientos mediante adaptación explícita; no asumir integración automática hasta probarla.


## 2026-12-05 — relaciones temporales interdocumentales

- [x] Definir un contrato explícito de relaciones temporales entre documentos.
- [x] Validar los extremos de eventos y evidencia exacta de snapshot/revisión.
- [x] Mantener los enlaces como candidate/ambiguous.
- [x] Detectar ciclos de precedencia estricta before/after sin inferir su resolución.
- [x] Mantener relaciones de intervalo separadas de precedencia estricta.
- [x] Añadir pruebas y documentación.
- [ ] Ejecutar y verificar CI, typecheck, build y suite completa.
- [ ] Integrar la auditoría en la síntesis global de acontecimientos con procedencia y revisión humana.


## 2026-12-05 — síntesis cronológica global

- [x] Consolidar enlaces temporales internos y entre documentos.
- [x] Validar coherencia de proyecto, documentos, eventos y revisiones.
- [x] Crear índice de relaciones entrantes/salientes por acontecimiento.
- [x] Detectar ciclos de precedencia entre capítulos.
- [x] Preservar incertidumbre y relaciones de intervalo.
- [ ] Ejecutar CI, typecheck, build y suite completa; corregir fallos observados.
- [ ] Conectar la síntesis con conocimiento de personajes, referencias y causalidad global.


## 2026-12-05 — integración orden editorial/conocimiento

- [x] Adaptar el orden editorial validado al contrato longitudinal de conocimiento y memoria.
- [x] Exigir cobertura completa del inventario y revisiones vigentes.
- [x] Rechazar proyectos, documentos y posiciones duplicados o inconsistentes.
- [ ] Ejecutar typecheck, build y pruebas automatizadas; corregir cualquier fallo observado.
- [ ] Conectar el índice cronológico global con trayectorias de conocimiento y evolución de personajes.


## 2026-12-05 — puente entre cronología y conocimiento

- [x] Vincular observaciones de conocimiento a eventos solo con `sourceEventId` explícito.
- [x] Exponer relaciones temporales del evento y marcar participación en ciclos.
- [x] Enumerar entradas sin vínculo y preservar separación conocimiento/memoria.
- [ ] Ejecutar typecheck, build y suite completa; corregir fallos observados.
- [ ] Integrar las alertas temporales con la revisión de referencias, causalidad y consecuencias de personajes.


## 2026-12-05 — integración de estados de personajes con cronología

- [x] Añadir contexto temporal a facetas de estado mediante `eventId` explícito.
- [x] Validar correspondencia entre evento, documento y revisión; detectar ciclos y relaciones duplicadas.
- [x] Cubrir enlaces, eventos no vinculados, ciclos y datos incompatibles con pruebas.
- [ ] Ejecutar typecheck, build y suite completa; corregir fallos observados.
- [ ] Unificar esta salida con el contexto de personajes y la auditoría global de coherencia.


## 2026-12-05 — integración de continuidad narrativa del proyecto

- [x] Consolidar en un informe las salidas de cronología, conocimiento, estados de personajes y coherencia epistemológica.
- [x] Validar que todos los informes pertenezcan al mismo proyecto y que las referencias a eventos/relaciones/documentos existan.
- [x] Generar cola de revisión sin convertir alertas en hechos narrativos.
- [ ] Ejecutar typecheck, build y suite completa; corregir fallos observados.
- [ ] Integrar la síntesis con los informes globales de referencias y consecuencias causales.


## 2026-12-05 — integración causal y cronológica

- [x] Contrastar anotaciones causales interdocumentales con precedencias temporales directas.
- [x] Distinguir compatibilidad, conflicto, orden no resuelto y correlación.
- [x] Incorporar conflictos causales-temporales a la cola de revisión del agregador de proyecto.
- [ ] Ejecutar typecheck, build y suite completa; corregir fallos observados.
- [ ] Extender la síntesis integrada a referencias globales y consecuencias de personajes.


## 2026-12-05 — referencias globales dentro de continuidad

- [x] Incorporar el informe global de referencias a la síntesis de continuidad del proyecto.
- [x] Validar versión, proyecto e identificadores únicos de señales.
- [x] Crear cola de revisión independiente para variaciones y ciclos de referencias.
- [ ] Ejecutar typecheck, build y suite completa; corregir fallos observados.
- [ ] Conectar cadenas de referencia y contexto de identidad con eventos y consecuencias usando evidencia explícita.


## 2026-12-05 — contexto de referencia conectado a coherencia global

- [x] Integrar cadenas indirectas y conflictos de identidad como señales de revisión en coherencia global de referencias.
- [x] Mantener claim IDs y documentos de evidencia relacionados, sin resolver identidad automáticamente.
- [x] Cubrir integración y discrepancia de proyecto con pruebas.
- [ ] Ejecutar typecheck, build y suite completa; corregir cualquier error observado.
- [ ] Completar la conexión entre impactos de personajes y continuidad interdocumental.


## 2026-12-05 — consecuencias conectadas a continuidad

- [x] Incorporar el puente de eventos y consecuencias a la síntesis del proyecto.
- [x] Validar proyecto, eventos, documentos e IDs de impacto.
- [x] Crear cola de revisión y contadores de impactos ambiguos.
- [ ] Ejecutar typecheck, build y suite completa; corregir errores observados.
- [ ] Extender la verificación de identidad de personajes entre documentos sin inferencias por nombre o proximidad.


Ajuste posterior de validación: el agregador ahora comprueba estructura de eventos/impactos y estado `supported|ambiguous`, y añade efectivamente los IDs a `character-consequence-review`. Se agregó prueba de rechazo de `impactId` duplicado. Commits: `784f3c1ebe83abe33393f707f6f23a62f3e63cac` y `7f240e44de0722cc9ea3a947daf9d0ba50506375`. CI/build/typecheck continúan sin confirmación.

## 2026-12-05 — evolución de identidad y continuidad

- [x] Conectar evolución interdocumental de identidad con continuidad global.
- [x] Exigir correspondencia exacta de grupo/timeline/evento/faceta/IDs/documento/revisión.
- [x] Añadir métricas y pruebas para correspondencia válida y faceta discordante.
- [ ] Ejecutar typecheck, build y suite completa; corregir errores observados.
- [ ] Ampliar validación de procedencia de facetas en la frontera de ingestión.


- [x] Corregir fixture de integración que omitía `documentId` en la entrada de conocimiento y provocaba fallos en pruebas del agregador.
- [x] Reforzar procedencia de evolución de identidad: evidencia, revisión, unicidad documental, IDs y estados de faceta.
- [x] Incorporar facetas ambiguas a la cola de revisión y probar rechazo de revisión documental obsoleta.
- [ ] Confirmar el resultado de CI del commit `e3339f30` y corregir cualquier fallo restante.


- [x] Contrastar referencias indirectas con grupos revisados de identidad mediante `scopedCharacterId` exacto, sin confundirlo con `entityId` ni confirmar correferencia.
- [x] Preservar evidencia emparejada y estado `not-confirmed`; contabilizar claims con identidad coincidente, conflicto o sin grupo.
- [x] Añadir cola de revisión y pruebas positivas, de conflicto/no coincidencia y de rechazo de resolución confirmada.
- [ ] Confirmar suite de área 3 e integración real áreas 2–3 en GitHub Actions.


- [x] Crear adaptador de Área 3 para envelope serializado de asignaciones de participantes de diálogo de Área 2 (contrato 1.0.0), sin importaciones entre paquetes.
- [x] Inyectar referencias explícitas unresolved al análisis documental del snapshot exacto, preservando evidencia UTF-16 y abstención.
- [x] Añadir regresiones de importación y rechazo de revisión obsoleta.
- [ ] Confirmar CI de Área 3 y pruebas reales de integración Área 2→3 para el nuevo envelope.


- [x] Preservar `limit-reached` y `processedInterventions` del productor de Área 2; propagar estado agregado `partial` sin ocultar omisiones.
- [x] Añadir regresión para el envelope parcial.
- [ ] Confirmar suite completa de Área 2, Área 3 y la prueba real Área 2→3 del workflow `47497151862`.


- [x] Conectar los resultados reales de `discoverPronounAntecedentCandidates` de Área 2 al análisis de proyecto de Área 3 usando el adaptador de pronombres existente.
- [x] Verificar snapshot completo, conservar informes sin hallazgos y mantener la resolución no confirmada.
- [x] Añadir prueba de integración que ejecuta el productor de Área 2 y consume su salida en Área 3.
- [ ] Confirmar la nueva suite y la integración cruzada en CI.


- [x] Integrar la tubería candidata de morfosintaxis, pragmática/figuración, sentidos léxicos y relaciones léxicas en la orquestación del proyecto por documento.
- [x] Reutilizar el análisis base del snapshot exacto y rechazar reportes con proyecto/documento/revisión/idioma discordantes.
- [x] Exponer informes por documento y contadores agregados de cobertura y revisión humana.
- [ ] Confirmar CI de Área 3 y contratos cruzados después de la nueva orquestación.


- [x] Rechazar reutilización de análisis base con formato de origen discordante o longitud UTF-16 distinta.
- [ ] Verificar CI tras el endurecimiento del contrato de snapshot.


- [x] Exponer en el informe del proyecto una cola unificada de revisión humana para los cuatro módulos candidatos, conservando documento, revisión y módulo de procedencia.
- [ ] Confirmar type-check, build, suite de Área 3 e integración 2→3 de los últimos cambios.


## 2026-12-05 — reproducibilidad de auditoría de evolución

- [x] Eliminar dependencia del locale del host en el desempate de eventos y transiciones de personajes.
- [x] Añadir regresión con IDs Unicode de orden ordinal conocido.
- [x] Documentar el contrato de ordenación y sus límites.
- [ ] Confirmar typecheck, build y suite completa en CI para el nuevo HEAD.

## 2026-12-06 — motor neuronal COMPRENSIÓN-30 0.2.0

- [x] Añadir señales de orden local de palabras al codificador neuronal propio.
- [x] Versionar checkpoints y validar hashes de procedencia de obra.
- [x] Bloquear fuga de obras entre entrenamiento y evaluación holdout.
- [ ] Confirmar typecheck, build y suite completa en GitHub Actions.
- [ ] Implementar codificador secuencial entrenable con propagación temporal y memoria de largo alcance.
- [ ] Integrar el motor con personajes, conocimiento, referencias/diálogo, eventos, cronología, causalidad y coherencia global.
- [ ] Consumir paquetes narrativos externos admitidos desde el contrato de DATA-30 y ejecutar entrenamiento reproducible.
- [ ] Medir resultados por 30 idiomas, 97 variantes y ocho cabezas con particiones por obra y fuente.

## 2026-12-06 — entrenamiento neuronal 0.2.0

- [x] Ejecutar entrenamiento multitarea de las ocho capacidades con DATA-77 y generar checkpoint privado.
- [x] Evaluar holdout y reportar métricas débiles por tarea, idioma y variante.
- [x] Ejecutar type-check y suite de Área 3 en CI.
- [ ] Incorporar un paquete narrativo externo admitido (no confundir fuentes candidatas o corpus de frases con corpus narrativo adquirido).
- [ ] Reentrenar con corpus narrativo externo de derechos verificados y splits por obra/fuente.
- [ ] Implementar codificador secuencial entrenable y memoria contextual de largo alcance.
- [ ] Validar extracción e integración semántica de las siete capacidades con casos narrativos independientes.

## 2026-12-06 — motor secuencial y consumo de corpus externo

- [x] Implementar RNN Elman entrenable con BPTT y ocho cabezas multitarea.
- [x] Añadir adaptador de clasificación neuronal de spans exactos y conservar abstención/estado candidato.
- [x] Añadir contrato y validador para JSONL externo con revisión independiente de derechos del texto y de anotaciones.
- [x] Ejecutar entrenamiento RNN y evaluación holdout; CI Área 3 2.897/2.897.
- [x] Corregir medición y aplicar muestreo uniforme ordenado; 80/5.152 ejemplos train requieren muestreo y la cobertura media es 99,6687%.
- [ ] Mejorar referencia (67,90%) e inglés (`en-US` 56,94%) con datos y etiquetas independientes.
- [ ] Recibir de Área 2 un paquete narrativo externo con manifiesto por obra y usar el path privado del contrato; no existe aún una ejecución con `externalExamples>0`.
- [ ] Integrar el adaptador secuencial en la orquestación de comprensión documental/proyecto y cargar el checkpoint privado de forma controlada.
- [ ] Evaluar personajes, memoria, referencias, diálogo, eventos, cronología, causalidad y coherencia con gold humano independiente y obras completas.

## Estado de la secuencia RNN — 2026-12-06

- [x] Muestreo uniforme de tokens a lo largo del documento con cobertura agregada registrada.
- [x] Suite final de Área 3: 2.899/2.899 aprobadas.
- [x] Manifiesto de derechos externos reforzado con checksums, licencias, permisos, privacidad, retención, atribución y revisión de variante.
- [ ] Recibir y entrenar con corpus narrativo externo real; `externalExamples=0` en los runs actuales.
- [ ] Mejorar referencia (67,90%) e inglés (`en-US` 56,94%) con anotación independiente.
- [ ] Extender memoria de documento a continuidad entre capítulos y obras completas.


## 2026-12-12 — recuperación neuronal de hechos condicionada por pregunta

- [x] Añadir una cabeza bilineal entrenable que compara el estado de una pregunta con estados de hechos candidatos y aprende una distribución sobre candidatos.
- [x] Exigir un hecho gold único, distractores, IDs estables y orden temporal hecho→pregunta.
- [x] Separar evaluación por obra, impedir fuga train/test y exponer MRR, recall@k, top-1, abstención y cobertura.
- [x] Bloquear corpus externo hasta integrar el paquete de derechos/privacidad/anotación revisada; fixtures sintéticos solo prueban algoritmo.
- [ ] Integrar codificación de query/fact con un mismo checkpoint recurrente e identidad de continuidad.
- [ ] Conseguir anotaciones humanas relacionales y distractores difíciles con partición independiente por obra.
- [ ] Comparar contra controles lexicales, aleatorios y RNN sin cabeza de recuperación antes de cualquier entrenamiento de producto.
- [ ] Validar resultados por idioma/variante y adjudicación humana; no inferir cobertura 30/97 de fixtures.
