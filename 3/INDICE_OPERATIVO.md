## COMPRENSIÓN-30 — salvaguardas de diálogo previo (2026-12-05)

- Regresión adicional: el contexto incluye turnos ambiguos marcados `review-required`, los cuenta separadamente, y excluye timelines y participantes ajenos.
- No se promueven coincidencias ambiguas a evidencia apoyada ni se extiende continuidad de diálogo entre documentos sin una vinculación de identidad revisada.
- Commits: `c98105e`, `590385f`. CI pendiente.

## COMPRENSIÓN-30 — diálogo previo entre acontecimientos (2026-12-05)

- `src/narrative-event-interpretation-synthesis.ts`: el contexto de diálogo previo a una decisión ahora recupera turnos anteriores del mismo documento/revisión, timeline y participante, aunque estén asignados a otro acontecimiento.
- Regresión en `tests/narrative-event-interpretation-synthesis.test.mjs`: incluye un turno previo válido y excluye un turno del timeline alternativo.
- Commits: `9513e0f`, `f4361fe`, `7f8eb43`. CI pendiente sobre el HEAD actual; no equivale a validación semántica humana.

## COMPRENSIÓN-30 — escalado de expedientes por acontecimiento (2026-12-04)

- `src/narrative-event-interpretation-synthesis.ts`: índices por acontecimiento para relaciones temporales/causales, impactos, diálogo, perspectiva y revisiones retrospectivas; elimina recorridos globales repetidos por cada evento en esas colecciones.
- Prueba sintética de escala: 300 acontecimientos, 299 relaciones temporales y 299 causales.
- Commits: `55155c1` (implementación), `4781daa` (prueba). PR [#347](https://github.com/jmpixelapp-jpg/desarrollo/pull/347), abierta; CI pendiente.
- No cambia estados de evidencia ni gates lingüísticos; no acredita comprensión humana.

## Incremento COMPRENSIÓN-30 — integridad de procedencia contextual (2026-12-04)

- Fusión pronominal valida IDs de eventos, co-localización, candidatos e intervenciones de diálogo antes de calcular convergencia.
- Commits: `33a2dd9b784d9008af2a0f5cc37623c614d65564`, `cee31d54b6ef7c9648434f64b5216baf3d9dfc50`.
- La convergencia sigue siendo señal contextual, nunca resolución de identidad.
- CI pendiente. Véase [bitácora](BITACORA_DE_DESARROLLO.md).

> **REGLA MAESTRA VIGENTE — 2026-12-04:** las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) se desarrollan simultáneamente. COMPRENSIÓN-30 desarrolla analizadores, razonamiento contextual, pruebas y documentación independientes sin esperar el cierre de RUNTIME-30 o DATA-30. El orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 rige integración y aceptación dependiente, nunca el inicio del trabajo. Los gates solo limitan aceptación e integración que requiera esa entrada. Los registros históricos de bloqueo quedan sustituidos como instrucciones operativas. Política completa: [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md).

---

> **REGLA OPERATIVA VIGENTE — 2026-12-04:** RUNTIME-30 (Carpeta 1), DATA-30 (Carpeta 2) y COMPRENSIÓN-30 (Carpeta 3) se desarrollan simultáneamente. Ninguna área espera el cierre de otra para implementar, probar, documentar, preparar datos o evaluar tareas independientes. Los gates son criterios separados de aceptación, no fases de autorización. Las dependencias técnicas reales condicionan únicamente la integración que las necesita; mientras tanto se continúa el resto del trabajo. Autoridad: [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).

- **Quorum de identidad interdocumental:** `src/narrative-cross-document-identity-review.ts` exige dos revisores declarados, mantiene desacuerdos para adjudicación y nunca fusiona personajes. Orden determinista independiente del locale del host; pruebas en `tests/narrative-cross-document-identity-review.test.mjs`; contrato en `docs/NARRATIVE_CROSS_DOCUMENT_IDENTITY_QUORUM.md`.

## Coherencia global — optimización de componentes (2026-12-04)

- `src/narrative-global-coherence-audit.ts` asigna vínculos validados a componentes conectados en una sola pasada, evitando volver a escanear toda la lista de vínculos por cada componente. Regresión con 1.500 componentes; Área 3 CI #47290585946 `success`.

## Auditoría de continuidad — 2026-12-04

- [Auditoría técnica y de permisos](docs/AUDITORIA_CONTINUIDAD_TECNICA_Y_PERMISOS_2026-12-04.md): verifica la política de referencia-only, los hard stops de Área 1/2, los workflows históricos deshabilitados y los contadores de aceptación pendientes. No declara nuevas pruebas de CI.

## Permiso vigente para material externo

Consultar [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md) y [AGENTS.md](../AGENTS.md): el propietario autoriza adquirir, almacenar, procesar y usar material externo en entrenamiento y/o evaluación cuando la licencia, el dominio público o el permiso del titular cubra cada operación. Cada fuente requiere auditoría, manifiesto, procedencia y atribución; lo no autorizado permanece en cuarentena. Los documentos de autorización externa de 2026-12-02 se conservan como historial y quedan supersedidos.

## Continuidad entre conversaciones y registro maestro

- [Registro maestro de continuidad y referencias externas](docs/REGISTRO_CONTINUIDAD_Y_REFERENCIAS_EXTERNAS.md): autorización vigente de consulta externa (solo referencia), límites de uso, inventario de fuentes candidatas, estado de evidencia humana, cuarentena histórica y protocolo obligatorio para retomar el trabajo en conversaciones nuevas.

## Corpus humano de terceros — cuarentena histórica

- [README de cuarentena](corpus/human/README.md): 29 archivos históricos conservados solo como metadatos/registro; no usarlos ni procesarlos.
- [Manifiesto histórico](corpus/human/manifest.json): conserva 29 registros de procedencia, todos `quarantined-historical-not-for-use`; utilizable para trazabilidad solamente.
- [Autorización anterior supersedida](corpus/human/AUTORIZACION_PERMANENTE_FUENTES_PUBLICAS.md): no ejecutable ni vigente.
- Los scripts `audit-public-domain-human-corpus.mjs` y `analyze-public-domain-human-corpus.mjs` y sus comandos npm están bloqueados.
- Las pruebas `public-domain-human-corpus*.test.mjs` se omiten en el test global porque procesaban archivos externos. La admisión de documentos originales encargados/propios y sus pruebas siguen activas.



## Lectura contextual por acontecimiento — 2026-12-04

- `src/multilingual-document-reading-context.ts`: reúne contexto inmediato, señales narrativas, pronombres, diálogo/candidatos de hablante, coapariciones de entidades y relaciones temporales/fragmentos causales por acontecimiento.
- Se expone como `readingContext` en el resultado de `understandMultilingualDocument`.
- Mantiene el orden de lectura separado de la cronología; coaparición separada de identidad/roles; marcadores causales separados de relaciones causa-efecto confirmadas.
- Contrato y límites: [LECTURA_CONTEXTUAL_POR_ACONTECIMIENTO_0.1.0.md](docs/LECTURA_CONTEXTUAL_POR_ACONTECIMIENTO_0.1.0.md).
- Suite añadida; CI del commit de implementación pendiente de resultado.

## Desarrollo real de comprensión lingüística — prioridad activa

- Mandato: **comprensión morfológica y sintáctica completa; interpretación contextual del significado; relaciones gramaticales y semánticas; ambigüedad, modismos, pragmática y matices culturales; validación lingüística independiente por hablantes competentes.**
- Implementación inicial: `src/multilingual-morphosyntax-candidate-analysis.ts`; evidencia/contexto por span, hipótesis sintácticas, ambigüedades y tareas de revisión doble.
- Prueba por idioma: `tests/multilingual-morphosyntax-candidate-analysis.test.mjs` sobre los 120 borradores propios (4 por idioma; todos pending/not-gold).
- No declarar comprensión terminada: análisis completo y revisión humana aún pendientes; aceptación 0/30 y 0/97.
- Plan y estado: [DESARROLLO_REAL_COMPRENSION_LINGUISTICA_30_IDIOMAS.md](DESARROLLO_REAL_COMPRENSION_LINGUISTICA_30_IDIOMAS.md).

## Incremento de comprensión lingüística — 4 de diciembre de 2026

- Prioridad activa: morfología/sintaxis completa; significado contextual; relaciones gramaticales/semánticas; ambigüedad, modismos, pragmática y cultura; validación independiente por hablantes competentes.
- `src/multilingual-morphosyntax-candidate-analysis.ts`: 120 borradores morfosintácticos.
- `src/multilingual-pragmatic-figurative-candidate-analysis.ts`: 240 borradores de actos de habla, registro y figuras; patrones trasladables a otros textos.
- `src/multilingual-contextual-lexical-sense-analysis.ts`: 180 sentidos contextuales y 60 ejemplos polisémicos, con desambiguación candidata y abstención.
- `src/multilingual-lexical-relation-candidate-analysis.ts`: 60 pares de sinonimia aproximada y 60 de antonimia/conversión; ambos miembros deben aparecer antes de emitir un candidato.
- `src/multilingual-comprehension-candidate-pipeline.ts`: orquesta los cuatro analizadores sobre el mismo snapshot, informa módulos omitidos/ejecutados y combina tareas de revisión.
- `tests/multilingual-comprehension-candidate-pipeline.test.mjs`: valida el análisis unificado y la cobertura parcial.
- `tests/integration/runtime-30-unified-comprehension-candidate-pipeline.integration.test.mjs`: puente RUNTIME-30→orquestador; pendiente de integración transversal no cancelada.
- `tests/integration/runtime-30-lexical-relations.integration.test.mjs`: 120 pares semánticos por RUNTIME-30.
- `tests/integration/runtime-30-contextual-lexical-senses.integration.test.mjs`: 90 ejemplos léxicos/polisémicos más 120 pares semánticos en los tests de integración RUNTIME-30; los workflows más recientes se cancelaron por commits simultáneos y aún requieren un run completo.
- CI Área 3 SHA `78b28534`: **2.698/2.698 PASS** (type-check, build y orquestador unificado incluidos).
- Aceptación 0/30 idiomas y 0/97 variantes; no hay inventario idiomático revisado ni validación humana completada.

Documento rector: [DESARROLLO_REAL_COMPRENSION_LINGUISTICA_30_IDIOMAS.md](DESARROLLO_REAL_COMPRENSION_LINGUISTICA_30_IDIOMAS.md).

# Índice operativo — Carpeta 3

- **Transmisión de conocimiento:** `src/narrative-knowledge-transmission.ts` ahora prioriza el checkpoint previo más reciente aunque sea ambiguo; una observación ambigua posterior no puede quedar oculta por una adquisición confirmada más antigua. Regresiones añadidas; ver [bitácora de desarrollo](BITACORA_DE_DESARROLLO.md).

## Coherencia global narrativa — actualización 2026-12-04

- `src/narrative-global-coherence-audit.ts` versión 0.2.0: detecta ciclos en relaciones explícitas `depends-on` con estado `supported`.
- El recorrido y la asignación de aristas son iterativos y `O(V + E)`; la ordenación final de la salida conserva IDs estables. Conserva evidencia literal, excluye enlaces ambiguos y separa ramas acíclicas.
- Un ciclo es un candidato para revisión, no una afirmación automática de incoherencia ni de causalidad. No se infieren vínculos desde el texto.
- CI: [Área 3 #47281861068](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47281861068) y [transversal #47281861041](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47281861041), ambos `success`; 2.587/2.587 pruebas de Área 3 y 23/23 contratos/integración transversal.
- La aceptación gold sigue en 0/30 idiomas y 0/97 variantes.


**Fase 3: COMPRENSIÓN-30.** Desarrollo en paralelo desde ahora; integración y aceptación con datos reales tras RUNTIME-30 y DATA-30.

## Cierre de validación humana

- [Plan operativo de cierre: 30 idiomas / 97 variantes](docs/PLAN_CIERRE_VALIDACION_HUMANA_30_IDIOMAS_97_VARIANTES.md) — doble revisión ciega, adjudicación, derechos, puertas de aceptación y tablero de evidencia. Protocolo preparado; la ejecución humana no se presume.

## Orden de lectura
1. [Mandato operativo](INSTRUCCIONES_IA.md)
2. [Responsabilidad y criterios de aceptación](RESPONSABILIDAD_Y_PLAN_FASE_3_COMPRENSION_30.md)
3. [Arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md)
4. [Contrato DTO desde Área 2](docs/CONTRATO_DTO_NARRATIVO_CARPETA_2_PARA_AREA_3.md)
5. [Mapa de integración de entradas](docs/MAPA_INTEGRACION_ENTRADAS_AREAS_1_2.md)
6. [Auditoría del motor existente](docs/AUDITORIA_DEL_MOTOR_EXISTENTE.md)
7. [Matriz de cobertura por idioma](docs/MATRIZ_COBERTURA_30_IDIOMAS.md)
8. [Evaluación multilingüe gold](docs/EVALUACION_INTERPRETACION_MULTILINGUE_GOLD.md)
9. Revisar analizadores, adaptadores, exports y pruebas por dominio.

## Historial de autorizaciones externas — supersedidas

Los documentos siguientes registran conversaciones y solicitudes anteriores. No conceden permiso para adquirir, almacenar, entrenar o incorporar material externo bajo la política vigente. Consultar exclusivamente [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md) y [AGENTS.md](../AGENTS.md) para el alcance actual.
- [Autorización de uso de corpus externos](docs/AUTORIZACION_USO_CORPUS_EXTERNO_2026-12-02.md)
- [Solicitud de paquetes de corpus a Área 2](docs/SOLICITUD_CORPUS_EXTERNO_A_AREA2_2026-12-02.md)
- [Bitácora de autorización](docs/BITACORA_SESION_2026-12-02_CORPUS_EXTERNO.md)

## Optimizaciones recientes
- [Escáner multilingüe de negación: rendimiento, límites y variantes tipográficas](docs/OPTIMIZACION_ESCANER_NEGACION_MULTILINGUE.md)

- [Optimización de analizadores de formas verbales y modalidad](docs/OPTIMIZACION_ANALIZADORES_VERBAL_MODALIDAD.md)

## Organización de la carpeta
- src/multilingual-* : interpretación/validación multilingüe y evaluación.
- src/*-audit.ts: comprensión y auditoría literaria/narrativa.
- src/*-finding-adapter.ts: adaptación de resultados al formato de hallazgos.
- docs/: especificaciones por dominio, integración y evaluación.
- fixtures/ y tests/: QA sintético, evaluación y pruebas.

## Responsabilidad
Comprender el contenido de los escritos en los 30 idiomas: lenguaje, contexto, referentes, personajes, diálogos, acciones, eventos, relaciones, trama, subtramas, tiempo, causalidad y continuidad. Consumir Área 1 y Área 2; no volver a adquirir fuentes.

## Criterio de cierre
No confundir style-metrics, conteos, fixtures o una auditoría aislada con comprensión completa. COMPRENSIÓN-30 requiere pruebas específicas y resultados integrados por idioma/fenómeno.


### COMPRENSIÓN-30 — composición contextual
- `src/multilingual-document-understanding.ts`: compone evidencia lingüística, eventos, temporalidad, causalidad y diálogo.
- `src/multilingual-project-understanding.ts`: continuidad de personajes entre documentos con IDs upstream.
- `src/multilingual-causal-fragment-bridge.ts`: hipótesis causales trazables sin afirmar causa-efecto.
- `src/narrative-dialogue-speaker-candidates.ts` y `src/narrative-dialogue-reference-context.ts`: hablantes candidatos y contexto pronominal.

### Consenso de identidad interdocumental — instantánea inmutable
- `docs/NARRATIVE_CROSS_DOCUMENT_IDENTITY_QUORUM.md`: las evidencias y colecciones de decisiones se copian/congelan; una mutación posterior de entradas o del consumidor no altera el resultado. No autentica revisores ni sustituye adjudicación editorial.

### COMPRENSIÓN-30 — presupuesto común de revisión de identidad
- `src/narrative-cross-document-identity-review.ts`: auditor de decisiones individuales y agregador de consenso comparten un máximo de 10.000 decisiones por lote; ambos rechazan el exceso antes del procesamiento. Regresión y contrato en `docs/NARRATIVE_CROSS_DOCUMENT_IDENTITY_QUORUM.md`.

## Diálogo contextual en documentos extensos — 2026-12-04

- `src/narrative-dialogue-speaker-candidates.ts` asigna menciones de personajes a spans de oración con índice ordenado y búsqueda binaria, y rechaza segmentos solapados. Mantiene los candidatos de hablante sin confirmar.
- Regresiones: 500 turnos y solapamiento adversarial; contrato y límites en `docs/ASIGNACION_CONTEXTUAL_DIALOGO_ESCALA.md`. CI pendiente hasta completar el workflow asociado.

- CI Área 3 [#47295535156](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47295535156): type-check/build success y **2.605/2.605 pruebas**; incluye las regresiones de 500 turnos y solapamientos.

### COMPRENSIÓN-30 — continuidad de conocimiento indexada (2026-12-04)

- `src/narrative-knowledge-transmission.ts` indexa adquisiciones por grupo de continuidad, conocimiento y timeline; búsqueda binaria para cada transferencia y desempate ordinal estable. Regresión con 1.500 eventos ajenos. Ver `docs/INDICE_ADQUISICIONES_CONTINUIDAD_CONOCIMIENTO.md`. CI pendiente.

- CI Área 3 [#47296657906](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47296657906): type-check/build success y **2.606/2.606 pruebas**, incluye regresión con 1.500 eventos ajenos.

## COMPRENSIÓN-30 — contexto pronominal de acontecimientos a escala (2026-12-04)

- `src/narrative-pronoun-event-context.ts` usa índice de intervalos, búsqueda binaria, mapa de oraciones y conjuntos de entidades enlazadas por evento.
- Regresión con 1.200 oraciones independientes para evitar cruces de contexto entre personajes/eventos. La co-localización no confirma correferencia ni roles. Diseño y límites: `docs/INDICE_INTERVALOS_CONTEXTO_PRONOMINAL_EVENTOS.md`.


### CI — contexto pronominal de acontecimientos

- Área 3 [workflow #47297314102](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47297314102): **SUCCESS**; type-check y build aprobados; suite completa **2.607/2.607 pruebas**, 0 fallos. Incluye la regresión de 1.200 oraciones independientes.
- Esta validación corresponde al commit de implementación y prueba `b0699eee`; las modificaciones documentales posteriores tienen su propia ejecución de CI pendiente.

## COMPRENSIÓN-30 — procedencia en fusión de contexto pronominal (2026-12-04)

- `src/narrative-pronoun-context-fusion.ts` preserva evidencia literal del pronombre y menciones, IDs de eventos y utterances por candidato coincidente y datos de recurrencia documental. No resuelve correferencia. Regresión en `tests/narrative-pronoun-context-fusion.test.mjs`; contrato en `docs/PROCEDENCIA_FUSION_CONTEXTO_PRONOMINAL.md`.

- La primera ejecución de CI (#47298148443) detectó un error de inferencia TypeScript en el mapa de continuidad; se corrigió tipando explícitamente el mapa en el commit `491cec1519fc57420919e0a1541346548bbd46ee`. La validación del commit correctivo queda pendiente de workflow.

## COMPRENSIÓN-30 — indexación de vínculos causales por acontecimiento (2026-12-04)

- `src/narrative-event-consequence-bridge.ts` construye aristas entrantes y salientes con mapas por eventId. Regresión con 1.200 eventos y 1.199 enlaces en `tests/narrative-event-consequence-bridge.test.mjs`. No altera semántica causal; documentación `docs/INDICE_VINCULOS_CAUSALES_POR_EVENTO.md`. CI #47298579891 pendiente.

- CI Área 3 [#47298579891](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47298579891): **SUCCESS**; type-check y build correctos; suite completa **2.608/2.608 pruebas**, 0 fallos. La prueba de grafo causal de 1.200 eventos quedó incluida.

## COMPRENSIÓN-30 — clasificación fiel de cobertura del ledger (2026-12-04)

- El ledger ahora distingue cobertura parcial y no etiqueta marco + una sola familia de anotación como integración completa. Regresiones en `tests/multilingual-document-interpretation-ledger.test.mjs`; diseño `docs/ESTADOS_COBERTURA_LEDGER_PROPOSICIONAL.md`. CI pendiente.

- CI de estados fieles del ledger: #47299149002 SUCCESS; TypeScript y build aprobados, 2.611/2.611 pruebas.

## COMPRENSIÓN-30 — indexación del contexto global de historia (2026-12-04)

- `narrative-storyline-context.ts` construye índices de relaciones temporales/causales e impactos por evento; regresión de escala con 1.400 eventos en `tests/narrative-storyline-context.test.mjs`. Diseño `docs/INDICE_RELACIONES_CONTEXTO_HISTORIA.md`. Workflow Área 2–3 actualizado para mantener deshabilitados pasos de adquisición/exportación de corpus. CI pendiente.

- Validación de indexación narrativa: Área 3 #47299775570 SUCCESS (2.612/2.612); Área 2–3 #47299775569 SUCCESS (builds, suites y 16/16 integración). Adquisición CJK/DATA-110, exportación DATA-149 y auditoría de corpus externo: skipped.


## COMPRENSIÓN-30 — lectura contextual validada (2026-12-04)

- `src/multilingual-document-reading-context.ts`: expedientes por acontecimiento con contexto de oración, referencias, diálogo, coapariciones, tiempo y fragmentos causales candidatos.
- Bloques estructurales delimitados solo por línea vacía/U+2029; saltos simples permanecen dentro del bloque. IDs y evidencia conservados.
- CI Área 3 #47439817460: 2.661/2.661 PASS. Integración Área 2→3 #47439817511: 1.235/1.235 Área 2, 2.661/2.661 Área 3 y 16/16 E2E.
- Transversal #47439817538 en ejecución al corte; no declarar completa. La aceptación lingüística sigue 0/30 y 0/97.
- Especificación: [lectura contextual por acontecimiento](docs/LECTURA_CONTEXTUAL_POR_ACONTECIMIENTO_0.1.0.md).


## COMPRENSIÓN-30 — aislamiento de turnos en lectura contextual (2026-12-04)

- Corrección funcional en `src/multilingual-document-reading-context.ts`: los candidatos de hablante ahora deben coincidir simultáneamente con el verbo de habla y la cita anclados por el acontecimiento; se evita copiar a cada expediente todos los hablantes candidatos de la oración.
- Regresión en `tests/multilingual-document-reading-context.test.mjs`: dos turnos de diálogo dentro de una misma oración, con expedientes separados y comprobación de anclaje doble.
- Commits: `09e777c79945fd870a4cb93bf21f01ada26f3e4e` (código), `4aafe7f4cd69bcb001f7295822c99785671891d7` (prueba).
- CI pendiente de consulta; esta mejora no cambia el estado de aceptación gold ni equivale a revisión humana.
- Siguiente: validar CI, añadir casos de discurso indirecto/incisos/citas anidadas y verificar propagación a continuidad y arcos de personajes.

### Validación y corrección del aislamiento de turnos (2026-12-04)

- La primera CI Área 3 #47456791109 detectó parámetros implícitos any en el nuevo filtro de anclaje; se corrigieron mediante tipos explícitos NarrativeSignal y TextEvidence (sin relajar TypeScript estricto).
- Commit correctivo: cee2873ffddb52dea836e06c043249e877cec1ea. La CI de ese commit aún debe confirmarse; la ejecución anterior no llegó a build ni tests.
- Próximo paso: validar completamente el commit correctivo y resolver cualquier fallo antes de considerar cerrado este incremento.

### COMPRENSIÓN-30 — trazabilidad de citas sin hablante (2026-12-04)

- Nuevo indicador `eventsWithUnattributedQuotedDialogue` y señal `quoted-dialogue-speaker-unresolved` en los expedientes cuando una cita no tiene candidato de hablante con evidencia coincidente.
- Implementación: `55a242548cd186094caf74ca59c9b1b36d062b61`; regresión: `dbe5481b49d4bfa3fe97e9433956848f3dedc929`.
- Estado: incremento implementado; validación CI pendiente. No equivale a atribución confirmada ni a aceptación lingüística.

### COMPRENSIÓN-30 — aislamiento de citas por acontecimiento

- Los expedientes ahora filtran las citas de la oración usando las señales de diálogo específicas de cada acontecimiento, evitando fuga de turnos y alertas falsas de atribución.
- Regresión de dos turnos: cada expediente conserva su cita correspondiente y no hereda la cita del otro turno. Código `93f60e197511e1bbc767dba52e33c1e2d349f652`; prueba `5846c89b5e9198e96a02c73087baab9efba25da2`.
- CI pendiente; no declarar integración completa hasta validar el nuevo commit.

## COMPRENSIÓN-30 — atribución heurística de hablantes por turno (2026-12-04)

- narrative-dialogue-speaker-candidates.ts agrupa combinaciones por cita y prioriza la combinación compatible de menor distancia textual; empates de atribución permanecen ambiguos y ninguna atribución se confirma automáticamente.
- Regresiones: dos turnos distintos en una oración (Ana/Hola, Luis/Adiós) y empate entre dos atribuciones para una misma cita.
- Commits: e99c859e54b8d12eca451632c3ff522eb9612181, 5162362c1f34950ba4424f3ba0c712f8ca1ad2b0, bfbe0bdbf2c8a4ad1249ba8dfe7c57a84f13fbae. CI de este incremento pendiente.
- Integración 2→3 #47457882853: build independiente 2/3, suite 3 e integración 2→3 aprobados; suite 2 falló y requiere diagnóstico. No se declara el workflow global verde.
- Bitácora: BITACORA_DE_DESARROLLO.md.
### CI — atribución de hablantes por turno

- Área 3 workflow #47458230075: SUCCESS; type-check/build aprobados; 2.711/2.711 tests PASS.
- Valida la selección heurística por cita y la conservación de empates ambiguos. Atribuciones permanecen not-confirmed.
- Bitácora: BITACORA_DE_DESARROLLO.md.
## COMPRENSIÓN-30 — integridad de antecedentes pronominales

- compareDialogueSpeakerWithPronounCandidates ahora comprueba cardinalidad/estado, IDs únicos, tipo character, forma literal, evidencia exacta, orden antecedente-pronombre y distancia UTF-16 antes del cruce con hablantes.
- Regresiones para estados inconsistentes y evidencia manipulada. Commits cbad0357a25909261056c5bf14f056e26f9ca9dc y 064ae992a9f002b24d9ac098003a5421e0188ec2; CI pendiente.
- Bitácora: BITACORA_DE_DESARROLLO.md.
### Estado de validación — antecedentes pronominales

- Primera ejecución: TypeScript PASS; 2.709/2.713 tests PASS; cuatro fallos fueron incompatibilidades de fixtures con la nueva validación (distancia UTF-16/span y unresolved válido), no errores del compilador.
- Fixtures corregidos en b7ded365a1891d0c215d08cacca851f02bf7d3e3 y 986ce1fc98de221361dba8ea3e34dc1258717cf8.
- CI nueva #47458839475, #47458845124 y #47458845101 pendiente. Bitácora: BITACORA_DE_DESARROLLO.md.
### Corrección de falsas coincidencias en pronombres unresolved

- Las referencias unresolved sin antecedentes candidatos ya no se comparan con candidatos de hablante; quedan unmatched, sin atribución. Se conserva el span literal exacto del pronombre fuera de cita.
- Código 4504c6af2790ff76bac784e063106a366e4eac00; prueba 03b43ea8cf74bb4aeb3c8640970db96b80e0597c. CI #47458977496 pendiente. Bitácora: BITACORA_DE_DESARROLLO.md.
### CI aprobada — referencias pronominales y diálogo contextual

- Área 3 #47459014474: SUCCESS (type-check, build y suite completa).
- Integración Área 2→3 #47459014560: SUCCESS (builds 2/3, suite Área 2, auditorías permitidas, suite Área 3 e integración real 2→3). DATA-101/DATA-110, DATA-149 y auditoría de corpus externo quedaron skipped por política.
- Incluye la exclusión de referencias unresolved sin antecedentes en el cruce con hablantes y la corrección del control DATA-30 para hyparquet de desarrollo. Ver BITACORA_DE_DESARROLLO.md.

## COMPRENSIÓN-30 — integridad de procedencia en fusión pronominal (2026-12-04)

- `src/narrative-pronoun-context-fusion.ts` rechaza candidatos de continuidad con `entityId` duplicado o no canónico antes de indexarlos; evita que `Map` sobrescriba evidencia silenciosamente.
- Regresiones en `tests/narrative-pronoun-context-fusion.test.mjs` para ambos casos.
- Contrato y límites: `docs/PROCEDENCIA_FUSION_CONTEXTO_PRONOMINAL.md`.
- Commits: `3eff82b067c9533fa43767b8af5d51cf4f5a5269`, `a4ceb9cbea967388589eaba6e730a9fe858d3370`. CI pendiente.


## COMPRENSIÓN-30 — reducción de falsos positivos en coincidencias morfológicas (2026-12-05)

- Matchers léxico y pragmático/figurativo: los idiomas con morfemas adjuntos admiten coincidencias con límite en al menos uno de los lados, pero ya no aceptan subcadenas completamente internas a otra palabra. Los idiomas no segmentados conservan su tratamiento específico.
- Caso real de regresión: el marcador indonesio `Ya` coincidía también dentro de `saya`; el matcher corregido debe conservar solo el marcador independiente.
- Código: `3d7c8a53e809985c8ac64c049db375a86563a705`, `1b8553279a82fe0b2d0062845c6ab85b0005197d`. Prueba de límites actualizada: `4d63fe1e573d37c64e726ed3307166d1f42d6b7d`.
- La CI Área 3 había aprobado antes de esta última tanda; la validación de estos nuevos cambios está pendiente. No equivale a validación nativa de 30 idiomas. Bitácora: `BITACORA_DE_DESARROLLO.md`.


### Refinamiento del matcher: formas cortas y marcadores pragmáticos

- La integración mostró que permitir un único límite lateral aún confundía el marcador indonesio `Ya` con el final de `saya`. Se restringió el matcher pragmático/figurativo a expresiones completas (salvo idiomas no segmentados) y el matcher léxico exige longitud mínima de tres puntos de código para la heurística morfológica lateral.
- Regresión explícita en integración: la entrada indonesia debe generar una sola coincidencia, con evidencia exacta `Ya`.
- Commits: `8eade1284d80b1a8ad17378b95a02d51b1f2de18`, `47cec46ac6ba82106f65fc237b8ac1b40ac59dd3`, `e23af85ee29fdf50d43a24c0b59d6aa39971758d`. Validación pendiente. Bitácora: `BITACORA_DE_DESARROLLO.md`.


- La regresión del marcador indonesio ahora verifica el ID de entrada y offsets UTF-16 exactos `[0,2)` para `Ya`, descartando la coincidencia interna de `saya`. Test: commit `d5146d7cc90e13a601b1cf41754b727820c18778`.
- En la CI transversal anterior, las suites unitarias de las áreas 1/2/3 pasaron; la integración real falló por este caso. Los cambios correctivos posteriores aún esperan CI. Bitácora: `BITACORA_DE_DESARROLLO.md`.


### COMPRENSIÓN-30 — indexación de afirmaciones indirectas de referencia

- Los claims de cadenas de referencia se indexan una vez por documento/revisión a partir del extremo coincidente. Cada dossier evita recorrer claims de otros documentos y mantiene validación exacta de evidencia.
- Regresión sintética: 300 acontecimientos/300 claims, una asignación local por dossier, sin promoción de `not-confirmed`. Commits `bdfd079310c89b3d4d81c975e95144abb38e19bd` y `fe9c000f993eabb05e6a56a6d4796ad46202137b`. CI pendiente.


### COMPRENSIÓN-30 — indexación de conocimiento previo por personaje/línea temporal

- Nuevo índice compuesto documento+revisión+personaje+línea temporal para recuperar conocimiento/memoria anterior a decisiones sin filtrar todas las observaciones del documento.
- El límite temporal estricto se mantiene y los estados ambiguos/empates siguen marcados para revisión.
- Regresión sintética: 1.200 observaciones; una decisión recibe solo sus 50 observaciones anteriores correspondientes. Commits `4c6f44f92385e5b6f76fe1cbf6c847208ef270e0` y `4a79cad5374894eb2301e1db3df678bd40e6c1ed`. CI pendiente.

## COMPRENSIÓN-30 — indexación de diálogo previo por participante (2026-12-04)

- `narrative-event-interpretation-synthesis.ts` añade un índice compuesto por acontecimiento, timeline y participante para recuperar el diálogo anterior de una decisión sin recorrer todos los turnos candidatos del acontecimiento para cada personaje.
- Se conserva la validación exacta de proyecto, documento, revisión, span anterior, timeline y participación como hablante o destinatario. Los turnos ambiguos siguen en `review-required`; no se infiere influencia causal ni comprensión.
- Regresión sintética con 1.200 turnos irrelevantes, un turno pertinente y otro del timeline alternativo; el expediente debe conservar exclusivamente el turno pertinente.
- Código y prueba incorporados en esta tanda. Validación de build, TypeScript y suites pendiente de CI sobre el HEAD resultante.
- Secuencia de commits de esta tanda: `4e91f0c` (índice), `99d3fe9` (regresión), `9a16d8c`/`d884eed` (documentación), `81f2227` (separador compuesto correcto) y `d981664` (turnos de diálogo con tipos válidos en la prueba).
- Próximo paso: enlazar diálogo con adquisición explícita de conocimiento solo cuando exista evidencia de transmisión y recepción anotada; mantener separados el acto de comunicar, el conocimiento adquirido y la decisión posterior.


## COMPRENSIÓN-30 — proyección de transmisión explícita

La síntesis puede enlazar un turno con una adquisición posterior solo mediante procedencia declarada (`sourceEventId` + `sourceRelation: transmitted`), destinatario y ámbito documental/temporal coincidentes, y evidencia posterior al turno. El resultado no prueba comprensión ni causalidad. La regresión cubre origen discordante, ambigüedad y timeline distinto. CI pendiente.

- Ajuste final: el contador agregado `explicitDialogueKnowledgeTransferLinks` quedó declarado en el tipo público y las transferencias ambiguas generan `dialogue-knowledge-transfer-review-required`; commit `eba7470`.


## COMPRENSIÓN-30 — transferencia entre acontecimientos y precedencia estricta (2026-12-04)

- La búsqueda de diálogos transmisores ya no exige que el turno y la decisión compartan el mismo eventId: indexa por documento/revisión, timeline y participante, y exige que el sourceEventId de la adquisición esté entre los candidatos del turno.
- La adquisición debe quedar estrictamente entre el diálogo y la decisión: el span de adquisición termina antes o al inicio del span de decisión (evidence.end <= decision.evidence.start) y su chronologyOrder es menor que el de la decisión.
- Nueva regresión: e-disclosure y e-decision son acontecimientos distintos; una adquisición posterior a la decisión queda excluida.
- El alcance continúa limitado al mismo documento/revisión. El contrato de obra no declara orden editorial entre documentos, por lo que no se inventa una secuencia entre capítulos/documentos.
- Commits de esta tanda: c547124 (índice entre eventos), 7c3310f (regresión), 90797ea (precedencia estricta) y 0e1752d (ajuste de evidencia de prueba). CI aún no ejecutado sobre el HEAD actualizado.

- Ajustes finales de la regresión: el inventario del documento ahora declara ambos eventos de la secuencia y el fixture aísla el grafo temporal/causal; commits 3e21d1a y 4a15055. Sin ejecución local ni CI, permanece pendiente la validación de tipos y suites.


## COMPRENSIÓN-30 — decisión ambigua y transferencia de conocimiento (2026-12-04)

- Ajusté la síntesis para que `dialogueKnowledgeTransferContext` solo se calcule cuando la anotación de decisión tiene `status: supported`. Una decisión ambigua ya no recibe una etiqueta de transferencia explícita aunque el turno y la adquisición tengan procedencia válida.
- Añadí una regresión sintética que reutiliza la secuencia entre acontecimientos y cambia únicamente el estado de la decisión a ambiguo; el resultado esperado es un contexto de transferencia vacío.
- Commits: dc51d0b (guard de decisión respaldada) y ce6d7d4 (regresión negativa). La validación automatizada del HEAD continúa pendiente; no afirmar que la prueba pasó hasta ejecutar CI.


## COMPRENSIÓN-30 — aislamiento por identidad acotada del personaje (2026-12-04)

- Corregí los índices de conocimiento previo y transmisión: ahora se agrupan y consultan mediante `scopedCharacterId` (documento@revisión::personaje), no solo mediante `sourceCharacterId`.
- La transferencia diálogo→conocimiento verifica que el destinatario coincida con la identidad acotada del documento/revisión de la evidencia. Esto evita mezclar registros del mismo identificador nominal cuando pertenecen a otra identidad acotada.
- Actualicé los fixtures para incluir la identidad acotada y añadí un registro deliberadamente discordante (`chapter-1@1::ana-alias`) que no debe contaminar el contexto de Ana.
- Commits: aa09536 (índices y filtros), b2088ef (fixtures) y 32f0c78 (regresión de identidad discordante). Build, tipos y pruebas siguen pendientes de ejecución automatizada.


## COMPRENSIÓN-30 — trazabilidad de procedencia del conocimiento previo (2026-12-04)

- La proyección `precedingKnowledgeContext` ahora conserva la identidad acotada (`scopedCharacterId`), el grupo de continuidad y los metadatos de procedencia disponibles (`sourceId`, `sourceRelation`, `sourceEventId`, `sourceChain`). Antes se descartaban al construir el dossier del acontecimiento.
- Esto permite que las etapas posteriores de interpretación distingan conocimiento transmitido, corroborado, contradicho o de origen desconocido, y que puedan rastrear la cadena declarada sin inferir que el personaje comprendió, aceptó o creyó el contenido.
- Extendí la prueba sintética de contexto previo para comprobar que la procedencia llega intacta al dossier.
- Commits: 596ac39 (proyección y tipos) y 66a2db1 (regresión de procedencia). Ejecución de pruebas, build y chequeo TypeScript siguen pendientes.


## COMPRENSIÓN-30 — contradicción declarada y conocimiento anterior

La síntesis de arcos de personaje expone `declaredContradictionStatus` para observaciones previas de decisiones. Solo marca `declared-against-prior-observation` cuando `sourceRelation` es `contradicted` y existe al menos una observación anterior del mismo `itemId`, personaje acotado, documento/revisión y timeline con estado `supported` y secuencia `ordered`. Los IDs anteriores se conservan en `relatedPriorEntryIds`. Sin base anterior fiable, la señal queda `review-required`. Esta relación no resuelve la verdad del contenido ni prueba creencias, comprensión, aceptación o cambio mental del personaje. Prueba añadida; validación CI pendiente.


### COMPRENSIÓN-30 — regresión de contradicción ambigua

La prueba del contexto previo cubre ahora tanto una contradicción declarada con antecedente fiable del mismo `itemId` como una contradicción ambigua sin antecedente fiable. En el segundo caso se exige `review-required` y una lista vacía de antecedentes relacionados. Commit `91a09a5`; validación automatizada pendiente.


### COMPRENSIÓN-30 — índice de contradicciones por dominio e item

Los antecedentes de una contradicción declarada se recuperan mediante índice compuesto por documento/revisión, identidad acotada, timeline, dominio e `itemId`. Esto evita recorrer todas las observaciones previas para cada entrada contradictoria y evita mezclar memoria con conocimiento solo porque comparten `itemId`. La regresión verifica el aislamiento entre dominios y el caso ambiguo sin antecedente fiable. Commits `ae034f0` y `25d13a2`; CI pendiente.


### COMPRENSIÓN-30 — múltiples antecedentes y empates

La regresión de contradicciones cubre varios antecedentes fiables del mismo `itemId` y excluye una observación con el mismo `chronologyOrder` que la contradicción. Así se preserva la precedencia estricta y se evita interpretar un empate como antecedente. Commit `78cbdb2`; validación automatizada pendiente.


### COMPRENSIÓN-30 — contexto previo entre documentos

La síntesis puede recuperar conocimiento de documentos editoriales anteriores mediante `continuityGroupId + timelineId`, únicamente cuando las entradas del personaje en el documento de la decisión declaran `continuityStatus: reviewed-continuity`. Se compara `documentOrder` entre documentos y `chronologyOrder` solo dentro del mismo documento/revisión. Las entradas sin estado de continuidad revisada o con conflicto permanecen locales. Regresión interdocumental incorporada; validación automatizada pendiente.


Guard adicional: para una contradicción, el filtro de antecedentes mantiene dominio e `itemId` en ambas ramas (mismo documento o documento anterior). La continuidad interdocumental debe estar revisada tanto en la observación como en el antecedente; hay regresión negativa para identidad conflictiva. Commits `b0b6589`, `5e2be5f`, `2eff00a`; validación automatizada pendiente.

La proyección del contexto previo conserva `continuityStatus` para trazabilidad del vínculo interdocumental; regresión añadida. Commits `2db5e73` y `cd05e3f`.


### COMPRENSIÓN-30 — precedencia completa del diálogo respecto de decisiones

El contexto de diálogo previo exige que el span de la intervención termine en o antes del inicio de la evidencia de la decisión (utteranceEvidence.end <= decision.evidence.start). Un turno que comienza antes pero se solapa con la decisión no se proyecta como antecedente. Los turnos ambiguos que sí son temporalmente anteriores se conservan como review-required; no se promueven a evidencia respaldada. Regresión sintética añadida; pruebas/build/type-check y CI sobre el HEAD actualizado siguen pendientes.


### COMPRENSIÓN-30 — aislamiento del contexto dialogal

La prueba de síntesis narrativa incluye turnos señuelo de otra revisión y de otro proyecto, aunque compartan documento lógico, timeline y participante. No deben incorporarse al contexto dialogal de una decisión. Se mantiene la comprobación de diálogo ambiguo y solapamiento temporal. Commit `69e99b6`; suite pendiente de ejecución.


### Aislamiento del índice dialogal por proyecto

El índice de contexto previo usa la clave compuesta `projectId + documentId + revision + timelineId + participantId`. El filtro de salida conserva además las comprobaciones de proyecto, documento, revisión, participante y precedencia completa del span. La regresión cubre proyectos y revisiones ajenos; validación automatizada del HEAD pendiente.


### Clave de aislamiento para contexto dialogal y transferencia de conocimiento

Los dos consumidores del índice dialogal (`precedingDialogueContext` y `dialogueKnowledgeTransferContext`) deben consultar con la misma clave: proyecto, documento, revisión, timeline y personaje. Las regresiones cubren turnos ajenos de otro proyecto y otra revisión; se mantienen además las condiciones de precedencia, transmisión explícita y evidencia compatible. Validación automatizada pendiente.


### COMPRENSIÓN-30 — anotaciones causales múltiples por par de eventos

La síntesis conserva todas las anotaciones causales paralelas y sus evidencias. La agregación no oculta una relación ambigua detrás de otra respaldada: el par solo se informa como respaldado cuando todos sus enlaces lo están. Regresión sintética añadida; CI pendiente. Commits `7d4da5a`, `f8a5d75`, `46647d0`.


COMPRENSIÓN-30 valida unicidad de `characterId` en dossiers y de `annotationId` dentro de cada personaje; evita que un índice Map oculte anotaciones duplicadas y distorsione los enlaces de decisiones/consecuencias. Regresiones sintéticas añadidas; commits `08378d4` y `6128931`; CI pendiente.


COMPRENSIÓN-30 verifica que referencias de acontecimientos en turnos de diálogo y grupos de perspectiva pertenezcan al contexto de obra, y rechaza `utteranceId` duplicados antes de construir el índice. Así evita perder contexto o asociar evidencia a eventos inexistentes. Regresiones sintéticas añadidas; commits `00944fd` y `cda0262`; CI pendiente.


La síntesis COMPRENSIÓN-30 valida la integridad referencial del grafo de acontecimientos: relaciones temporales, candidatos de referencia temporal, vínculos causales e impactos deben apuntar a eventos existentes. Los IDs de aristas e impactos deben ser únicos. Regresiones sintéticas añadidas; commits `1fa2ec1`, `524656f`; CI pendiente.


La síntesis de COMPRENSIÓN-30 exige coincidencia literal del fragmento citado con el texto del acontecimiento antes de adjuntar observaciones de conocimiento o afirmaciones de cadenas referenciales. La coincidencia de offsets por sí sola no basta. Regresión sintética para texto desfasado añadida; commits `c2588bc`, `80dc232`; CI pendiente.


COMPRENSIÓN-30: la recuperación de conocimiento histórico entre capítulos exige continuidad revisada e identidad `sourceCharacterId` estable. Reutilizar un `continuityGroupId` no permite transferir conocimientos entre personajes. La detección de contradicciones aplica el mismo aislamiento. Regresión sintética incorporada; commits `e4a135c`, `27c471d`; CI pendiente.


COMPRENSIÓN-30 incorpora estado temporal del ítem al momento de una decisión. La síntesis identifica la última observación previa por personaje/dominio/ítem/timeline y registra si fue olvidado, rechazado, corregido, observado o requiere revisión. Empates y evidencia ambigua no se fuerzan a una conclusión. Cada estado apunta a `itemStateEvidenceEntryId`. Commits `8e7d47a`, `4add8b0`, `9154af3`, `9a5a6ab`; CI pendiente.


COMPRENSIÓN-30: la síntesis ahora separa estado del ítem (`observed`/`forgotten`/`rejected`/`corrected`) de su naturaleza epistemológica (`fact`/`rumor`/`suspicion`/`deception`/`unknown`). Evidencia ambigua o no clasificada requiere revisión. `questioned` no se eleva a conocimiento adquirido. Commits `7c42ac0`, `78ce1ec`; CI pendiente.
