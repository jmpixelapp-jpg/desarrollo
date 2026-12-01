# Área 3 — Interpretación, creación asistida y control de calidad

**Responsabilidad de producto:** interpretar lenguaje y narrativa, asistir en escritura y auditar coherencia, continuidad, cronología, personajes, tramas y subtramas. La evaluación de los 30 idiomas es una parte del alcance, no el producto entero. Consulta [su alcance completo](PRODUCTO_Y_RESPONSABILIDAD_AREA_3.md), la [arquitectura de las tres áreas](../ARQUITECTURA_PRODUCTO_Y_REPARTO_48H.md) y la [auditoría de brechas](../AUDITORIA_ALCANCE_PRODUCTO_2026-12-01.md).

---

> **PRIORIDAD MAESTRA — LEER PRIMERO:** el proyecto trabaja con exactamente 30 idiomas y sigue este orden obligatorio: **Carpeta 1: inclusión/configuración y pruebas de los 30 idiomas → Carpeta 2: creación y almacenamiento de datos originales en los 30 idiomas → Carpeta 3: interpretación de esos datos almacenados en los 30 idiomas**. No ampliar ahora a 97 variantes ni desplazar la producción de contenido con infraestructura secundaria. Ver [prioridad maestra](../PRIORIDAD_MAESTRA_30_IDIOMAS.md) y [responsabilidad de Carpeta 3](PRIORIDAD_FASE_3_INTERPRETACION_30_IDIOMAS.md).

**SPRINT DE ENTREGA: 48 HORAS — cierre objetivo 3 de diciembre de 2026.** Trabajo P0 y criterios de cierre: [plan del sprint](SPRINT_ENTREGA_48_HORAS.md).

**Nota sobre el material histórico:** los fixtures y lotes sintéticos multilingües ya existentes se conservan como pruebas técnicas; no se cuentan automáticamente como datos adquiridos, revisados ni interpretados. Los textos generados por el proyecto son datos originales sintéticos, no respuestas humanas auténticas.

# Paquete de análisis literario — Carpeta 3

Paquete TypeScript autónomo para análisis literario, continuidad y evaluación. Sigue el contrato común `CONTRATO_INTEGRACION.md` v1.0.0.

## Estado actual

Capacidades iniciales: `text-quality`, un conjunto acotado de reglas deterministas y experimentales de puntuación, concordancia nominal y concordancia sujeto-verbo con evidencia UTF-16 y retención limitada de candidatos, y `style-metrics`, un informe descriptivo de recuentos y distribución de longitud de oraciones. No es todavía un corrector ortográfico/gramatical completo ni un auditor de trama.

## Fixtures multilingües sintéticos

La suite de pruebas contiene muestras originales sintéticas para las **97 etiquetas BCP-47** del catálogo: 30 etiquetas base y 67 variantes regionales/no base. Los archivos están en [fixtures/synthetic-multilingual](fixtures/synthetic-multilingual/README.md), con el detalle regional en [REGIONAL-67-README.md](fixtures/synthetic-multilingual/REGIONAL-67-README.md).

La prueba `tests/multilingual-synthetic-fixtures.test.mjs` verifica cobertura única de las 97 etiquetas, metadatos de escritura, normalización NFC y rechazo de los registros sintéticos por `assessMultilingualCorpusReadiness`. Estas muestras solo ejercitan rutas técnicas: **no son corpus humano, no validan autenticidad regional y no deben contabilizarse como adquisición**. La ejecución local se realiza con `npm test`; no se declara CI aprobada hasta disponer de un resultado verificable.

## Interpretación de los 30 idiomas — sprint de entrega

El comando `npm run samples:analyze --prefix 3 -- --output RUTA` ejecuta `style-metrics` y `text-quality` sobre los 90 borradores originales sintéticos de Carpeta 1 (3 por cada idioma base), y produce un informe JSON con métricas y hallazgos por muestra. El informe conserva hash y procedencia del lote y marca explícitamente que no es corpus empírico, no tiene revisión humana y no es gold. Las métricas de estilo usan `Intl.Segmenter` del runtime cuando está disponible; son descriptivas y no equivalen a análisis gramatical completo ni validación lingüística nativa.

## Desarrollo

Requiere Node.js 22.13 o superior y TypeScript 5.9 como herramienta de desarrollo.

```sh
npm install
npm run typecheck
npm run build
npm test
```

## Uso desde el paquete

El anfitrión debe invocar expresamente `analyzeTextQuality(input)` o `analyzeStyleMetrics(input)` para una solicitud concreta. El paquete no inicia análisis por sí mismo, no lee archivos, no persiste resultados y no modifica manuscritos.

El módulo `finding-taxonomy` exporta `createEditorialFinding(snapshot, input)` y vocabularios versionados para normalizar hallazgos. Valida identidad de proyecto/documento/revisión, offsets UTF-16 y coincidencia literal de la evidencia. Es una utilidad de construcción/validación, no una operación anunciada por el adaptador; no modifica el manuscrito ni aplica recomendaciones. Su validación ejecutable sigue pendiente.

Consulte:

- [Auditoría del motor existente](docs/AUDITORIA_DEL_MOTOR_EXISTENTE.md)
- [Diseño de text-quality](docs/ANALISIS_TEXT_QUALITY.md)
- [Diseño de métricas de estilo](docs/ANALISIS_STYLE_METRICS.md)
- [Taxonomía de hallazgos](docs/TAXONOMIA_HALLAZGOS.md)
- [Contrato de integración](CONTRATO_INTEGRACION.md)


## Integración con Inteligencia Narrativa (Carpeta 2)

`adaptNarrativeEntityMentions(input)` consume la salida serializada de `discoverEntityMentions` de Carpeta 2 y la adapta a `analyzeNarrativeEntityRecurrence`. Valida proyecto, documento, revisión, procedencia y evidencia UTF-16; excluye menciones ambiguas y conserva advertencias/omisiones upstream. No vuelve a extraer entidades ni confirma identidades. Consulte `docs/ADAPTADOR_MENCIONES_ENTIDADES_CARPETA_2.md`.

Esta es la primera integración parcial entre productores y consumidores. No equivale a integrar el grafo narrativo completo ni a validar el paquete de Carpeta 2. La suite nueva debe confirmarse en CI.


### Antecedentes pronominales (Carpeta 2)

`adaptNarrativePronounAntecedents({ snapshot, discovery })` adapta los resultados serializados de `discoverPronounAntecedentCandidates`. Conserva candidatos únicos, ambigüedades y referencias sin antecedentes, valida evidencias contra el snapshot y propaga parcialidad/omisiones. Nunca confirma correferencia ni escoge entre homónimos o antecedentes múltiples. Consulte `docs/ADAPTADOR_ANTECEDENTES_PRONOMINALES_CARPETA_2.md`.

La detección de pronombres explícitos es responsabilidad de la capa previa de Carpeta 2; este adaptador no la reemplaza. La integración de extremo a extremo y la ejecución de las pruebas nuevas siguen pendientes de CI.


### Referencias descriptivas revisadas (Carpeta 2)

`adaptNarrativeDescriptiveReferences({ snapshot, sourceSnapshots, discovery })` adapta `discoverReviewedDescriptiveReferences`. Verifica tanto la evidencia literal del documento actual como la evidencia histórica que sustentó la aprobación de los perfiles. Conserva candidatos múltiples, variantes morfológicas, estado parcial y procedencia; una etiqueta aprobada no confirma la identidad de una mención posterior. Consulte `docs/ADAPTADOR_REFERENCIAS_DESCRIPTIVAS_CARPETA_2.md`.

La integración requiere snapshots históricos de los perfiles y todavía necesita un fixture cruzado producido por Carpeta 2 y validación CI.


### Despacho y aislamiento de solicitudes

El despachador llama solo al handler de la operación solicitada. Antes de cruzar esa frontera, copia y congela profundamente las opciones JSON-like; rechaza ciclos, instancias no simples y profundidad superior a 64 niveles. Consulte [Aislamiento de solicitudes](docs/AISLAMIENTO_DESPACHO_OPERACIONES.md). El snapshot validado por CI #46349933999 incluye typecheck, build y 650/650 pruebas aprobadas.


### Ejecutor explícito de operaciones

El paquete exporta `createLiteraryOperationExecutor`, `createLiteraryOperationHandlerRegistry` y el contrato de cancelación/resultado. La ejecución comienza únicamente cuando el anfitrión llama explícitamente a `execute(request, registry)`; se valida una sola operación, se copia/congela la solicitud y se aplican límites de concurrencia, cola, duración y tamaño de opciones. Consulte [Especificación del ejecutor](docs/EJECUTOR_OPERACIONES_LITERARIAS.md).

El registro completo de 27 handlers y el resolvedor de `documentIds` a snapshots siguen siendo responsabilidades pendientes del anfitrión; el ejecutor no finge que esas integraciones ya están conectadas.



**Validación del executor:** CI Área 3 #46350110456, typecheck/build aprobados y **651/651 pruebas** aprobadas.



### Adaptador editorial de interacciones personaje-conflicto

`adaptCharacterConflictInteractionReportToEditorialFindings` convierte siete tipos de señales en hallazgos `candidate/unreviewed`, con IDs y evidencia conservados. No confirma errores ni infiere causalidad. Documentación: `docs/ADAPTADOR_HALLAZGOS_INTERACCIONES_CONFLICTO_PERSONAJES.md`. CI Área 3 #46350359659: typecheck/build y **660/660 pruebas** aprobadas.



### Adaptador editorial de acciones de personajes

`adaptCharacterActionReportToEditorialFindings` convierte cuatro señales de revisión de acciones y motivaciones en hallazgos `candidate/unreviewed`, conserva IDs y evidencia, y no infiere causalidad ni intención. Documentación: `docs/ADAPTADOR_HALLAZGOS_ACCIONES_PERSONAJES.md`. CI Área 3 #46350570805: typecheck/build y **669/669 pruebas** aprobadas; E2E 2→3 #46350570665: **8/8**.



### Adaptador editorial de conocimiento de personajes

`adaptCharacterKnowledgeReportToEditorialFindings` convierte seis señales de conocimiento en hallazgos `candidate/unreviewed`, conserva evidencia principal y relacionada, y no determina qué sabe realmente el personaje. Documentación: `docs/ADAPTADOR_HALLAZGOS_CONOCIMIENTO_PERSONAJES.md`. CI Área 3 #46350731238: typecheck/build y **678/678 pruebas** aprobadas; E2E 2→3 #46350731324: **8/8**.



### Adaptador editorial de motivaciones de personajes

`adaptCharacterMotivationReportToEditorialFindings` convierte cinco señales de evolución de motivaciones en hallazgos `candidate/unreviewed`, conserva fases y ambas evidencias y no interpreta el abandono como cabo suelto confirmado. Documentación: `docs/ADAPTADOR_HALLAZGOS_MOTIVACIONES_PERSONAJES.md`. CI Área 3 #46350881518: typecheck/build y **687/687 pruebas** aprobadas.


### Adaptador editorial de memoria de personajes

`adaptCharacterMemoryReportToEditorialFindings` convierte cinco señales de memoria en hallazgos `candidate/unreviewed`, preserva IDs y evidencia primaria/relacionada y no decide la verdad de los recuerdos. Documentación: `docs/ADAPTADOR_HALLAZGOS_MEMORIA_PERSONAJES.md`. CI Área 3 #46351284128: **696/696**; CI 2→3 #46351300060: **8/8 E2E**; CI integral #46351286474: **405 + 444 + 696 pruebas y 14/14 E2E**, todo aprobado.


### Adaptador editorial de diálogo de personajes

`adaptCharacterDialogueReportToEditorialFindings` convierte cuatro señales conversacionales en hallazgos `candidate/unreviewed`, preserva participantes, IDs y evidencia y no evalúa semánticamente las respuestas. Documentación: `docs/ADAPTADOR_HALLAZGOS_DIALOGO_PERSONAJES.md`. CI Área 3 #46351545998: **706/706**; CI 2→3 #46351545984: **8/8 E2E**.


**Validación integral posterior al adaptador de diálogo:** CI #46351546132, typecheck/build de áreas 1/2/3 aprobados; Área 1 405/405, Área 2 444/444, Área 3 706/706 y E2E 14/14, sin fallos.


### Adaptadores editoriales de calidad de diálogo y flujo conversacional

`adaptDialogueQualityReportToEditorialFindings` convierte tres señales con evidencia localizable y se abstiene ante similitud de voz sin evidencia. `adaptConversationFlowReportToEditorialFindings` convierte cuatro patrones conversacionales anotados. Ambos conservan procedencia y emiten candidatos sin confirmar defectos. Documentación: `docs/ADAPTADOR_HALLAZGOS_CALIDAD_DIALOGO.md` y `docs/ADAPTADOR_HALLAZGOS_FLUJO_CONVERSACIONAL.md`. CI Área 3 #46352005507: **725/725**; CI 2→3 #46352005542: **8/8 E2E**; CI integral #46352005514: Área 1 407/407, Área 2 446/446, Área 3 725/725 y E2E 14/14, todo aprobado.


### Adaptador editorial de lagunas de contexto narrativo

`adaptNarrativeContextGapReportToEditorialFindings` convierte señales de `auditNarrativeContextGaps` en hallazgos `candidate/unreviewed`. Distingue contexto marcado como ausente, contexto presentado después y retención intencional; conserva evidencia dependiente y evidencia posterior cuando existe. No decide si un misterio es un defecto ni modifica el manuscrito. Documentación: `docs/ADAPTADOR_HALLAZGOS_LAGUNAS_CONTEXTO.md`. CI Área 3 #46352571416: typecheck, build y **736/736 pruebas** aprobadas (0 fallidas, 0 omitidas). Integración 2→3 #46352571354: Carpeta 2 446/446, Carpeta 3 736/736 y E2E 8/8 aprobadas. CI integral #46352571352: Área 1 410/410, Área 2 446/446, Área 3 736/736 y E2E 14/14 aprobadas; typecheck/build de las tres áreas completados con éxito.


### Adaptador editorial de exposición narrativa

`adaptNarrativeExpositionReportToEditorialFindings` convierte únicamente la repetición de información anotada entre narración y diálogo en candidatos `style/repetition`. Omite deliberadamente los indicadores de predominio de narración o diálogo: son métricas descriptivas y no prueban defectos. Conserva la evidencia de todos los bloques implicados y exige revisión humana. Documentación: `docs/ADAPTADOR_HALLAZGOS_EXPOSICION_NARRATIVA.md`. CI Área 3 #46352895157: typecheck/build y **746/746 pruebas** aprobadas. CI 2→3 #46352895182: Área 2 446/446, Área 3 746/746 y E2E 8/8. CI integral #46352895168: Área 1 410/410, Área 2 446/446, Área 3 746/746 y E2E 14/14; typecheck/build de las tres áreas aprobados.


### Adaptador editorial de ritmo narrativo

`adaptNarrativeRhythmReportToEditorialFindings` convierte las tres señales de `auditNarrativeRhythm` (cambio marcado de tensión entre escenas, escena larga con tensión anotada alta y pico sin liberación posterior anotada) en candidatos `style/rhythm` con severidad informativa y revisión humana obligatoria. Conserva escenas, beats, métricas y evidencias exactas; no impone una curva universal ni recomienda acortar escenas automáticamente. Documentación: `docs/ADAPTADOR_HALLAZGOS_RITMO_NARRATIVO.md`. CI Área 3 #46353301945: typecheck/build y **756/756 pruebas** aprobadas; CI 2→3 #46353301876: Área 2 446/446, Área 3 756/756 y E2E 8/8; CI integral #46353301910: Área 1 416/416, Área 2 446/446, Área 3 756/756 y E2E 14/14, con typecheck/build de las tres áreas aprobados.


### Adaptador editorial de agencia narrativa de personajes

`adaptCharacterNarrativeAgencyReportToEditorialFindings` convierte las cuatro señales de `auditCharacterNarrativeAgency` en candidatos editoriales `plot` con severidad informativa. Conserva personaje, papel, línea temporal, IDs de eventos y evidencias; no determina la importancia del personaje ni confirma causalidad. Todas las salidas permanecen `candidate/unreviewed`. Documentación: `docs/ADAPTADOR_HALLAZGOS_AGENCIA_NARRATIVA_PERSONAJES.md`. CI Área 3 #46353705704: typecheck/build y **767/767 pruebas** aprobadas. CI 2→3 #46353699016: Área 2 446/446, Área 3 767/767 y E2E 8/8. CI integral #46353699018, sobre el snapshot de código `3f860ff6980b4349e281e5b3232a5282feb10359`: Área 1 416/416, Área 2 446/446, Área 3 767/767 y E2E 14/14; typecheck/build de las tres áreas aprobados.


### Adaptador editorial de objetivos, decisiones y consecuencias

`adaptCharacterGoalDecisionReportToEditorialFindings` convierte las nueve señales de `auditCharacterGoalsDecisionsAndConsequences` en hallazgos candidatos informativos de trama o continuidad. Conserva IDs y evidencias de objetivos, decisiones y consecuencias; no infiere causalidad ni decide si abandonar un objetivo es un error. Documentación: `docs/ADAPTADOR_HALLAZGOS_OBJETIVOS_DECISIONES_CONSECUENCIAS.md`. CI Área 3 #46353981354: typecheck/build y **778/778 pruebas** aprobadas. CI 2→3 #46353976321: Área 2 446/446, Área 3 778/778 y E2E 8/8. CI integral #46353946426, sobre snapshot `1fa3d467feda8ad703b135ff1c3d85f7dc653953`: Área 1 416/416, Área 2 446/446, Área 3 778/778 y E2E 14/14; typecheck/build de las tres áreas aprobados.


**Nota de integración concurrente (30-11-2026):** las validaciones de Carpeta 3 y 2→3 sobre el snapshot con ambos adaptadores siguen verdes (778/778 y 446/446 + 778/778 + E2E 8/8). Una ejecución integral posterior disparada por documentación falló antes de ejecutar pruebas al compilar Carpeta 1: `src/text-document-stream-reader.ts` presentó seis errores TS2339 (`aborted` no existe en tipo `{}`). Es un cambio fuera de la propiedad de Carpeta 3; se deja registrado y no se modifica desde esta área. La CI integral del snapshot de código anterior #46353946426 había aprobado 416/446/778 pruebas y E2E 14/14.


### Adaptador editorial de cronología narrativa

`adaptNarrativeTimelineReportToEditorialFindings` convierte inversiones de orden textual/temporal ya anotadas por `auditNarrativeTimeline` en hallazgos `candidate/unreviewed` de continuidad temporal. Conserva la línea temporal, IDs de afirmación, orden y ambas evidencias; no interpreta flashbacks ni anticipaciones como contradicciones. Documentación: `docs/ADAPTADOR_HALLAZGOS_CRONOLOGIA_NARRATIVA.md`. Se añadieron 10 pruebas específicas; validación CI Área 3 #46511713264: 1.030/1.030; CI 2→3 #46511713272: 574/574 + 1.030/1.030 + E2E 15/15. La ejecución global #46511713045 presenta dos fallos de expectativas en Área 1; Área 3 y E2E 21/21 pasan.


### Contratos JSON de entrada desde Carpeta 2

La prueba E2E `tests/integration/areas-2-3.entity-mentions.integration.test.mjs` genera fixtures JSON a partir de resultados reales de los productores de menciones, antecedentes pronominales y referencias descriptivas revisadas de Carpeta 2. Las salidas se serializan/deserializan antes de entrar a los adaptadores; se verifica evidencia histórica multi-documento y rechazo de evidencia manipulada. La ejecución CI de este nuevo snapshot queda pendiente de confirmación.


### Integración y auditorías
- [Inventario de handlers reales y brechas de conexión](docs/INVENTARIO_HANDLERS_REALES.md): correspondencia de las 27 operaciones con sus auditores exportados y contratos de entrada.


### Primeros handlers conectados desde snapshots

`createSnapshotLiteraryHandlerRegistry()` conecta de forma real y explícita `text-quality` y `style-metrics` con sus analizadores existentes. Requieren snapshots resueltos por el anfitrión, un solo documento por solicitud y coincidencia exacta de proyecto/documento. Las otras 25 operaciones no se registran en esta factory y fallan cerradas si se solicitan. Pruebas de contrato: `tests/literary-handler-adapters.test.mjs`; pendientes de ejecución y confirmación CI.


### Contrato narrativo pendiente de Carpeta 2

[Contrato de DTO narrativo y brechas de integración](docs/CONTRATO_DTO_NARRATIVO_CARPETA_2_PARA_AREA_3.md): identifica qué producen realmente las interfaces actuales de Carpeta 2 y qué campos faltan para conectar afirmaciones, relaciones, cronología y motivaciones. No se infieren eventos ni semánticas a partir de menciones.


La batería de adaptadores contiene ahora seis pruebas de contrato, incluida la conservación del estado parcial y de las omisiones cuando `text-quality` alcanza el límite de 5.000 hallazgos. Pendiente de ejecución.


### Operación disponible en el registro parcial

`narrative-entity-recurrence` consume el DTO explícito `entityMentionDiscovery` de Carpeta 2 mediante el adaptador ya existente. Cuenta recurrencias de identidades con estado `supported`; excluye las ambiguas, conserva evidencia y estado parcial, y falla si el DTO no está disponible. No equivale a recurrencia de afirmaciones ni a análisis cronológico. El registro parcial conecta tres operaciones; las demás permanecen sin handler.


La integración E2E incluye ahora la composición del productor pronominal real de Carpeta 2, su DTO validado y el adaptador a hallazgos editoriales de Carpeta 3, con JSON roundtrip y evidencia revisada contra el snapshot. El resultado permanece candidato/no confirmado. No es aún una operación del executor; falta contrato explícito para agregar y devolver hallazgos editoriales.


### Pipeline de referencias descriptivas a hallazgos

La integración E2E también cubre las referencias descriptivas basadas en perfiles revisados: productor real de Carpeta 2 → adaptador DTO de Carpeta 3 → conversor a hallazgos editoriales. Las etiquetas compartidas permanecen ambiguas y generan hallazgos candidatos/no revisados con evidencia actual e histórica separada y validada. Este pipeline no confirma identidades ni se expone aún como operación del executor; falta contrato de agregación editorial.


### Lotes de hallazgos editoriales

Los adaptadores de hallazgos pronominales y descriptivos preservan ahora `complete/partial`. `aggregateEditorialFindingBatches` permite componer sus resultados sin mezclar sus responsabilidades: conserva la procedencia por fuente, warnings y omissions, propaga parcialidad y rechaza colisiones de identidad. El lote es una copia inmutable. No deduplica semánticamente, no confirma hallazgos y no se ejecuta como una operación independiente del executor.


El lote editorial conserva ahora, por cada fuente, tres canales diferenciados: advertencias (`warnings`), omisiones (`omissions`) y limitaciones conocidas (`limitations`). Las limitaciones se preservan en la salida aun cuando la fuente no genere hallazgos. La composición de acciones y conocimiento de personajes está cubierta por pruebas de integración internas; no se considera una integración con Carpeta 2 sin un productor real identificado.


Los adaptadores de acciones, conocimiento, desarrollo, conflictos/interacciones y consecuencias exponen `status: complete | partial`. Si descartan elementos de entrada no convertibles, informan `partial` y mantienen el conteo de omitidos. También propagan las limitaciones específicas del informe fuente, separadas de warnings y omissions del lote. La composición de los cinco adaptadores está cubierta por pruebas automatizadas.


Además de los adaptadores de acciones, conocimiento, desarrollo, conflictos/interacciones y consecuencias, el contrato `complete/partial` y la propagación de limitaciones de auditoría se aplica también a diálogo, objetivos/decisiones, memoria, motivación, agencia narrativa y relaciones. Los once adaptadores informan cuando omiten elementos no convertibles y conservan los límites declarados por la auditoría fuente.


Los adaptadores editoriales de calidad del diálogo y flujo conversacional (dialogue-quality y conversation-flow) ya exponen status: complete | partial, validan la lista de limitaciones del informe de auditoría y preservan las limitaciones de origen. Una señal descartada por no poder convertirse vuelve parcial el resultado; las señales válidas siguen siendo candidatas no revisadas. No se agregan handlers operativos ni se infiere intención, emoción o calidad semántica del diálogo.


### Informes editoriales priorizados

`createPrioritizedEditorialReport(batch)` organiza hallazgos por gravedad declarada y conserva procedencia por adaptador y localizadores de evidencia UTF-16. Está validado en CI: Carpeta 3 875/875; integración 2→3 14/14 E2E; integración global 1→2→3 20/20 E2E. La capacidad sigue parcial: no calcula confianza ni genera alternativas editoriales. Consulte `docs/INFORME_PRIORIZADO_HALLAZGOS.md`.


### Auditoría de perspectivas invocable bajo solicitud explícita

La operación narrative-perspective-audit conecta auditNarrativePerspectives al executor snapshot-first. Requiere anotaciones tipadas explícitas en options.events, valida evidencia contra el snapshot y propaga como partial los eventos ambiguos o con cronología empatada. No extrae perspectivas automáticamente ni confirma errores editoriales. Pruebas: tests/narrative-perspective-handler.test.mjs. CI del commit de conexión pendiente.


### Hilos narrativos abiertos disponibles como operación explícita

La operación `narrative-open-thread-findings` reutiliza el adaptador de hilos abiertos y acepta el informe upstream en `options.report`. Produce candidatos editoriales trazables, conserva estados parciales y no confirma abandono ni cierre. Se añadieron cuatro pruebas mediante el executor. El productor de Área 2 aún no expone este informe en el payload público; la conexión automática queda pendiente.


### Orquestación inicial de fuentes editoriales

La operación explícita `editorial-analysis-workflow` conecta, por ahora, las fuentes de perspectivas y hilos abiertos con el informe priorizado. Solo ejecuta las fuentes indicadas en `options.sourceRequests`. Consulte `docs/ORQUESTACION_FUENTES_EDITORIALES.md` para el contrato y los límites; la cobertura de otras auditorías sigue pendiente.


### Validación de la orquestación editorial

El commit funcional `8695ef8` pasó typecheck/build y **1.020/1.020 pruebas** de Área 3. CI 2→3: Área 2 562/562, Área 3 1.020/1.020, E2E 15/15. CI global 1→2→3: Área 1 659/659, Área 2 562/562, Área 3 1.020/1.020, E2E 21/21. Los tres workflows finalizaron success.

### Integración de causalidad anotada en el workflow editorial

`narrative-causality-findings` reutiliza `auditNarrativeCausality` y `adaptNarrativeCausalityReportToEditorialFindings` con eventos, enlaces y cobertura suministrados explícitamente. Correlación no se interpreta como causalidad; los resultados permanecen candidatos no revisados. Documentación: `docs/WORKFLOW_CAUSALIDAD_NARRATIVA.md`. CI pendiente.

### Workflow de progresión de relaciones de personajes

`character-relationship-findings` reutiliza el auditor y adaptador de transiciones relacionales. Requiere eventos explícitos, mantiene perspectivas separadas y propaga ambigüedad. No infiere reciprocidad ni defectos narrativos. Documentación: `docs/WORKFLOW_RELACIONES_PERSONAJES.md`. CI validado: Área 3 1.033/1.033; integración 2→3 587/587 + 1.033/1.033 + 15/15; matriz global 687/687 + 587/587 + 1.033/1.033 + 21/21.


### Operación de coherencia narrativa global

La operación `narrative-global-coherence-audit` quedó conectada al registro snapshot-first. Reutiliza `auditNarrativeGlobalCoherence` y exige `options.observations` y `options.links` explícitos; valida la evidencia contra el snapshot resuelto. Solo señala contradicciones cuando hay un vínculo explícito `contradicts` entre observaciones `supported`. Los elementos ambiguos se excluyen y propagan `partial`. No convierte candidatos editoriales en hechos ni genera vínculos automáticamente. Contrato y límites: `docs/WORKFLOW_COHERENCIA_GLOBAL.md`.


### Validación CI de coherencia narrativa global

El commit funcional `9efa748` pasó typecheck/build y **1.036/1.036 pruebas** de Área 3. Integración 2→3: Área 2 587/587, Área 3 1.036/1.036 e integración 15/15. Integración global: Área 1 710/710, Área 2 587/587, Área 3 1.036/1.036 y E2E 21/21. Los tres workflows finalizaron success en ese snapshot.


### Estado de integración global posterior

Tras las correcciones de Área 1, la matriz global #46521902057 quedó **success**: Área 1 745/745, Área 2 587/587, Área 3 1.036/1.036 y E2E 21/21. Área 3 #46521902056 y 2→3 #46521902112 también finalizaron success.


### Transporte versionado de coherencia global

La entrada ahora usa `options.globalCoherence` con contrato `1.0.0`, procedencia del anfitrión y coincidencia obligatoria de proyecto/documento/revisión. El adaptador valida límites de hasta 10.000 observaciones y 20.000 enlaces antes de ejecutar el auditor. Se devuelve la procedencia del productor. Esto cierra el contrato anfitrión→Área 3, no implica un productor automático en Área 2. Detalles: `docs/WORKFLOW_COHERENCIA_GLOBAL.md`.


### Validación del transporte global versionado

El DTO anfitrión→Área 3 `1.0.0` quedó validado en CI: Área 3 1.046/1.046; integración 2→3 15/15; matriz global 1.046/1.046 y E2E 21/21. Las tres ejecuciones finalizaron success. La primera ejecución encontró dos expectativas incorrectas en tests; se corrigieron y las tres puertas se repitieron correctamente.
## Procedimiento de corpus original

El flujo de recepción, condiciones de admisión, evidencia requerida, umbrales por variante y estados permitidos está definido en [PROCEDIMIENTO_OPERATIVO_CORPUS_MULTILINGUE.md](docs/PROCEDIMIENTO_OPERATIVO_CORPUS_MULTILINGUE.md). La documentación distingue explícitamente los fixtures sintéticos de los documentos humanos y prohíbe completar evidencias con datos inventados. Estado inicial: 0 documentos humanos recibidos/admitidos y 0/97 variantes validadas.
### Auditoría de bytes de originales y snapshots

El script `scripts/multilingual-corpus-file-audit.mjs` compara un manifiesto JSONL con los archivos reales: recalcula SHA-256, tamaños, decodificación UTF-8 y longitud UTF-16; confina rutas al directorio de staging y bloquea discrepancias. Instrucciones, esquema de entrada y límites probatorios: [procedimiento operativo, sección 11](docs/PROCEDIMIENTO_OPERATIVO_CORPUS_MULTILINGUE.md#11-auditoría-de-integridad-de-archivos-implementada). Las pruebas específicas están en `tests/multilingual-corpus-file-audit.test.mjs`.
### Informe integrado por idioma y variante

El comando `npm run corpus:readiness -- /ruta/al/staging/manifest.jsonl` compila el evaluador, verifica los bytes reales de originales/snapshots y genera un informe JSON con el estado y los bloqueos de cada una de las 97 variantes. La especificación de entrada y la interpretación de resultados están en la [sección 12 del procedimiento operativo](docs/PROCEDIMIENTO_OPERATIVO_CORPUS_MULTILINGUE.md#12-informe-integrado-de-readiness-para-las-97-variantes). Pruebas: `tests/multilingual-corpus-readiness-report.test.mjs`.
El contrato de cada línea JSONL está en `schemas/multilingual-corpus-evidence-record.schema.json` (JSON Schema 2020-12); su alcance y limitaciones están explicados en el [procedimiento operativo](docs/PROCEDIMIENTO_OPERATIVO_CORPUS_MULTILINGUE.md).
El informe por variante separa filas recibidas, bytes verificados, registros estructuralmente admitidos y documentos independientes; además calcula déficits de documentos, fuentes, titulares, géneros y particiones, y cuenta filas parseables que no coinciden con el catálogo objetivo.
El informe incluye además un resumen por idioma para los 30 objetivos, con variantes cubiertas y pendientes, filas recibidas, bytes verificados y variantes bloqueadas.
Los contadores de integridad del informe distinguen filas de evidencia parseables y dentro del alcance de las líneas totales auditadas; las filas malformadas, los identificadores duplicados y los idiomas fuera de alcance no inflan la cobertura humana.
Las etiquetas BCP-47 válidas pero ausentes del catálogo cerrado de 97 variantes quedan aisladas en `unassignedRows`; no se admiten ni incrementan la cobertura aunque sus archivos tengan hashes correctos.
El evaluador también exige que cada `sourceReference` se asocie a un único `sourceOwnerId` en todo el manifiesto, incluso entre idiomas. Una referencia atribuida a titulares distintos bloquea todos los registros relacionados (`source-reference-owner-inconsistent`) y no puede inflar la independencia de fuentes.
Los registros que comparten `sourceDocumentId` también deben coincidir en el SHA-256 del snapshot canónico. Si el mismo documento fuente presenta snapshots distintos, se rechaza el grupo completo con `source-document-metadata-inconsistent`; las repeticiones coherentes cuentan como un solo documento.
La identidad de un documento también queda vinculada a una sola variante BCP-47 y a una sola `snapshotReference`. Reutilizar `sourceDocumentId` entre variantes o snapshots distintos se rechaza para impedir que una misma entrega infle cobertura regional o mezcle versiones de extracción.
Las referencias `snapshotReference` son únicas por documento en todo el manifiesto, incluidos idiomas distintos. Reutilizar una referencia entre documentos distintos bloquea todos los registros implicados (`snapshot-reference-reused-across-documents`); repetirla dentro del mismo documento es válido si la identidad y los hashes permanecen coherentes.
**Límite de independencia:** los recuentos de titulares y fuentes cuentan identificadores declarados, no identidades humanas autenticadas. El mismo titular debe conservar un `sourceOwnerId` estable en todos los idiomas. La detección de alias entre IDs y la independencia real requieren revisión humana de evidencia protegida fuera del manifiesto; no se publican datos personales en el repositorio.

**Control de géneros:** el evaluador normaliza las etiquetas con Unicode NFC y minúsculas para evitar que mayúsculas o formas Unicode equivalentes inflen la diversidad. No detecta sinónimos ni traducciones equivalentes: la revisión lingüística debe contrastar cada etiqueta con una taxonomía controlada antes de considerar distintos dos géneros.

**Duplicados dentro del idioma:** el evaluador rechaza documentos distintos que compartan el mismo SHA-256 del original o del texto canónico, además de los controles entre idiomas. Las filas repetidas de un mismo documento no se cuentan como documentos adicionales. Una coincidencia legítima requiere adjudicación humana documentada; no se debe eludir creando identificadores nuevos.

**Idioma, variante y escritura:** si la etiqueta BCP 47 declara una escritura, debe coincidir con el código ISO 15924 declarado en `scripts`. Los registros marcados como traducidos o de origen desconocido no se admiten como originales. La detección de traducciones encubiertas y la validación lingüística del texto requieren revisión humana; no se simulan como verificaciones automáticas.

El auditor de snapshots canónicos también bloquea contenido vacío o solo espacios, texto no normalizado en Unicode NFC y caracteres de control inesperados. Esto es una comprobación de integridad técnica, no una evaluación lingüística ni una prueba de autenticidad.

El auditor también contrasta el snapshot con la escritura Unicode esperada para cada uno de los 30 idiomas. Es un filtro heurístico para detectar incompatibilidades evidentes, no un detector de idioma ni una validación de hablantes nativos; chino simplificado/tradicional y escrituras compartidas requieren revisión humana.


**Revisión sensible a escrituras:** además de la compatibilidad de escritura, se señalan proporciones muy bajas de la escritura esperada y controles bidireccionales Unicode para revisión humana. Se preservan ZWNJ/ZWJ, marcas combinantes y selectores de variación; no se eliminan caracteres de conformación legítimos.


**Independencia gold:** el evaluador rechaza revisiones cuyo identificador de revisor coincide con un titular de fuente del manifiesto, incluso entre idiomas. Es una comprobación de conflicto de IDs, no autenticación de identidad; la independencia real sigue requiriendo evidencia protegida.


**Anotación gold:** se añadió un contrato por span con tareas lingüísticas, offsets UTF-16, versión de directrices y trazabilidad del anotador. Valida la vinculación a la variante y límites Unicode; no califica la corrección ni sustituye la adjudicación humana. Véase la sección 28 del procedimiento operativo.


**Protocolo de anotación gold:** `docs/GUIA_ANOTACION_GOLD_30_IDIOMAS.md` define las nueve tareas, revisión independiente, abstención, spans y riesgos de escritura de los 30 idiomas. Es una guía de trabajo pendiente de anexos humanos; no constituye gold ni cobertura empírica.


**Adjudicación gold:** cada anotación individual se vincula mediante `reviewUnitId`; una adjudicación separada exige dos revisores distintos y un adjudicador diferente, y puede convertirse al contrato del evaluador. Es un control estructural, no autenticación ni validación lingüística. Ver `schemas/multilingual-gold-adjudication.schema.json`.


### 2026-12-01 — Verificación CI y corrección de fixtures de procedencia

- [x] Type-check de Área 3 aprobado en GitHub Actions.
- [x] Build y suite completa aprobados: 1.248/1.248 pruebas, 0 fallidas, en commit 145b88d0d76ccd1dfee212d54ebd65efab9a25ab.
- [x] Corregidos fixtures de 97 variantes para usar snapshots únicos y escrituras explícitas Hans/Hant cuando el tag lo declara.
- [x] Corregidos fixtures de registros repetidos de un mismo documento para conservar titular, referencia de fuente, digest y snapshot coherentes.
- [x] Corregido el fixture de normalización para usar realmente un acento Unicode descompuesto, no una secuencia literal de escape.
- Se corrigió además el acceso indexado estricto del parser BCP 47 con charAt y fallback seguro.
- La CI aprobada acredita compilación y comportamiento de pruebas; no acredita calidad lingüística, autenticidad del corpus ni validación humana.


## Anexos gold por idioma y catálogo de variantes — 2026-12-01

Se añadieron 30 anexos operativos en `docs/gold-guides/` y un índice con las 97 etiquetas target. Se creó `src/multilingual-locale-review-catalog.ts`, exportado desde `src/index.ts`, que deriva perfiles inmutables de las 97 variantes desde el catálogo canónico. Conserva subtags literales (incluidos Hans/Hant y nb/nn), expone metadatos técnicos heredados de escritura/dirección/tokenización y fija todos los estados en `draft-unreviewed`. Cada anexo contiene foco técnico y preguntas para especialistas; ninguno afirma una norma local aprobada.

Pruebas nuevas: `tests/multilingual-locale-review-catalog.test.mjs` (7 casos). Cubren cardinalidad 97/30, script y región explícitos, nb/nn, estados no aprobados, etiquetas fuera de catálogo e inmutabilidad. Los resultados de CI para estos cambios quedan pendientes de workflow.

Límites: estos anexos no son corpus, gramáticas ni gold; no autentican especialistas. Documentos humanos acreditados 0, corpus admitido 0, variantes empíricas validadas 0/97 y anexos gold aprobados 0/97.



## Puerta de aprobación de directriz por variante y tarea — 2026-12-01

El validador de anotaciones comprueba ahora que `variantTag` pertenezca exactamente al catálogo de 97 perfiles y que su grupo de corpus coincida con `language`. La adjudicación solo puede convertirse en `InterpretationGoldAnnotation` si recibe un registro de aprobación de directriz para la misma variante, idioma, tarea y versión (`schemas/multilingual-locale-guideline-approval.schema.json`). Ese registro exige dos referencias de revisores distintas y un aprobador diferente. La ausencia de aprobación, el tag fuera de catálogo, la discordancia de alcance o la autoaprobación bloquean la salida gold.

El nuevo control es una puerta estructural: las referencias no autentican identidades, no demuestran independencia efectiva ni certifican calidad lingüística. Los perfiles siguen todos en `draft-unreviewed`; no se ha aprobado ninguna directriz real y el test usa un registro sintético exclusivamente para probar la compuerta. La revisión de cada variante/tarea sigue pendiente.



## Cobertura de directrices por variante y tarea — 2026-12-01

Se implementó `src/multilingual-locale-guideline-coverage.ts`, exportado desde `src/index.ts`. Calcula los 873 alcances esperados (97 variantes × 9 tareas) y clasifica cada uno como `approved-structure`, `pending`, `invalid` o `duplicate-scope`. Una aprobación cubre únicamente su combinación exacta de idioma, tag BCP 47, tarea y versión; no se propaga a variantes hermanas ni a otras tareas. El informe detecta referencias de aprobación duplicadas y conflictos por múltiples aprobaciones para el mismo alcance.

Se añadieron seis pruebas para estado inicial 873/873 pendiente, aprobación de alcance único, discordancias, roles repetidos, duplicados y cobertura de 30 idiomas/9 tareas. La etiqueta `approved-structure` solo significa que los campos declarados superan controles estructurales: los identificadores de revisores no autentican personas ni demuestran independencia real. No existe aún ninguna aprobación humana cargada; el resultado real debe permanecer en 0 aprobaciones y 873 pendientes.

La suite debe verificarse en CI antes de marcar esta etapa como validada. No cambia la adquisición: 0 documentos humanos acreditados, 0 admitidos, 0/97 variantes empíricas validadas y 0/97 anexos gold aprobados.


### Resumen operativo de cobertura gold

assessMultilingualGuidelineCoverage v0.2.0 ofrece byLanguage y byTask, además de las 873 entradas detalladas. Los resúmenes agrupan sin alterar los estados por alcance y permiten identificar déficits por cada uno de los 30 idiomas o nueve tareas. invalidApprovals (registros de entrada rechazados) se distingue de invalidScopes (alcances objetivo afectados por conflictos, como IDs de aprobación reutilizados). Las sumas por idioma y por tarea deben reconciliar con 873. No implica aprobación humana ni readiness de corpus.


### Auditoría de lotes de adquisición

El módulo `multilingual-source-intake-batch.ts` añade `assessMultilingualSourceIntakeBatch`: auditoría transversal de duplicados de ID de recepción, referencia de artefacto y digest SHA-256 declarado; además genera una matriz de 97 variantes con recuentos de recepción, bloqueos y exclusiones. Un duplicado bloquea todas las filas afectadas. La herramienta no abre archivos, no calcula hashes y no admite documentos: el máximo estado individual sigue siendo `awaiting-independent-verification`. Las pruebas nuevas cubren lote vacío, duplicados y separación entre variantes; falta confirmar CI.


### Importación controlada de admisiones

El importador scripts/multilingual-corpus-admission-import.mjs genera snapshots de referencias admitidas únicamente cuando coinciden auditoría de bytes, consentimiento vigente, revisión lingüística positiva, identidad de autor/revisores declarada en las evidencias, autorización activa y anclaje externo del ledger. El snapshot no contiene texto privado ni incorpora material al corpus: admittedResponseReferences cuenta referencias autorizadas, mientras countsAsHumanCorpus permanece false. Procedimiento, formato y límites: docs/PROCEDIMIENTO_OPERATIVO_CORPUS_MULTILINGUE.md, sección 47. CI Área 3 aprobada para el importador y sus pruebas en el commit 243976c5; las integraciones transversales se verifican por separado.


### Rúbrica obligatoria de revisión lingüística

Cada revisión requiere ocho resultados estructurados (naturalness, orthography, grammar, lexicalFit, pragmatics, regionalFit, originality y privacy). Una decisión accept solo se admite si todas las dimensiones valen pass. La ausencia de una dimensión o cualquier fail/uncertain bloquea la aceptación y, por tanto, el importador controlado. La rúbrica mejora trazabilidad, pero no autentica al revisor ni reemplaza evaluación lingüística humana especializada. Detalles y límites en la sección 48 del procedimiento operativo.


### Rúbricas por variante y fixtures ejecutables

La cola `data/locale-quality-rubric-work-items-97/rubric-work-items.jsonl` contiene 97 fichas de investigación (30 idiomas, ocho dimensiones) pendientes de especialistas. Los anexos `docs/gold-guides/` incluyen preguntas específicas por lengua, siempre como borradores no aprobados. Además, `data/locale-review-workflow-fixtures-97/review-workflow-fixtures.jsonl` contiene 776 fixtures sintéticos (ocho escenarios por variante) ejecutados contra el evaluador de revisiones. Validan el contrato, los estados, la separación de variantes y los bloqueos; no validan naturalidad ni contienen respuestas humanas. Ver secciones 49–51 de `docs/PROCEDIMIENTO_OPERATIVO_CORPUS_MULTILINGUE.md`.


### Textos sintéticos y adaptación regional pendiente

`data/synthetic-evaluation-texts-30/samples.jsonl` incorpora 30 textos originales sintéticos, uno por idioma base, no revisados ni validados. `data/synthetic-regional-evaluation-work-queue-97/work-items.jsonl` contiene 97 tareas regionales con `regionalText: null`, para evitar simular adaptaciones no realizadas. Pruebas en `tests/multilingual-synthetic-evaluation-texts.test.mjs`. Ver secciones 52–53 del procedimiento operativo. Estos artefactos no aumentan los contadores de corpus humano ni validación empírica.


### Evaluación contrastiva sintética

`data/synthetic-contrastive-evaluation-30/cases.jsonl` contiene 90 casos originales (ambigüedad, registro y privacidad ficticia), tres por idioma base. Pruebas en `tests/multilingual-synthetic-contrastive-evaluation.test.mjs`. Son estímulos sintéticos no validados; no son respuestas humanas ni adaptaciones regionales. Ver sección 54 del procedimiento operativo.


### Matriz técnica de escritura y puntuación

`tests/multilingual-writing-system-matrix.test.mjs` valida perfiles de script/dirección/segmentación y puntuación en 30 idiomas mediante los analizadores de superficie y puntuación. Incluye RTL, escrituras CJK, coma árabe, danda índica, offsets UTF-16 y normalización Unicode sin afirmar corrección ortográfica. Ver sección 55 del procedimiento operativo.


### Expansión cuantitativa de textos sintéticos

`data/synthetic-expansion-30/batch-001.jsonl` agrega **60 textos originales nuevos** (2 por cada uno de los 30 idiomas base), con tareas de explicación procedimental y coordinación comunitaria. La prueba `tests/multilingual-synthetic-expansion-30.test.mjs` verifica cobertura y procedencia. Son datos sintéticos no revisados: el contador de respuestas humanas y el corpus humano admitido permanecen separados y no aumentan. Ver sección 56 del procedimiento operativo.


## Responsabilidad dentro del producto integral

Lee primero [Producto y responsabilidad del Área 3](PRODUCTO_Y_RESPONSABILIDAD_AREA_3.md). Esta carpeta es propietaria de interpretación lingüística/literaria, escritura asistida, análisis de trama, continuidad, coherencia y evaluación. Consume snapshots de las Áreas 1 y 2; no duplica sus extractores. Arquitectura común: [documento raíz](../ARQUITECTURA_PRODUCTO_Y_REPARTO_48H.md).
