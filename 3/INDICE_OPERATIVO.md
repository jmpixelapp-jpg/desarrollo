## COMPRENSIÓN-30 — índice de evidencia para checkpoints epistemológicos (2026-12-05)

- `narrative-event-epistemic-bridge.ts` crea un índice exacto de evidencia → IDs de entrada. El fallback de checkpoints sin ID resuelve ambos extremos mediante mapa en vez de recorrer todas las entradas repetidamente.
- Regresión sintética con 1.500 entradas y 1.500 checkpoints no enlazados; mantiene la abstención y el conteo de no emparejados.
- Contrato, complejidad y límites: [índice de evidencia de checkpoints](docs/INDICE_EVIDENCIA_CHECKPOINTS_EPISTEMICOS.md).
- Commits: `a34b895` (implementación), `e6790d7` (regresión), `1dee7b0` (documentación). CI pendiente de ejecución.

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

- [Auditoría técnica y de permisos](docs/AUDITORIA_CONTINUIDAD_TECNICA_Y_PERMISOS_2026-12-04.md): registro histórico de la interpretación reference-only que fue corregida el 2026-12-06. Sus conclusiones sobre prohibición general de corpus externos en Área 3 están supersedidas; conservarlo solo para trazabilidad.

## Política operativa vigente para material externo — adenda 2026-12-12

Consultar [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md) y [POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md](docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md): en COMPRENSIÓN-30 solo se permite consultar referencias externas lícitas para desarrollar componentes originales. No se permite descargar, importar, copiar, almacenar ni procesar contenido externo como corpus, ni usarlo en fixtures, datasets, calibración, evaluación o entrenamiento. Los pipelines externos permanecen deshabilitados hasta revisión explícita y documentada del propietario. Las autorizaciones anteriores y admisiones históricas quedan supersedidas para operaciones de Área 3; se conserva la cuarentena específica de 29 archivos históricos.

## Auditoría documental y política de corpus externos — 2026-12-06

- [Auditoría de reconciliación documental](docs/AUDITORIA_RECONCILIACION_DOCUMENTAL_PERMISOS_2026-12-06.md): cambios aplicados, autoridad vigente, documentos revisados y alcance pendiente. El inventario del repositorio al corte es de 347 archivos Markdown; la revisión sigue siendo focalizada y no certifica todavía los 347 archivos.
- Política operativa: [uso de corpus externos en COMPRENSIÓN-30](docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md).

## Continuidad entre conversaciones y registro maestro

- [Registro maestro de continuidad y referencias externas](docs/REGISTRO_CONTINUIDAD_Y_REFERENCIAS_EXTERNAS.md): registro histórico de autorizaciones y referencias; aplicar siempre la adenda operativa 2026-12-12, que prevalece y deshabilita el uso de texto externo como datos de Área 3.

## Corpus humano de terceros — cuarentena histórica

- [README de cuarentena](corpus/human/README.md): 29 archivos históricos específicos de esta ruta permanecen bloqueados para lectura/procesamiento/uso. Esta restricción no se extiende a corpus externos nuevos admitidos bajo la política vigente.
- [Manifiesto histórico](corpus/human/manifest.json): conserva 29 registros de procedencia, todos `quarantined-historical-not-for-use`; utilizable para trazabilidad solamente.
- [Autorización anterior supersedida](corpus/human/AUTORIZACION_PERMANENTE_FUENTES_PUBLICAS.md): no ejecutable ni vigente.
- Los scripts `audit-public-domain-human-corpus.mjs` y `analyze-public-domain-human-corpus.mjs` y sus comandos npm siguen bloqueados para el lote histórico en cuarentena.
- Las pruebas `public-domain-human-corpus*.test.mjs` se omiten en el test global porque procesarían el lote histórico en cuarentena. Esta exclusión no impide crear nuevas pruebas separadas con corpus externos cuya admisión individual esté documentada.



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

## Política vigente de corpus externos — COMPRENSIÓN-30

La autorización del propietario para utilizar corpus externos como datos de desarrollo, entrenamiento, calibración, regresión y evaluación está vigente, sujeta a la licencia y derechos de cada fuente. Consultar primero:
- [Política operativa vigente](docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md)
- [Autorización del propietario reafirmada](docs/AUTORIZACION_USO_CORPUS_EXTERNO_2026-12-02.md)
- [Política de desarrollo propio sin software de terceros](docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md)
- [Registro de fuentes candidatas](docs/REGISTRO_FUENTES_CORPUS_30_IDIOMAS.md)

La adquisición primaria sigue correspondiendo a Área 2. Los documentos y registros de 2026-12-02 se conservan como historial de la autorización, no como permisos por fuente. La política específica de Área 3 prevalece sobre las notas históricas reference-only; no libera automáticamente los 29 archivos en cuarentena.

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

## COMPRENSIÓN-30 — coincidencias pragmáticas por oración y evidencia contextual

- Commit `1101bda609d5508087dc54f6b334ec34ec1a5643`: prioriza marcadores con límites de token observados dentro de la misma oración y evita falsos positivos de subcadena (ejemplo indonesio `Ya` dentro de `saya`).
- Prueba contextual: el límite de token se calcula desde el span realmente hallado; para hindi, una frase completa puede tener límites observables aunque se permita búsqueda flexible.
- Área 3 #47464515305: **2.718/2.718 PASS**; repetición en HEAD documental #47464659145: **2.718/2.718 PASS**.
- Área 2→3 #47464515329: SUCCESS; suites y pruebas reales productor-consumidor aprobadas.
- LitBank/StorySparkQA permanecen en cuarentena como fuentes concretas; esta entrega no las utilizó. Otras fuentes externas admitidas pueden usarse conforme a PROJECT_PERMISSIONS y a la revisión de derechos por release.
- La validación por hablantes/gold de 30 bases y 97 variantes continúa pendiente; los borradores no son recursos aprobados de producto.

## COMPRENSIÓN-30 — aislamiento epistemológico ante conflictos de identidad (2026-12-05)

- Corrección funcional en `src/narrative-knowledge-transmission.ts`: la búsqueda de adquisiciones previas ya no agrupa personajes de un mismo grupo cuando su estado es `identity-conflict` o `unlinked`. En esos casos exige coincidencia de identidad documental acotada; solo `reviewed-continuity` permite reutilizar conocimiento previo entre documentos.
- Regresiones en `tests/narrative-knowledge-transmission.test.mjs`: (1) impide atribuir al emisor una adquisición de otra encarnación documental con identidad en conflicto; (2) conserva una adquisición previa dentro de la misma identidad documental exacta.
- Commits: `190d4ad8819bdbabb5247eb674ef8c89b46e12cd` (implementación), `5b876d243f847ea8db3867eb1871147bae466953` (pruebas).
- **Validación pendiente:** no se declara typecheck, build ni CI aprobados hasta que GitHub Actions ejecute el HEAD con ambos commits.
- Alcance: corrige una falsa transferencia de conocimiento por identidad no adjudicada; no interpreta por sí solo el diálogo ni demuestra comprensión humana o cobertura lingüística gold.

### Verificación de COMPRENSIÓN-30 — 5 de diciembre de 2026

- El cambio de aislamiento de transferencias epistemológicas por identidad en conflicto pasó el workflow independiente de Área 3: [CI #47479062799](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47479062799), commit probado `f7e785e78e55ac6978dbd009e754d6ed3947b71a`: type-check, build y suite automática `success`.
- Esta validación cubre el código de COMPRENSIÓN-30 de ese HEAD; la integración transversal de cambios posteriores sigue ejecutándose y no se declara aprobada todavía.


## COMPRENSIÓN-30 — límite de cadenas de transmisión de conocimiento (2026-12-05)

- `src/character-knowledge-audit.ts` exporta `MAX_CHARACTER_KNOWLEDGE_SOURCE_CHAIN_LENGTH = 32` y rechaza cadenas declaradas mayores con `RangeError`; no las trunca.
- Se mantiene la validación de mínimo de dos fuentes, fuente inmediata coincidente, IDs válidos y ausencia de ciclos.
- Regresión añadida para una cadena de 33 fuentes; especificación: `docs/CHARACTER_KNOWLEDGE_SOURCE_CHAIN_LIMIT.md`.
- Commits: `488b6506` (implementación), `6ee01035` (prueba), `b0f684a5` (documentación).
- CI del nuevo HEAD pendiente de observación; no se declara validado hasta ver type-check, build y suite.
- La cadena es procedencia declarada, no prueba de transmisión ni de verdad. Solo se usan datos sintéticos propios.


### Optimización del cotejo de cronología de fuentes — 5 de diciembre de 2026

- `character-knowledge-audit.ts` precalcula la primera adquisición por grupo de emisor/conocimiento/línea temporal y consulta un mapa durante el cotejo de receptores, eliminando filtros repetidos del historial.
- Se añadió regresión para adquisiciones futuras empatadas del emisor; deben seguir generando el hallazgo cuando el receptor adquirió antes.
- Commits: `962ec3ec` (optimización inicial), `36663119` (conservación exacta del comportamiento en empates futuros), `9151f6c8` (regresión).
- Validación CI del HEAD `9151f6c8` pendiente; no se afirma PASS hasta completar los workflows.

## COMPRENSIÓN-30 — índice de contención diálogo–acontecimiento (2026-12-05)

- `narrative-event-dialogue-bridge.ts` deja de recorrer todos los acontecimientos por cada turno. Agrupa spans por documento/revisión, ordena por inicio y precalcula máximos de fin; cada turno usa búsqueda binaria y poda de spans que no pueden contenerlo.
- Se conserva la regla semántica: solo contiene si el acontecimiento cubre el span completo del turno en el mismo documento y revisión; coincidencias múltiples siguen ambiguas y no se infieren causalidad, comprensión del destinatario ni identidad del hablante.
- Regresión sintética de 1.200 documentos/acontecimientos/turnos con coincidencia individual; no incorpora corpus externo.
- Commits: implementación `b7aff87e`, prueba `75e097c4`. Validación CI del HEAD posterior pendiente; no declarar aprobado hasta completar los workflows.

## COMPRENSIÓN-30 — normalización estricta de identidades conversacionales (2026-12-05)

- `character-dialogue-audit.ts` ahora rechaza identificadores con espacios exteriores en utteranceId, speakerId, recipientId, timelineId, informationId y linkedQuestionId. Evita que referencias visualmente equivalentes se traten como IDs diferentes en los enlaces pregunta–respuesta y en el seguimiento de información.
- Se añadió una regresión que cubre las seis clases de identificador. No se normalizan silenciosamente IDs ni se reescribe evidencia de origen.
- Commits: `6aa570e9` (implementación), `7dbe6d6d` (regresión). CI del nuevo HEAD pendiente.

## Reorganización documental — segunda tanda (2026-12-06)

- Punto de entrada reorganizado: [README de COMPRENSIÓN-30](README.md). Consolida las siete capacidades, autoridad, permisos, estado y responsabilidades; las cifras de CI se tratan como registros fechados.
- Alcance de cuarentena aclarado: [README del corpus histórico](corpus/human/README.md). La restricción de pruebas afecta al lote histórico de 29 archivos, no a corpus externos nuevos admitidos individualmente.
- Cambios y límites de auditoría: [auditoría de reconciliación documental](docs/AUDITORIA_RECONCILIACION_DOCUMENTAL_PERMISOS_2026-12-06.md).
- Enlaces relativos comprobados en los tres documentos modificados: 21 revisados, 0 destinos inexistentes.
- El inventario actual contiene **347 archivos Markdown** bajo 3/. La revisión global de contenido y enlaces sigue abierta; esta tanda no certifica los 347 archivos.

## Cuarta tanda de reconciliación documental (2026-12-06)

- Se corrigieron dos afirmaciones históricas que podían leerse como política vigente: el motivo atribuido a pasos de adquisición `skipped` en [estado de fase](ESTADO_FASE_3_INTERPRETACION_30_IDIOMAS.md) y la antigua interpretación del alcance de `PROJECT_PERMISSIONS.md` en la [bitácora](BITACORA_DE_DESARROLLO.md).
- Se conservan los resultados reales de esas ejecuciones; se sustituye únicamente la interpretación normativa obsoleta.
- Se registró la revisión de documentos de desarrollo propio, corpus originales, corpus humano y solicitud a Área 2 en la [auditoría de reconciliación](docs/AUDITORIA_RECONCILIACION_DOCUMENTAL_PERMISOS_2026-12-06.md).

## Quinta tanda de reconciliación (2026-12-06)

- Se corrigió el alcance demasiado estrecho de datos externos en el [plan de adquisición de datos reales](docs/PLAN_ADQUISICION_DATOS_REALES_30_IDIOMAS.md).
- Se convirtió el sprint de 48 horas en registro histórico con precedencia explícita de desarrollo simultáneo y política actual: [SPRINT_ENTREGA_48_HORAS.md](SPRINT_ENTREGA_48_HORAS.md).
- Detalle y commits en la [auditoría de reconciliación](docs/AUDITORIA_RECONCILIACION_DOCUMENTAL_PERMISOS_2026-12-06.md).

## Sexta tanda de reconciliación (2026-12-06)

- Se alineó el [plan de trabajo](PLAN_DE_TRABAJO.md): Fase B se desarrolla en paralelo; Puerta A controla aceptación e integración dependiente, no el inicio del desarrollo.
- Se corrigió el [registro de fuentes](docs/REGISTRO_FUENTES_CORPUS_30_IDIOMAS.md): la elegibilidad de corpus externos se determina individualmente por fuente/release y finalidad; no se impone una limitación general a evaluación.
- Las restricciones específicas de Common Voice se mantienen donde corresponden.
- Evidencia y commits: [auditoría de reconciliación](docs/AUDITORIA_RECONCILIACION_DOCUMENTAL_PERMISOS_2026-12-06.md).

## Séptima tanda de reconciliación (2026-12-06)

- Se alineó el [resumen de responsabilidad](PRODUCTO_Y_RESPONSABILIDAD_AREA_3.md) con el desarrollo simultáneo.
- Se corrigió la [puerta de evidencia](docs/VALIDACION_ESTRICTA_EVIDENCIA_CORPUS.md): no bloquea el desarrollo paralelo, pero sí la aceptación dependiente.
- Se alineó la [prioridad lingüística](PRIORIDAD_FASE_3_INTERPRETACION_30_IDIOMAS.md) con las siete capacidades normativas y se identificó el estado de CI como snapshot histórico.
- Evidencia: [auditoría de reconciliación](docs/AUDITORIA_RECONCILIACION_DOCUMENTAL_PERMISOS_2026-12-06.md).

## Octava tanda de reconciliación (2026-12-06)

- Se corrigió el [plan de adquisición](docs/PLAN_ADQUISICION_DATOS_REALES_30_IDIOMAS.md): Fase A y Fase B avanzan en paralelo; los gates no paralizan desarrollo independiente.
- Se aclaró la ficha de [Common Corpus](docs/COMMON_CORPUS_EVALUACION_CANDIDATA.md): su etiqueta inicial de evaluación no restringe globalmente los usos que autorice la licencia de cada documento.
- Se armonizó la [política de desarrollo propio](docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md) con la regla de fases simultáneas.
- Evidencia: [auditoría de reconciliación](docs/AUDITORIA_RECONCILIACION_DOCUMENTAL_PERMISOS_2026-12-06.md).

## Novena tanda de reconciliación (2026-12-06)

- Se retiró una cabecera `reference-only` obsoleta de la [solicitud histórica a Área 1](docs/SOLICITUD_PAQUETE_ADQUISICION_AREA1.md), sin convertirla en una autorización ni en prueba de entrega.
- Se aclaró que la [validación de snapshots](docs/VALIDACION_CONSUMO_SNAPSHOT_30_IDIOMAS.md) no bloquea Fase B.
- Se armonizó el [plan de corpus propios](docs/PLAN_OPERATIVO_ADQUISICION_CORPUS_PROPIO_30_IDIOMAS.md) con las fases simultáneas y los usos externos autorizados por fuente.
- Se identificó explícitamente el [corpus semilla](docs/CORPUS_SEMILLA_ORIGINAL_30_IDIOMAS.md) como contenido no humano y no gold.
- Evidencia: [auditoría de reconciliación](docs/AUDITORIA_RECONCILIACION_DOCUMENTAL_PERMISOS_2026-12-06.md).

## Décima tanda de reconciliación (2026-12-06)

- Se precisó en la [auditoría técnica histórica](docs/AUDITORIA_CONTINUIDAD_TECNICA_Y_PERMISOS_2026-12-04.md) la separación entre corpus externos y originales propios.
- Se fechó como histórico el estado del [bloqueo de integración Área 2](docs/BLOQUEO_INTEGRACION_AREA2_NARRATIVE_GRAPH_ENVELOPE.md), evitando presentarlo como bloqueo actual sin comprobar CI.
- Evidencia: [auditoría de reconciliación](docs/AUDITORIA_RECONCILIACION_DOCUMENTAL_PERMISOS_2026-12-06.md).

## Undécima tanda de reconciliación (2026-12-06)

- Se reclasificó como histórico el [mandato P0 de entrega del 3 de diciembre](INSTRUCCIONES_IA.md), para que no desplace el mandato vigente de siete capacidades.
- Se aclaró que el [informe de desarrollo lingüístico](ESTADO_FASE_3_INTERPRETACION_30_IDIOMAS.md) cubre cinco líneas técnicas dentro del objetivo normativo de siete capacidades.
- Se marcó como transcurrida la fecha del [sprint de 48 horas](SPRINT_ENTREGA_48_HORAS.md) y se separó su contexto de integración de la política de corpus externos.
- Evidencia: [auditoría de reconciliación](docs/AUDITORIA_RECONCILIACION_DOCUMENTAL_PERMISOS_2026-12-06.md).

## Duodécima tanda de reconciliación (2026-12-06)

- Se corrigió el inventario residual de 346 a **347 archivos Markdown** y se mantuvo explícito que la revisión semántica integral de los 347 continúa pendiente.
- Evidencia: [auditoría de reconciliación](docs/AUDITORIA_RECONCILIACION_DOCUMENTAL_PERMISOS_2026-12-06.md).

## Decimotercera tanda de reconciliación (2026-12-06)

- Se alineó el [desarrollo lingüístico real](DESARROLLO_REAL_COMPRENSION_LINGUISTICA_30_IDIOMAS.md) y el [estado de interpretación](ESTADO_FASE_3_INTERPRETACION_30_IDIOMAS.md) con las siete capacidades normativas.
- Se reconciliaron en [instrucciones IA](INSTRUCCIONES_IA.md) los registros históricos de Common Voice y de las 93 etiquetas auditadas frente al catálogo vigente de 97 variantes.
- Se retiraron dos órdenes de bloqueo obsoletas del [plan de trabajo](PLAN_DE_TRABAJO.md).
- Evidencia: [auditoría de reconciliación](docs/AUDITORIA_RECONCILIACION_DOCUMENTAL_PERMISOS_2026-12-06.md).

## Decimocuarta tanda de reconciliación (2026-12-06)

- Se corrigió el [registro de fuentes](docs/REGISTRO_FUENTES_CORPUS_30_IDIOMAS.md): Common Voice ya no aparece limitado globalmente a evaluación y la auditoría histórica de 93 tags no se presenta como si hubiera auditado el catálogo posterior de 97 variantes.
- Evidencia: [auditoría de reconciliación](docs/AUDITORIA_RECONCILIACION_DOCUMENTAL_PERMISOS_2026-12-06.md).

## Decimoquinta tanda de reconciliación (2026-12-06)

- Se precisó en el [plan de trabajo](PLAN_DE_TRABAJO.md) que la integración transversal y evaluación con datos reales dependen de snapshots/DTOs, mientras que las pruebas de módulos independientes continúan en paralelo.
- Evidencia: [auditoría de reconciliación](docs/AUDITORIA_RECONCILIACION_DOCUMENTAL_PERMISOS_2026-12-06.md).

## Decimosexta tanda de reconciliación (2026-12-06)

- Se armonizó la [selección preliminar de UD](docs/SELECCION_PRELIMINAR_TREEBANKS_UD_30_IDIOMAS.md) con la autorización vigente, sin aprobar automáticamente treebanks ni sus textos fuente.
- Se corrigieron restricciones de uso `evaluation-only` ya superadas en las [auditorías Common Voice](docs/AUDITORIA_COMMON_VOICE_27_0_30_IDIOMAS.md) y [locales MDC](docs/AUDITORIA_COMMON_VOICE_27_0_LOCALES_30_IDIOMAS.md), manteniendo los límites específicos del proveedor.
- Evidencia: [auditoría de reconciliación](docs/AUDITORIA_RECONCILIACION_DOCUMENTAL_PERMISOS_2026-12-06.md).

## Decimoséptima tanda de reconciliación (2026-12-06)

- Se actualizó el [registro maestro de continuidad](docs/REGISTRO_CONTINUIDAD_Y_REFERENCIAS_EXTERNAS.md) con la fecha y el alcance vigente de uso de datos externos en pruebas, sin confundir fixtures sintéticos con corpus externos admitidos.
- Evidencia: [auditoría de reconciliación](docs/AUDITORIA_RECONCILIACION_DOCUMENTAL_PERMISOS_2026-12-06.md).

## Decimoctava tanda de reconciliación (2026-12-06)

- Se alineó el [plan de adquisición de datos reales](docs/PLAN_ADQUISICION_DATOS_REALES_30_IDIOMAS.md) con el catálogo vigente de 97 variantes, dejando el recuento 93 como snapshot histórico del 2026-11-30.
- Evidencia: [auditoría de reconciliación](docs/AUDITORIA_RECONCILIACION_DOCUMENTAL_PERMISOS_2026-12-06.md).

## Decimonovena tanda de reconciliación (2026-12-06)

- Se aclaró en la [prioridad de interpretación](PRIORIDAD_FASE_3_INTERPRETACION_30_IDIOMAS.md) que sus cinco líneas son frentes técnicos, no un catálogo alternativo de capacidades de producto.
- Evidencia: [auditoría de reconciliación](docs/AUDITORIA_RECONCILIACION_DOCUMENTAL_PERMISOS_2026-12-06.md).


## Guardas de política del entrenamiento neuronal — 2026-12-15

- El entrenador privado y el motor de relaciones bloquean datos `external-corpus` conforme a la adenda operativa vigente; el entrenamiento de producción también rechaza fixtures sintéticos.
- Pruebas añadidas para la admisión exclusiva de `project-original` y rechazo de datos externos/sintéticos. No declarar estas pruebas ejecutadas hasta obtener CI posterior a los commits.
- Evidencia y límites: [guardas de política del entrenamiento neuronal](docs/GUARDAS_POLITICA_ENTRENAMIENTO_NEURONAL_2026-12-15.md).


## Endurecimiento del motor neuronal y cierre de rutas externas — 2026-12-15

- El motor base `narrative-neural-engine.ts`, el RNN `narrative-neural-sequence-engine.ts` y el motor de pares de relaciones rechazan `external-corpus` directamente en sus APIs de entrenamiento/evaluación, sin confiar en que una capa externa haya comprobado derechos.
- El script `train-narrative-neural-sequence-from-external-package.mjs` quedó fail-closed: no lee JSONL, no valida paquetes, no crea checkpoints ni procesa corpus externos. Sus pruebas verifican el bloqueo antes de tocar archivos.
- Se reemplazaron pruebas antiguas que aceptaban entrenar con paquetes externos, incompatibles con la adenda operativa del 2026-12-12.
- El RNN 0.7.0 existente conserva estado recurrente incremental entre capítulos, BPTT, ocho cabezas multitarea y evaluación por tarea/idioma/variante. No se atribuye una mejora de capacidad: el último baseline DATA-77 carece de continuidad multicapítulo real y su F1 de memoria fue 0.
- Evidencia de la tanda: commits `5a41fca`, `e06cea7`, `158f7ac`, `596c0ba`, `562c689`, `9f65107`, `2fe19fa`, `a92f12d`.
- El CI de un commit intermedio detectó dos regresiones de pruebas heredadas que asumían admisión de corpus externos; ambas se corrigieron en commits posteriores. No se declara aún una suite verde para el HEAD actual hasta ejecutar el workflow posterior a esas correcciones.


## Cierre de preparación y entrenamiento externo — 2026-12-15

- Los motores base, secuencial y de relaciones rechazan `external-corpus` en sus entradas directas.
- El entrenador multitarea DATA-77 rechaza cualquier `COMPRENSION30_EXTERNAL_PACKAGE` antes de leer archivos; admite únicamente originales propios del proyecto.
- Los scripts de manifiesto Wikisource, adaptación de paquetes externos y adaptación de fragmentos revisados quedaron fail-closed. Sus pruebas comprueban que no leen ni escriben archivos.
- El módulo de validación de paquetes externos falla cerrado. Los workflows externos permanecen deshabilitados. Véase [guardas de política del entrenamiento neuronal](docs/GUARDAS_POLITICA_ENTRENAMIENTO_NEURONAL_2026-12-15.md).


## Estado de entrenamiento y evaluación — 2026-12-15

- DATA-77 RNN 0.7.0 entrenado y evaluado en workflow #49536495049; solo datos originales propios, 0 externos, checkpoint privado eliminado. Métricas, resultados negativos y límites: [estado de progreso](ESTADO_Y_PROGRESO.md) y [guardas de política](docs/GUARDAS_POLITICA_ENTRENAMIENTO_NEURONAL_2026-12-15.md).
- Área 3 CI, integración Área 2→3 e integración transversal: success en #49536403463, #49536902756 y #49536902853.
- No declarar finalización: F1 de memoria weak-label 0; no hay gold humano independiente ni secuencias multicapítulo originales admitidas.
