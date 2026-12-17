> **PRECEDENCIA OPERATIVA — 2026-12-06:** este archivo es una bitácora acumulativa. Las frases fechadas «interpretación bloqueada» describen el estado y los gates de los cortes históricos que documentan; no son instrucciones vigentes para detener COMPRENSIÓN-30. Las tres áreas trabajan en paralelo. G-DATA-30/G-EXTRACT-30 condicionan aceptación e integración dependiente, no el desarrollo independiente. Los datos externos pueden utilizarse conforme a PROJECT_PERMISSIONS y DATA-159, con derechos y trazabilidad por fuente/release. Las antiguas decisiones «no incorporar contenido de terceros bajo ninguna finalidad» quedan supersedidas como prohibición general; siguen aplicando solo a la clasificación y aceptación de originales humanos propios en DATA-10/DATA-11.

## 2026-12-05 — búsqueda acotada de antecedentes pronominales

- Se optimizó `closestMentionsByEntity` para localizar mediante búsqueda binaria el primer span dentro de la ventana del pronombre y detener el recorrido al superar su offset.
- Se aprovecha el orden determinista por offsets que entrega `discoverEntityMentions`; el resultado y las reglas conservadoras de candidato/no confirmado no cambian.
- Esto reduce el trabajo repetido en documentos extensos: evita recorrer menciones anteriores a `maxLookback` para cada referencia.
- Próximo paso: ejecutar pruebas de regresión y medir el comportamiento con fixtures sintéticos de alta densidad de menciones.

## 2026-12-05 — espacios Unicode en límites de párrafo

- Se amplió la expresión de separación de párrafos en antecedentes pronominales para aceptar espacios Unicode horizontales/intermedios, excluyendo explícitamente los propios separadores de línea.
- Esto alinea la interpretación de párrafos con documentos que contienen espacios tipográficos Unicode en líneas vacías, sin permitir que el antecedente cruce a un párrafo anterior.
- Se añadió una regresión sintética con U+2028 y espacio EM SPACE (U+2003). El personaje previo debe quedar fuera de los candidatos.

## 2026-12-05 — límites de párrafo Unicode en antecedentes pronominales

- Se amplió la detección de límites de párrafo del extractor de antecedentes para reconocer pares de separadores LF, CR, CRLF, LINE SEPARATOR (U+2028) y PARAGRAPH SEPARATOR (U+2029), con espacios horizontales intermedios.
- Motivo: limitar el antecedente al mismo párrafo no debe depender exclusivamente de saltos LF/CRLF; documentos normalizados o exportados pueden usar separadores Unicode.
- Se añadieron regresiones sintéticas para U+2028, U+2029 y una combinación con espacio no separable. Ningún personaje del párrafo anterior debe convertirse en candidato.
- El cambio no confirma correferencia; únicamente evita que la búsqueda atraviese un límite estructural.

## 2026-12-05 — precisión de pronombres de participantes

- Se corrigió la lista de pronombres admitidos por `pronoun-antecedents`: antes mezclaba pronombres personales de sujeto con clíticos y formas de objeto (`lo`, `le`, `him`, `her`, etc.).
- El módulo modela referencias de participantes de diálogo (`speaker` / `addressee`), por lo que esas formas de objeto podían producir candidatos de participante incorrectos.
- Ahora la validación acepta únicamente formas personales de sujeto incluidas explícitamente en el inventario por idioma (`es`, `pt`, `en`). La detección de clíticos/objetos queda fuera de este módulo y requiere un analizador de función sintáctica independiente.
- Se añadió una regresión para español, portugués e inglés. No se confirma correferencia ni se modifica el estado de los gates de comprensión.
- Validación CI e integración Área 2 → Área 3: `success` en [run 47478258938](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47478258938), incluyendo builds independientes de carpetas 2/3, suite DATA-30, suite COMPRENSIÓN-30 y pruebas reales de integración.

> **REGLA TRANSVERSAL VIGENTE — 2026-12-04:** las carpetas 1 (RUNTIME-30), 2 (DATA-30) y 3 (COMPRENSIÓN-30) trabajan simultáneamente. Ninguna espera el cierre de otra para desarrollar componentes, pruebas, datos, análisis o documentación independientes. Los gates son criterios separados de aceptación; las dependencias técnicas solo condicionan la integración que realmente las necesita. Los registros históricos de este documento no reactivan reglas secuenciales. Autoridad: [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).


## CORTE DE DESARROLLO REAL — 2026-12-03

- **DATA-107 integrado:** 30 notas originales asistidas por IA, una por idioma base; CI 30/30 completas, 0 parciales y 0 discrepancias.
- **OBS-MIX-01 integrado:** `mixedScriptUnits` localiza mezcla de escrituras dentro de una unidad con spans UTF-16 y excerpt literal.
- **DATA-109 integrado:** auditor global de los 2.989 escritos del corpus propio y minero CJK v5 en 415 documentos. Adquisición CI 2.989/2.989 completa, 0 parciales, 0 mismatches; 973.074 puntos de código, 930.195 grafemas y 329.996 unidades. Hay 46.124 grafemas aún no resueltos, concentrados en zh/ja/th.
- **Minado CJK con holdout:** zh 283/233 train/50 holdout; ja 66/58/8; th 66/46/20. Elegibles: n-gramas 3/10/30 y palabras ICU completas 146/10/23. Los canales siguen separados, sin promoción automática.
- **CI sobre `main`:** Área 2→3 [47128926440](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47128926440) y transversal [47128926472](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47128926472), ambos success.
- **Common Voice v27:** parser `validated_sentences.tsv` integrado y probado, pero todavía 0 frases/paquetes descargados.
- **Tatoeba CC0:** 86.952 frases auxiliares aceptadas en 20/30 idiomas, en almacenamiento privado de entrenamiento; no se suman a DATA-30.
- **Puertas:** `G-DATA-30 = 0/30` y `G-EXTRACT-30 = 0/30`; todo el material sintético sigue siendo no humano/no gold. La interpretación de producto permanece bloqueada.

---

**OBS-MIX-01 (2026-12-03):** el observador de superficie 0.7.2 ahora localiza unidades ortográficas con mezcla de escrituras y conserva spans UTF-16, fragmento literal, scripts por orden, recuento por script y transiciones. Añade dos regresiones de mezcla interna y separación entre unidades. El código está en la rama `area2/data108-mixed-script-unit-observations`; CI pendiente. No agrega corpus ni eleva ningún gate.

**OBS-MIX-01 (2026-12-03):** el observador de superficie 0.7.2 ahora localiza unidades ortográficas con mezcla de escrituras y conserva spans UTF-16, fragmento literal, scripts por orden, recuento por script y transiciones. Añade dos regresiones de mezcla interna y separación entre unidades. El código está en la rama `area2/data108-mixed-script-unit-observations`; CI pendiente. No agrega corpus ni eleva ningún gate.

**DATA-92 validado:** 97 diarios originales independientes (30 idiomas, 97 tags: 30 base y 67 regionales), separados de DATA-30. CI success [47004086765](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47004086765) / [47004086873](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47004086873): Área 2 1.075/1.075, Área 3 2.243/2.243, integración 16/16. Adquisición 97/97 completa, 0 parcial; 25.832 puntos de código, 24.649 grafemas, 8.809 unidades, 1.012 desconocidos (41,06/1.000), 193 tramos y 0 discrepancias de escritura/dirección. El suplemento permanece separado del inventario base de 1.940 escritos. Además, el DAG real procesó los 97 documentos en siete lotes: CI success [47005849456](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47005849456) y workflow conjunto [47005849381](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47005849381). Área 2 1.078/1.078, Área 3 2.243/2.243, integración 16/16. Cobertura de muestra 30/30 idiomas y 97/97 tags; perfil y versión presentes; grafemas, estructura, unidades, citas, números y puntuación completos, spans exactos y reconstrucción del original; cero mismatch. RUNTIME-30/G-EXTRACT-30 no se modifican.

**DATA-91 validado (2026-12-02):** ocho candidatos japoneses obtenidos de 40 escritos (`ja`/`ja-JP`), split 29 train / 11 holdout, módulo 0.6.8. CI [Área 2→3 47003171217](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47003171217) y [cross-area 47003171281](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47003171281), ambos success: Área 2 1.073/1.073, Área 3 2.243/2.243, integración 16/16. En 1.940 documentos completos, `ja` bajó 3.193→2.943 grafemas desconocidos (−250; 646,88→596,23/1.000), tramos 1.056→1.045. Global 21.834 desconocidos y 4.348 tramos. No cambia ningún gate ni el estado de interpretación.

**DATA-90 validado (2026-12-02):** 12 candidatos chinos añadidos a partir de secuencias residuales; código 0.6.7; CI success [47002939018](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47002939018), Área 2 1.070/1.070, Área 3 2.243/2.243, integración 16/16. En 1.940 escritos completos, `zh` bajó 13.486→13.138 grafemas desconocidos (−348; 722,84→704,19/1.000); tramos 2.591→2.639. Global 22.084 desconocidos, 4.359 tramos.

**DATA-91 japonés en CI:** ocho candidatos desde 40 escritos (`ja`/`ja-JP`), split 29 train / 11 holdout. Código 0.6.8; CI integral pendiente. Baseline `ja` 3.193/4.936 grafemas desconocidos y 1.056 tramos. No cambia ningún gate ni se inicia interpretación.

**Última entrega DATA-89 (2026-12-02):** 35 candidatos chinos extraídos de 180 escritos en nueve tags (148 train / 32 holdout); `source-text-units.ts` 0.6.6. CI success [Área 2→3 47002401925](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47002401925) y [cross-area 47002401890](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47002401890): Área 2 1.067/1.067, Área 3 2.243/2.243, integración 16/16. En 1.940 escritos completos, `zh` bajó 15.252→13.486 grafemas desconocidos (−1.766; 817,49→722,84/1.000); tramos 2.288→2.591. Global 22.432 desconocidos y 4.311 tramos. No cambia ningún gate ni el estado de interpretación.

**Última entrega DATA-88 (2026-12-02):** se amplió `source-text-units.ts` a **0.6.5** con cinco candidatos tailandeses minados sobre 40 escritos propios (`th` y `th-TH`), split FNV-1a 32 train / 8 holdout. Se añadieron pruebas de unidad, spans UTF-16, abstención de tramos desconocidos y recorrido del handler DAG. Commits de código/pruebas: `bedefcf6`, `16d1a05`, `5b2876d`. CI confirmada en [Área 2→3 run 47001626089](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001626089) y [cross-area run 47001626254](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001626254): Área 2 1.064/1.064, Área 3 2.243/2.243, integración 16/16; 1.940/1.940 escritos completos, 0 parciales. En `th`, grafemas desconocidos 6.177→5.753 (−424; 819,99→763,71/1.000), tramos 622→664; global 24.622→24.198 grafemas desconocidos. No cambia ningún gate ni el estado de interpretación.

**Corte vigente de la última entrega (2026-12-02):** paquete Área 2 **0.17.0**. DATA-52 conecta la adquisición de superficie a la ejecución DAG y demuestra el recorrido técnico por los **30 perfiles base**; CI de HEAD `40ec48c16b009675a95efe5e849bf936deb0fabb`: 1.019/1.019 tests de Área 2 aprobados. Esto eleva RUNTIME-30 a 30/30 solo para adquisición superficial base, no para reglas de todas las variantes regionales ni extracción lingüística integral. **G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; corpus humano/gold acreditado = 0; interpretación BLOQUEADA.**

**Estado:** paquete autónomo v0.12.32. Prioridad rectora P0: obtención real de datos narrativos en los 30 idiomas antes de interpretar. **G-EXTRACT-30 de Área 2: NO SUPERADA / BLOQUEADA (0/30 idiomas con adquisición integral validada); G-DATA-30 de Área 1: 0/30 paquetes completos acreditados; Fase 2 de interpretación: BLOQUEADA.** Área 1 incorporó 30 plantillas propias, pero la auditoría declara que sus recursos permanecen vacíos (`resources: []`), por lo que no se acreditan paquetes reales. Área 2 dispone de prototipos parciales de estructura superficial, puntos de código, grafemas y unidades ortográficas para muestras de los 30 códigos; el observador combinado está en versión 0.2.0; faltan corpus auténticos, variantes, gold, métricas y cobertura DATA-01…DATA-12. No se considera validado ningún idioma integralmente.

**CI global verificada en el commit `23a12e7b296d50d5ca526db9754bfac367062de0` (run #46551179618):** typecheck/build de las tres áreas aprobado; Área 1 **886/886**, Área 2 **1115/1115**, Área 3 **689/689** e integración cruzada real **21/21**. CI específica Área 2→3 en el mismo snapshot: Área 2 **1115/1115**, Área 3 **689/689** e integración 2→3 **15/15**. Todas esas suites pasaron. La CI acredita consistencia técnica del snapshot, no la validez lingüística de los 30 idiomas ni G-DATA-30/G-EXTRACT-30.
**Identificador:** narrative-intelligence  
**Versión del paquete:** 0.12.63
**Versión del conjunto de handlers:** 0.11.0
**Registro de módulos:** 0.6.0  
**Versión del contrato de integración:** 1.0.0  
**Última actualización:** 2026-12-01

## Prioridad máxima vigente — adquisición propia en 30 idiomas

**Orden del propietario:** desarrollar el procesamiento real de datos en los 30 idiomas trabajando exclusivamente en 2/.

- **PROFILE-30: 30/30** perfiles propios en código y consumidos por los extractores.
- **PROFILE-CHECK-30:** prueba de escritura esperada para los 30 idiomas; los nuevos casos de mismatch/mezcla/sin letras están añadidos. La suite del HEAD corregido sigue pendiente de resultado.
- **G-EXTRACT-30: 0/30** validación integral con corpus humano/gold, anotación, revisión y métricas.
- **Corpus humano/gold acreditado: 0.** Los fixtures propios son sintéticos y no se cuentan como corpus.
- **Interpretación profunda:** no priorizar hasta tener datos de adquisición suficientes y evaluación real.

Ningún contador de esta carpeta depende de RUNTIME-30 o G-DATA-30 de otra carpeta. El desarrollo de perfiles, observadores, segmentadores, intake, almacenamiento y pruebas se realiza dentro de 2/, sin modificar carpetas ajenas.

**DATA-40 implementado:** source-language-acquisition-profiles.ts contiene 30 perfiles con escrituras esperadas, direcciones y estrategias de unidades. source-surface-observations.ts calcula el ajuste sobre los puntos de código realmente observados; source-text-units.ts despacha la estrategia desde el perfil y devuelve languageProfileId y versión. El texto original y los offsets se conservan. Mismatch o mezcla son avisos verificables, no sustituyen una detección de idioma ni implican error de ingestión.

La siguiente brecha es propagar languageFit a los recibos de lote, ampliar pruebas de variantes/escrituras mixtas y especializar las reglas de extracción por idioma.

## Alcance
Construir el subsistema que comprende y organiza lo que ocurre en la obra con evidencias exactas, procedencia, límites y ambigüedades visibles.

## Estado de capacidades

| Capacidad | Estado | Evidencia / ubicación | Pendiente |
|---|---|---|---|
| Instrucciones y límites de trabajo | Implementado | INSTRUCCIONES_IA.md | Revisar en cada sesión |
| Contrato común | Definido | CONTRATO_INTEGRACION.md | Mantener compatibilidad |
| Inventario del motor narrativo existente | Parcial | docs/AUDITORIA_INICIAL.md | Auditoría funcional completa |
| Paquete autónomo TypeScript/ESM | Implementado en código | package.json, tsconfig.json | Ejecutar instalación y build |
| Tipos del contrato y adaptador | Implementado en código | src/contracts.ts, src/adapter.ts, src/index.ts | Fixtures de integración |
| Validación de instantáneas y solicitudes | Implementada en código; validación JSON estricta con límites agregados | src/evidence.ts, tests/evidence.test.mjs | Confirmar typecheck/build/suite en CI del commit 0.12.15 |
| Evidencia exacta UTF-16 | Implementado en código | src/evidence.ts | Ampliar casos históricos y grandes |
| Vinculación literal nombre/alias | Implementado en código | src/entity-mentions.ts | Pruebas Node y cobertura Unicode adicional |
| Ambigüedad por homónimos | Implementado en código | src/entity-mentions.ts, src/descriptive-mentions.ts | Revisión humana y persistencia futura |
| Propuestas de descripciones en aposición | Implementado en código; pruebas añadidas | src/descriptive-mentions.ts | Ampliar gramática y validar el paquete completo |
| Vinculación de descripciones aprobadas entre documentos | Extractor y handler DAG nativos; 23 pruebas del extractor y 4 escenarios de integración | src/reviewed-descriptive-references.ts, src/built-in-handlers.ts | Validar en suite completa y conectar proveedor de revisión/snapshots; aprobación humana obligatoria |
| Antecedentes pronominales explícitos | Extractor, handler DAG y proyección versionada del resultado del productor implementados; 21 pruebas unitarias y 14 pruebas del adaptador definidas | src/pronoun-antecedents.ts, src/built-in-handlers.ts, src/dialogue-participant-assignments-adapter.ts | Ejecutar CI de 0.12.8 e integración end-to-end del productor real→proyección→Área 2→Área 3 con el mismo snapshot; autenticar la identidad del productor en el host |
| Cláusulas relativas parentéticas y restrictivas | Parcial; 11 pruebas nuevas añadidas en la ampliación 0.2.0 | src/relative-clause-candidates.ts | Mejorar cobertura/precisión por corpus y ejecutar la suite real del paquete |
| Sujetos compartidos en predicados coordinados | Implementado parcialmente; 22 pruebas aisladas definidas | src/shared-subject-candidates.ts | Ampliar el inventario por variante, evaluar precisión/recobrado y conectar una capa sintáctica validada |
| Elipsis verbal por gapping preposicional | Implementado parcialmente; 30 pruebas definidas, no ejecutadas | src/verbal-ellipsis-candidates.ts | Ejecutar suite real, evaluar falsos positivos/negativos y ampliar solo con fixtures revisados |
| Sujeto gramatical implícito de primera persona | Implementado parcialmente; 63 pruebas definidas, no ejecutadas | src/implicit-subject-candidates.ts, docs/IMPLICIT-SUBJECT-RELATIONS-0.12.1.md | Ejecutar suite real; evaluar precisión/recobrado con corpus revisado; integrar solo con sintaxis validada y no resolver identidad sin evidencia |
| Adaptador de entrada del modelo canónico TXT/Markdown | Implementado parcialmente; 42 pruebas definidas, no ejecutadas | src/canonical-document-adapter.ts | Ejecutar suite real y pruebas cruzadas con modelo v1.0.0 de Carpeta 1; acordar suministro de idioma |
| Extracción de nombres no catalogados | Pendiente | — | Diseñar candidato nominal con evidencia |
| Correferencia y diálogo | Pendiente en este paquete | — | Adaptación independiente con fixtures |
| Acciones, eventos y relaciones | Parcial 0.12.26 | `src/narrative-object-event-mentions.ts`, `src/narrative-object-event-graph.ts`, `src/built-in-handlers.ts` | Eventos de objetos confirmados por revisión y grafo por documento/proyecto; ampliar tipos de evento/roles, temporalidad entre documentos, estados y conocimiento; precisión/recobrado por corpus |
| Grafo narrativo e historial | Parcial 0.12.27 | `src/narrative-action-relation-graph.ts`, `src/narrative-action-relation-graph-history.ts`, `src/narrative-action-relation-graph-history-store.ts`, `src/narrative-object-event-graph.ts`, `src/narrative-graph-envelope.ts` | Sobre 1.0.0 contiene ambas familias por separado y valida metadatos/estructura; sigue siendo programático y efímero, no integra el DAG ni el historial CAS; falta backend durable, auth/retención, estados, conocimiento, tiempo y otras familias |
| Adaptador de libro canónico multi-documento | Implementado parcialmente; 42 pruebas definidas, no ejecutadas | src/canonical-book-adapter.ts | Ejecutar suite real y prueba cruzada con buildCanonicalBookModel de Carpeta 1 en mismo snapshot |
| Adaptador de resultado EPUB canónico | Implementado parcialmente; 26 pruebas definidas, no ejecutadas | src/canonical-epub-import-adapter.ts | Ejecutar suite real y prueba cruzada con buildCanonicalEpubImport de Carpeta 1 en mismo snapshot |
| Registro versionado de extractores | Implementado en código; versión 0.6.0, incluye descriptores de grafo de eventos | src/extractor-registry.ts, tests/extractor-registry.test.mjs | Completar costes medidos y evaluación por corpus |
| Planificador DAG de ejecución (solo plan) | Implementado en código; esquema 0.2.0, 25 pruebas definidas, no ejecutadas | src/execution-planner.ts, tests/execution-planner.test.mjs, docs/PLANIFICADOR_DAG_Y_ARTEFACTOS-0.12.3.md | Validar ejecución y cerrar el contrato de handlers |
| Ejecutor secuencial DAG | Implementado en código; 35 pruebas definidas, no ejecutadas | src/execution-runner.ts, tests/execution-runner.test.mjs, docs/EJECUTOR_SECUENCIAL_DAG_Y_HANDLERS-0.12.4.md | Validar dispatch/handlers en runtime y agregar persistencia/reanudación |
| Handlers nativos de primera parte | 21 módulos conectados; conjunto 0.11.0; incluye proyección/agregación de eventos de objetos | src/built-in-handlers.ts, tests/built-in-handlers.test.mjs, tests/object-event-graph-handler.test.mjs | Validar en CI del SHA final y autenticar/versionar el productor en el host |
| Auditoría de extracción por dominio | Adaptador host 0.2.0 registrado en DAG; handler inyectable, budgets, entradas versionadas y artefacto wire | src/domain-extraction-audit-adapter.ts, tests/domain-extraction-audit-adapter.test.mjs, tests/domain-extraction-audit-handler.test.mjs, docs/PLANIFICACION_Y_HANDLER_AUDITORIA_DOMINIO-0.12.14.md | Conectar el callback real y suministrar evidencias de los nueve dominios; autenticar procedencia |
| Adaptador público | Versión 0.12.27; anuncia sobre transversal programático de familias de grafo | src/adapter.ts, src/index.ts | El sobre aún no es operación del adaptador ni etapa DAG; ejecutar integración runtime con productores reales y Carpeta 3 |
| Adaptador de asignaciones de participantes | Versión 0.2.2; invoca callback host y admite tramos UTF-16 absolutos literales | src/dialogue-participant-assignments-adapter.ts, tests/dialogue-participant-assignments-adapter.test.mjs | Probar el callback real en E2E 1→2→3 y autenticar su procedencia |

## Primera capacidad implementada

discoverEntityMentions vincula formas canónicas y alias del catálogo con apariciones del texto. Normaliza grafemas a NFC/minúsculas y mantiene un mapa a los offsets originales UTF-16. Cada hallazgo incluye fragmento literal, documento, revisión, candidatos y tipo de coincidencia. Si la forma coincide con varias fichas, devuelve ambiguous y conserva todos los IDs.

discoverDescriptiveMentionCandidates detecta aposiciones nominales con determinante que siguen inmediatamente a un nombre catalogado y están delimitadas por coma o raya. Emite la evidencia del ancla y de la descripción por separado. El resultado permanece en estado candidate (o ambiguous cuando el nombre ancla pertenece a varias fichas), no incorpora la descripción al catálogo ni confirma que sea un atributo verdadero.

discoverReviewedDescriptiveReferences busca formas descriptivas aprobadas en capítulos posteriores. Cada forma base puede declarar variantes morfológicas anidadas, pero cada variante exige su propio estado approved, reviewId, fecha y evidencia literal exacta de una instantánea comprobada. Las dimensiones morfológicas (género, número, grado, persona, tiempo u otra) son metadatos declarados en la revisión; el motor no conjuga ni genera formas. Normaliza Unicode y espacios sin perder los offsets UTF-16. Las formas compartidas producen ambigüedad y la coincidencia nueva sigue siendo candidate. No infiere paráfrasis, no confirma identidades y no modifica el manuscrito.

discoverPronounAntecedentCandidates evalúa antecedentes nominales anteriores de pronombres ya identificados por una capa previa. Limita candidatos al mismo párrafo y a una ventana UTF-16 configurable, conserva la mención más cercana de cada personaje y devuelve single-candidate, ambiguous o insufficient-evidence. No detecta pronombres por sí solo ni valora género, número o función sintáctica: una correferencia nunca se confirma automáticamente.

discoverRelativeClauseCandidates detecta cláusulas relativas parentéticas y un subconjunto restrictivo heurístico tras una mención catalogada. Conserva evidencias separadas de ancla, conector y cláusula. Los resultados siguen siendo candidate/ambiguous; el límite restrictivo se estima mediante señales léxicas y no es análisis sintáctico.

El paquete no realiza búsqueda difusa, no crea entidades ni fusiona identidades. Es un conjunto inicial de vinculadores de evidencia, no un extractor semántico completo.

## Límites de recursos

- Texto documental: 2.000.000 unidades UTF-16.
- Evidencia: 10.000 unidades UTF-16.
- Catálogo: 5.000 entidades, 100 alias por entidad y 10.000 formas globales.
- Patrón: 250.000 unidades.
- Hallazgos nominales por llamada: 10.000.
- Propuestas descriptivas por llamada: 2.000 por defecto, máximo configurable de 5.000.
- Perfiles revisados: 5.000; 100 formas aprobadas por perfil (base y variantes sumadas); máximo 20 variantes por forma base; 20.000 formas aprobadas agregadas.
- Instantáneas históricas de procedencia: 500 adicionales; 25.000.000 unidades UTF-16 agregadas.
- Coincidencias descriptivas por llamada: 2.000 por defecto, máximo configurable de 5.000; patrón máximo de 250.000 unidades.
- Referencias pronominales por llamada: 5.000; evaluaciones por llamada: 5.000.
- Ventana de antecedentes: 1.200 unidades UTF-16 por defecto; máximo configurable de 20.000; limitada al mismo párrafo.
- Cláusulas relativas: 2.000 por defecto, máximo 5.000; longitud del inciso 240 unidades UTF-16 por defecto, máximo 600; menciones de ancla limitadas por el buscador nominal a 10.000.
- El truncamiento genera estado partial, warning y omisión explícita.

## Validación real — CI de 0.12.7

**<badge>CI aprobado para Áreas 1–2–3</badge>**

La ejecución [Area 2-3 narrative integration #46349815087](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349815087), sobre el commit `f152968fa533bbe8045a7a79ea0f8f4483904133`, terminó correctamente:

- Instalación de dependencias para Áreas 2 y 3: correcta.
- Typecheck y build de ambas áreas: correctos.
- Suite de Área 2: **421/421 aprobadas, 0 fallidas**.
- Suite de Área 3: **648/648 aprobadas, 0 fallidas**.
- Integración real Área 2 → Área 3: **8/8 aprobadas, 0 fallidas**.

La ejecución global [Cross-area contract integration #46349815083](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349815083), sobre el mismo commit, terminó con success:

- Typecheck/build de las tres áreas: correctos.
- Suite de Área 1: **390/390 aprobadas**.
- Suite de Área 2: **421/421 aprobadas**.
- Suite de Área 3: **648/648 aprobadas**.
- Integración cruzada 1→2→3: **14/14 aprobadas**.

El HEAD actual de `main` es `e52c83df85ba33b3618bda6e0e8d95805cbeea21`. La comparación con el commit validado confirma que los cambios posteriores afectan solo las áreas 1 y 3; no hay cambios posteriores en código ni pruebas de Área 2. El árbol de Área 2 contiene **421 pruebas en 15 archivos**; `tests/built-in-handlers.test.mjs` contiene 31.

Los workflows actuales cubren las rutas `2/**`:
- `.github/workflows/area-2-3-integration.yml`: Áreas 2/3.
- `.github/workflows/areas-1-2-3-integration.yml`: Áreas 1/2/3.

**Límites funcionales aún no cerrados:** la prueba 2→3 valida el consumo de resultados de Área 2, pero falta ejecutar en una misma prueba el productor real `resolveNarrativeDialogueParticipants`, proyectar su salida al envelope wire 1.0.0 y entregarla al handler de Área 2 y al consumidor de Área 3 con el mismo snapshot/revisión. El runner sigue registrando artefactos iniciales como `producedBy: caller`; el host debe autenticar el productor. También falta ejecutar libro/EPUB con productores reales de Área 1 y adaptadores de Área 2.



## Objetivo multilingüe oficial — 30 idiomas

Meta adoptada: comprensión narrativa verificable en los 30 idiomas definidos en docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md. **Estado actual: no implementado ni validado para los 30 idiomas.** El paquete actual tiene capacidades experimentales iniciales en menciones, referencias descriptivas, pronombres y cláusulas relativas. Algunos patrones relativos incluyen español, portugués e inglés; esto no equivale a cobertura integral de esos idiomas ni a soporte de los otros 27. Entidades, coreferencia, eventos, diálogo y relaciones requieren perfiles y pruebas por idioma. Las variantes y transliteraciones tampoco se consideran resueltas.


## Reorganización integral — estado
Se adopta `docs/ARQUITECTURA_DESARROLLO_INTEGRAL.md` como mapa coordinado. Es una actualización documental: no afirma que el orquestador integral ni los 30 idiomas estén implementados. Cada capacidad conserva su estado hasta superar G0–G6.


## 2026-11-29 — Backlog maestro integral
Se incorporó `docs/INVENTARIO_MAESTRO_CAPACIDADES.md` (copia sincronizada en 1/2/3), `docs/MATRIZ_COBERTURA_30_IDIOMAS.md` y `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`. El inventario incluye extracción de menciones, entidades, coreferencia, acciones, eventos, diálogo, relaciones, estados, tiempo, conocimiento, causalidad, objetos, lugares, ideas, contradicciones, grafo y orquestación. La documentación define pendientes; no implementa capacidades ni certifica pruebas. Las instrucciones y el plan ahora obligan a consultar estos documentos antes de seleccionar trabajo.


## Actualización técnica — 2026-11-29 — Cláusulas relativas 0.2.0

Se amplió `discoverRelativeClauseCandidates` para clasificar los hallazgos como `parenthetical` o `restrictive`, conservar el delimitador de apertura (o `null` si no existe) y reconocer conectores relativos preposicionales de varias palabras en ES/PT/EN. El subconjunto restrictivo estima la frontera ante el segundo predicado finito; no realiza análisis sintáctico ni confirma el contenido.

Se incorporó abstención explícita cuando el idioma es `und`: resultado `partial` sin hallazgos, con advertencia y omisión, evitando transferir reglas de un idioma a otro. Se mantienen los límites existentes, las evidencias UTF-16 independientes y los estados candidate/ambiguous. El adaptador anuncia la capacidad ampliada y el paquete/adaptador avanzan a 0.6.0; el contrato compartido permanece en 1.0.0. En una revisión posterior del código se corrigió el reconocimiento del espacio horizontal entre un auxiliar inglés y su participio.

**Comprobación realizada en esta sesión:** se confirmó disponibilidad de Node 22.16.0, npm 10.9.2 y TypeScript global 5.8.3. No se ejecutó el módulo 0.2.0 ni la suite de `2/`: no hay checkout local y `git ls-remote` falló por falta de resolución DNS de `github.com`. Por tanto, typecheck, build, tests del módulo y suite completa quedan pendientes; no se atribuye un resultado de 24/24 al código de este commit. El workflow actual tampoco se activa con cambios bajo `2/`.

**Riesgo pendiente:** la extracción restrictiva usa dos predicados léxicos para estimar el límite. Los falsos positivos/negativos son posibles, especialmente con nombres verbales, perífrasis, elipsis, coordinación o subordinación. No se debe consumir este hallazgo como hecho confirmado.


## Sujetos compartidos — versión inicial 0.1.0

`discoverSharedSubjectCandidates` propone relaciones de sujeto compartido en coordinaciones directas y acotadas. Requiere un ancla de persona al inicio de la oración, el primer verbo finito inmediatamente después del nombre y uno o más verbos siguientes tras una conjunción reconocida, sin sujeto/adverbio/pronombre textual entre conjunción y verbo. Admite los perfiles experimentales ES/PT/EN. Cada candidato conserva el ancla, cada predicado y cada conjunción como evidencia independiente; los nombres homónimos producen ambiguous.

**Límites:** el inventario verbal es cerrado; no es un parser sintáctico. No detecta sujetos compartidos con constituyentes interpuestos, coordinación compleja, sujetos nuevos fuera del catálogo, ni elipsis verbal libre. La salida no confirma correferencia ni acciones. Si el idioma es und, la operación se abstiene con partial.

**Validación de esta tanda:** el módulo exacto se compiló en un harness aislado con `tsc -p tsconfig.json` y las 22 pruebas nuevas terminaron 22/22 aprobadas (0 fallidas) en Node 22.16.0. El harness utilizó dobles simplificados para contratos, evidencia y descubrimiento nominal; valida el algoritmo y sus tipos frente a esos contratos, pero **no equivale a ejecutar el paquete real**. La primera ejecución detectó un offset de conjunción incorrecto; se corrigió y la repetición pasó 22/22. Permanecen pendientes `npm install`, typecheck/build/tests sobre `2/` con TypeScript 5.9.x y la suite completa. El checkout no fue posible por fallo DNS al resolver github.com.


**Versión:** paquete/adaptador 0.7.0; contrato compartido 1.0.0 sin cambios.


## Elipsis verbal — implementación experimental 0.1.1

La operación discoverVerbalEllipsisCandidates propone candidatos para gapping preposicional: sujeto personal catalogado + verbo finito reconocido + complemento preposicional; luego conjunción + otro sujeto personal catalogado + complemento con preposición de la misma clave normalizada. Se conservan las formas contractas literales y sus evidencias separadas. La versión inicial contempla inventarios cerrados experimentales ES/PT/EN y se abstiene con partial para und.

El hallazgo conserva evidencia de los dos sujetos, predicado antecedente, las dos preposiciones, los dos complementos y la conjunción. La versión 0.1.1 añade abstenciones ante terceras menciones personales catalogadas en la oración y ante un segundo verbo reconocido en el primer miembro. No crea evidencia ficticia del material ausente: omittedPredicateEvidence es null y reconstructionStatus es not-reconstructed. El módulo nunca inserta ni reconstruye el predicado. Si cualquier sujeto tiene homónimos, el candidato es ambiguous.

**Límites:** el paralelismo preposicional y la falta de un verbo reconocido no demuestran por sí solos una elipsis. El algoritmo no es parser sintáctico, no reconstruye el verbo y no cubre otros tipos de gapping, elipsis en diálogo ni sujetos no catalogados. Una forma verbal/preposición fuera del inventario provoca omisión.

**Pruebas definidas:** 30 tests en tests/verbal-ellipsis-candidates.test.mjs. No se han ejecutado ni en paquete real ni en harness aislado. npm install, typecheck, build, suite Node e integración siguen pendientes por falta de checkout y fallo DNS de github.com.

**Versión:** paquete/adaptador 0.8.1; extractor de elipsis verbal 0.1.1; contrato de integración 1.0.0 sin cambios.


## Sujeto gramatical implícito de primera persona — versión 0.1.2

La operación discoverImplicitSubjectCandidates identifica formas finitas enumeradas de primera persona singular/plural al inicio de oración en español y portugués. La comparación normaliza NFC/minúsculas, pero conserva la grafía, el fragmento y los offsets UTF-16 originales.

El resultado solo propone la persona gramatical. No identifica entidad, narrador, autor ni participantes de un grupo: referentEntityIds permanece vacío y referentResolution es unresolved. Se excluyeron deliberadamente «di» (imperativo español), «ri» (imperativo portugués) y «vi» (posible número romano VI) por homografía/ambigüedad. El perfil no cubre inglés.

**Límites:** formas cerradas y experimentales; no detecta sujetos omitidos después de adverbios, en subordinadas ni formas de segunda/tercera persona. Una cita, título o fragmento también puede iniciar con verbo. Los resultados son candidate y requieren revisión sintáctica/contextual.

**Pruebas definidas:** 26 casos positivos/negativos, español/portugués, singular/plural, mayúsculas, acentos NFC/descompuestos, offsets UTF-16, sujeto explícito, adverbio inicial, homógrafos excluidos, idioma no soportado, presupuestos, determinismo y adaptador. No se han ejecutado.

**Validación:** no se dispone de checkout local; en este entorno git ls-remote falla al resolver github.com. No se han ejecutado typecheck/build/tests del paquete 0.9.0 ni un harness aislado para este módulo.

**Versión:** paquete/adaptador 0.9.0; extractor 0.1.2; contrato común 1.0.0 sin cambios.


## Adaptador de entrada del documento canónico — versión 0.1.0

Se implementó `adaptCanonicalTextDocument` para convertir el modelo wire canónico TXT/Markdown 1.0.0 en una instantánea narrativa local y conservar índice estructural, orden de lectura, fuente, mapa byte↔UTF-16, integridad, incidencias y procedencia. Los tipos se espejan localmente; no hay imports desde Carpeta 1 ni cambio del contrato común.

La entrada valida esquema/contrato, identidad/revisión, formato TXT/MD, texto, Unicode, mapa y puntos de control, nodos, árbol, padre/hijo, offsets/extractos, lectura terminal, atributos e integridad. Los resultados se congelan. El estado partial, incidencias y omisiones se propagan. No se trunca texto ni se omiten nodos por presupuesto: las entradas que exceden los límites se rechazan.

**Idioma:** el modelo canónico no declara idioma. Solo se acepta un idioma explícito (es/pt/en/und) o se usa und con advertencia. No se infiere a partir de nombre/texto. La API anuncia el contrato de entrada por separado de operaciones narrativas.

**Pruebas definidas:** 42 casos, incluyendo un fixture estructural de Markdown con encabezado, separadores y lista, verificación de líneas reales y orden preorden; no ejecutadas. No se han ejecutado typecheck/build/tests de paquete ni prueba cruzada real.

**Versión:** paquete/adaptador 0.10.0; adaptador canónico 0.1.0; contrato común 1.0.0 sin cambios.


## Integración multi-documento pendiente

Carpeta 1 ha publicado `CanonicalBookModel` 1.0.0, que compone referencias documentales y contenedores editoriales explícitos. La versión 0.10.0 de Área 2 todavía recibe un `CanonicalTextDocumentModel` por llamada, no un libro entero. Se mantiene como tarea pendiente implementar el adaptador de libro y validar que cada `documentRef` corresponda a un modelo documental suministrado; los títulos y contenedores deben conservar procedencia y evidencia. No se deben convertir encabezados en capítulos sin metadatos o declaración explícita.


## Adaptador de libro canónico multi-documento — versión 0.1.0

Se implementó `adaptCanonicalBook` para consumir `CanonicalBookModel` 1.0.0 junto con los modelos documentales referenciados. La salida conserva la jerarquía book/volume/part/chapter/document, referencias contrastadas, procedencia, `readingOrder` editorial y resultados documentales en ese orden. No concatena textos ni infiere contenedores.

Valida identidad de libro/proyecto/revisión, root ID, IDs deterministas, exactamente un modelo documental por referencia, metadatos de `documentRef`, proyecto, jerarquía permitida, padres/hijos, orden de hermanos, preorden completo, `readingOrder`, evidencia literal UTF-16, procedencia, contadores y estado global. Rechaza las entradas por encima de presupuesto sin truncar.

**Idioma:** cada documento acepta idioma explícito o `und` con advertencia; no se infiere.

**Pruebas definidas:** 41 casos, no ejecutados. La suite incluye referencias ausentes/extra/duplicadas, revisiones y raíces divergentes, documentos parciales, procedencia/evidencia, jerarquía, orden, presupuesto, idioma, arrays adversos, inmutabilidad y determinismo.

**Validación pendiente:** typecheck/build/tests de paquete 0.11.0 y prueba cruzada real entre `buildCanonicalBookModel` de Carpeta 1 y `adaptCanonicalBook` de Carpeta 2. No se afirma integración final.

**Versión:** paquete/adaptador 0.11.0; adaptador de libro 0.1.0; contrato común 1.0.0 sin cambios.


## Adaptador de importación EPUB canónica — versión 0.1.0

Se implementó adaptCanonicalEpubImport para consumir un resultado EPUB 1.0.0 serializable de Carpeta 1. Se preservan libro, documentos en orden spine, metadatos de fuente, títulos, referencias XHTML, saltos de página y separadores intercapítulo. No abre binarios ni XHTML.

La validación contrasta conjunto/orden de documentos, root ID, bytes/longitudes UTF-16, rangos globales, evidencia de títulos, referencias y extractos por documento, offsets de marcado locales por recurso, page breaks, separadores globales, idioma y presupuestos. Los tags de idioma no reconocidos se conservan como metadata y se mapean a und, nunca por aproximación. Se admiten overrides explícitos por documento.

Se corrigió adaptCanonicalBook para preservar el estado global partial por omisiones no lineales aunque todas las referencias documentales estén complete; la causa no disponible se muestra como omisión, sin adivinar.

**Pruebas definidas:** 26 casos de interoperabilidad wire; no ejecutadas. El fixture refleja la forma y convenciones de los tests del constructor de Carpeta 1, pero no ejecuta el constructor real. No hay certificación runtime cruzada aún.

**Versión:** paquete/adaptador 0.12.0; adaptador EPUB de Área 2 0.1.0; adaptador de libro 0.1.0; contrato común 1.0.0 sin cambios.


## Sujeto implícito de primera persona y relación entre cláusulas — 0.12.1

Se portó a `main` la ampliación del extractor previamente desarrollada en una rama divergente, sin fusionar el historial de esa rama. La implementación reconoce formas enumeradas ES/PT al inicio de oración, tras coordinantes y tras subordinantes; conserva evidencia de marcador/verbo, offsets UTF-16, límites heurísticos de cláusula y comparaciones de número gramatical entre predicados principales/subordinados. Se anuncia la nueva capacidad en el adaptador y se conserva el contrato EPUB canónico.

**Versión:** paquete/adaptador 0.12.1; extractor 0.1.6; contrato común 1.0.0 sin cambios.

**Pruebas definidas:** 63 declaraciones en `tests/implicit-subject-candidates.test.mjs`. Incluyen ambigüedad de marcadores, sujetos explícitos, homógrafos, NFC/NFD, límites, offsets y relaciones. No ejecutadas.

**Límites:** el inventario es cerrado ES/PT. La segmentación de subordinadas usa primera coma o fin de oración, y no es un árbol sintáctico. Compatibilidad morfológica no demuestra correferencia ni cambio de personaje. No se declara identidad del narrador.

**Validación pendiente:** typecheck, build y suite Node en el checkout del paquete 0.12.1. El entorno disponible no ofrece checkout ejecutable del repositorio y la terminal no pudo resolver GitHub; los cambios se verificaron leyendo los archivos remotos, no ejecutándolos.


## Registro de extractores y auditoría de dependencias — 0.12.2

Se incorporó `NARRATIVE_MODULE_REGISTRY`, con consultas por ID, para describir 11 módulos existentes: ocho extractores y tres adaptadores de entrada. Cada entrada expone versión, operación/capacidades, entrada, salida, idiomas/perfil, dependencias internas/externas, presupuestos por defecto/máximos, archivo y cantidad de pruebas declaradas y estado de validación.

El registro toma las versiones y presupuestos de constantes de los módulos, congela la estructura y no ejecuta etapas ni resuelve dependencias por sí solo. El adaptador anuncia `narrative-extractor-registry.versioned-metadata`.

**Hallazgo importante:** `pronoun-antecedents` consume `ExplicitPronounReference[]`; no detecta pronombres desde el texto. Requiere un proveedor externo explícito. Los extractores de sujetos/elipsis/cláusulas conservan inventarios y heurísticas cerrados.

**Pruebas definidas:** 331 declaraciones en 12 archivos, incluidas 9 pruebas nuevas para el registro. Ninguna se ejecutó en esta tanda. Typecheck y build siguen pendientes.

**Versión:** paquete/adaptador 0.12.2; contrato común 1.0.0 sin cambios.


## Planificador DAG narrativo y artefactos — 0.12.3

Se incorporó un planificador solo-descriptivo con orden topológico por prerrequisitos de ejecución y artefactos. El registro separa `implementationDependencies` de `executionPrerequisites`; los imports/helpers no crean etapas. Un productor de artefacto solo se programa si fue solicitado expresamente; el proveedor único crea una arista automática y los proveedores múltiples requieren `artifactBindings`.

Los artefactos declarados disponibles se validan contra el `projectId`, la cobertura de todos los documentos solicitados y la revisión exacta por documento. El catálogo público `NARRATIVE_ARTIFACT_SCOPES` define 24 artefactos con alcance de proyecto o documental. El adaptador anuncia `narrative-execution-planner.dag-plan-only`; se conserva el contrato común 1.0.0.

**Versiones:** paquete/adaptador 0.12.3; registro 0.2.0; planificador 0.1.0.

**Pruebas definidas:** 353 declaraciones en 13 archivos, incluidas 23 pruebas del planificador y la prueba adicional de scopes del registro. Ninguna se ejecutó. Typecheck/build también pendientes.

**Límites:** el plan no ejecuta extractores ni certifica el payload/procedencia real; valida metadatos declarados. No calcula coste real, concurrencia, cancelación, backpressure, caché ni invalidación. Una etapa `schedulable` no está ejecutada.


## Ejecutor secuencial y handlers nativos — 0.12.7

Se conserva `executeNarrativeExecutionPlan` como ejecutor secuencial de dispatch explícito. El conjunto nativo `getBuiltInNarrativeHandlers` cubre ahora once módulos: tres adaptadores de entrada (documento, libro y EPUB) y ocho extractores (menciones de entidades, menciones descriptivas, perfiles descriptivos revisados, antecedentes pronominales, cláusulas relativas, sujeto compartido, elipsis verbal y sujeto implícito). El handler pronominal consume `narrative.dialogue-participant-assignments` del productor `narrative-dialogue-participant-resolution`, únicamente desde asignaciones `narrator-reported`.

El adaptador de libro consume modelo canónico más modelos documentales por referencia y genera snapshots en orden editorial. El adaptador EPUB recibe el sobre exacto `{status, result}` del productor `buildCanonicalEpubImport` de Área 1, valida el resultado completo y conserva spine, fuentes XHTML, saltos de página y separadores globales. Área 2 no vuelve a abrir ZIP ni a analizar XHTML.

El handler pronominal consume `narrative.dialogue-participant-assignments` del productor `narrative-dialogue-participant-resolution`, contrato wire 1.0.0. Solo acepta referencias unresolved asociadas a `participantSource: narrator-reported`; valida el envelope, productor, revisión, rol, offsets UTF-16 y extracto. No detecta pronombres en texto crudo ni confirma correferencia; las asignaciones siguen siendo candidatas.

Todos los handlers comprueban proyecto/revisión/cobertura, preservan evidencia y orden documental, y no emiten artefactos completos cuando el lote queda parcial. La salida parcial del adaptador EPUB (por ejemplo, spine no lineal omitido) tampoco se propaga como snapshot completo.

El host sigue seleccionando módulos, creando el plan, suministrando artefactos y llamando al ejecutor. No se descubren archivos ni se importan handlers dinámicamente.

**Control operativo:** reloj monotónico del caller, límite global de duración, `shouldStop()` cooperativo, cancelación latched, presupuesto agregado de payload y diagnósticos. El deadline no puede interrumpir un handler que no coopera o no retorna.

**Versiones:** paquete/adaptador 0.12.7; registro 0.2.0; planificador 0.2.0; ejecutor 0.1.0; conjunto de handlers 0.3.0; contrato de asignaciones 1.0.0; contrato común 1.0.0 sin cambios.

**Pruebas definidas y ejecutadas:** 421/421 aprobadas en CI para el paquete 0.12.7; 15 archivos, 35 pruebas del ejecutor y 31 pruebas de integración de handlers. Typecheck/build también aprobados en el workflow Área 2–3.

**Inventario nativo:** los once módulos del registro tienen handler, incluido `reviewed-descriptive-references`, que exige perfiles aprobados y snapshots históricos. El handler pronominal consume roles explícitos de asignaciones `narrator-reported`; no detecta pronombres crudos ni confirma identidad.

**Límites operativos:** no hay persistencia/reanudación, caché, concurrencia ni invalidación. El runner reconfirma la dependencia declarada, pero registra artefactos iniciales como `producedBy: caller`; no autentica criptográficamente quién generó las asignaciones. El handler valida forma, proyecto/revisión y evidencia literal, no la legitimidad del productor.


## Interoperabilidad de libro, EPUB, perfiles revisados y referencias pronominales — 0.12.7

**Libro:** `canonical.book-model` + `canonical.text-document-models-by-reference` → `adaptCanonicalBook` → snapshots editoriales, estructura de libro y metadatos de orden.

**EPUB:** `canonical.epub-import-result` contiene el envelope de Área 1 `{status, result}`; el handler llama a `adaptCanonicalEpubImport`, comprueba que el estado externo y el interno coinciden y conserva spine, referencias, paginación y separadores sin reabrir el archivo.

**Pronombres:** `narrative.dialogue-participant-assignments` contiene asignaciones serializadas del productor `narrative-dialogue-participant-resolution`, contrato wire 1.0.0. Solo se consumen referencias unresolved bajo `participantSource: narrator-reported`, con rol `speaker`/`addressee` y evidencia exacta. El resultado continúa siendo candidato no confirmado. El límite `MAX_PRONOUN_REFERENCES` se aplica agregado al documento, sumando spans de todas las asignaciones.

**Pruebas de integración:** `tests/built-in-handlers.test.mjs` contiene 31 declaraciones, con cobertura de perfiles revisados, libro, EPUB y asignaciones pronominales. El árbol `tests/` contiene 421 pruebas en 15 archivos; la suite ya pasó 421/421 en CI.


**Observación CI — 0.12.7:** los workflows específicos de Área 2 y de integración 1–2–3 ahora incluyen `2/**`; véanse los resultados reales registrados en la sección de validación.


## Perfiles descriptivos revisados — handler 0.12.7

El conjunto nativo 0.3.0 incorpora el undécimo handler: `reviewed-descriptive-references`. Consume `review.reviewed-descriptive-profiles` y `narrative.source-snapshots`, exige aprobación humana explícita, reviewId/fecha, evidencia literal y snapshot histórico exacto. Las variantes requieren aprobación/evidencia propias. La mención en el documento actual sigue siendo candidata o ambigua; no se promueve a canon.

El handler aplica límites efectivos de perfiles, etiquetas, variantes, fuentes, texto histórico, forma individual, patrón de búsqueda escapado y matches. Si un documento queda parcial, no se emite el artefacto para ningún documento del lote.

**Disponibilidad:** los once IDs registrados tienen handler nativo y `getUnavailableBuiltInNarrativeHandlerModuleIds()` devuelve lista vacía. La disponibilidad de handler no autentica los proveedores externos; el host debe validar el origen de las revisiones humanas y las asignaciones de participantes.


## Validación integrada actual — 2026-11-30

- Workflow Área 2→3 [#46349113267](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349113267): typecheck/build aprobados; Área 2 **421/421**, Área 3 **628/628**, E2E **8/8**.
- Workflow 1→2→3 [#46349113256](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349113256): typecheck/build de las tres áreas aprobados; Área 2 **421/421**; E2E **14/14**.
- El runner mantiene el plan versionado con revisiones documentales explícitas y valida los proveedores de artefactos antes de invocar handlers.


## Revalidación posterior — 2026-11-30

- Workflow Área 2→3 [#46349473375](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349473375): typecheck/build aprobados; Área 2 421/421; Área 3 **639/639**; E2E 2→3 **8/8**.
- Workflow 1→2→3 [#46349473483](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349473483): typecheck/build de las tres áreas; Área 1 390/390; Área 2 421/421; Área 3 639/639; E2E **14/14**. Todo aprobado.


## Revalidación vigente — 2026-11-30

- Workflow 2→3 [#46350028106](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350028106): Área 2 421/421, Área 3 650/650, E2E 8/8; typecheck/build aprobados.
- Workflow 1→2→3 [#46350028099](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350028099): Área 1 391/391, Área 2 421/421, Área 3 650/650, E2E 14/14; typecheck/build aprobados.


## Último snapshot completo — 2026-11-30

- CI 2→3 [#46350191704](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350191704): Área 2 421/421, Área 3 651/651, E2E 2→3 **8/8**, typecheck/build aprobados.
- CI 1→2→3 [#46350191765](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350191765): Área 1 391/391, Área 2 421/421, Área 3 651/651, E2E **14/14**, typecheck/build aprobados.


## Invocación host del productor de participantes — 0.12.9

El adaptador público `src/dialogue-participant-assignments-adapter.ts` conserva su función de proyección y ahora incorpora `invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact`. El host puede inyectar la función productora como callback; el adaptador prevalida todos los snapshots e inputs del lote y exige igualdad de projectId, documentId, revision y texto completo antes de invocar ningún callback. Devuelve un artefacto listo para el planificador con mapa de revisiones y payload wire 1.0.0. La función real del motor anfitrión no se invocó en estas pruebas.

Se conservaron 13 pruebas del contrato wire en `tests/dialogue-participant-assignments-contract.test.mjs` y se añadieron 12 pruebas de invocación/preflight en `tests/dialogue-participant-assignments-adapter.test.mjs`, incluida una ejecución de extremo a extremo dentro de Área 2: productor fixture inyectado → adaptador público → artefacto inicial → planificador/runner → handler pronominal nativo. Comprueba el candidato de antecedente y conserva `not-confirmed`; otra prueba verifica que `limit-reached` produce `partial` y no artefactos incompletos. El lote admite varios documentos del mismo proyecto y se rechazan documentos repetidos, proyectos cruzados, revisiones o textos discordantes, referencias impropias, evidencia alterada e IDs/spans duplicados.

**Pendiente externo:** el productor real vive fuera de `2/`; estas pruebas usan un productor fixture. No se ha afirmado que el callback haya ejecutado el módulo real ni el adaptador de Área 3. El pipeline anfitrión debe importar/injectar el resolvedor real y conectar Área 3 con exactamente el mismo snapshot. El runner no autentica criptográficamente el proceso de origen (`producedBy: caller`).

**Versiones:** paquete/adaptador público 0.12.9; adaptador de asignaciones 0.2.0; wire de asignaciones 1.0.0; handlers 0.3.0; registry/planner 0.2.0; runner 0.1.0; contrato común 1.0.0 sin cambios.

**Validación runtime de código — commit `a19e2d1653ab564db274968fd0fdfa899be22ebd`:** [CI Área 2→3 #46351286471](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46351286471), typecheck/build aprobados, Área 2 **444/444**, Área 3 **696/696**, integración 2→3 **8/8**; [CI global 1→2→3 #46351286474](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46351286474), typecheck/build de las tres áreas aprobados, Área 1 **405/405**, Área 2 **444/444**, Área 3 **696/696**, integración cruzada **14/14**. El commit contiene el código y las correcciones de compatibilidad; las ediciones documentales posteriores no cambian el código probado.


## Snapshot más reciente — 2026-11-30

- CI 2→3 [#46350594173](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350594173): Área 2 **434/434**, Área 3 669/669, E2E 2→3 8/8; typecheck/build aprobados.
- CI 1→2→3 [#46350594161](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350594161): Área 1 398/398, Área 2 434/434, Área 3 669/669, E2E 14/14; typecheck/build aprobados.
- Este snapshot posterior supera el registro previo de 419/421; en la ejecución más reciente no hubo fallos unitarios.


## 2026-11-30 — Proyección de asignaciones de participantes 0.12.8

- **Versión:** paquete/adaptador 0.12.8; proyector 0.1.0; wire contract 1.0.0; contrato común 1.0.0 sin cambios.
- **API pública:** `adaptNarrativeDialogueParticipantResolution({ documents: [{ snapshot, result }] })`.
- **Resultado:** envelope `narrative.dialogue-participant-assignments` listo para el DAG; conserva documentId, revision, producer status, processedInterventions y assignments reducidas a los campos usados por el handler.
- **Validación:** estructura real del resultado, proyecto/documento/revisión, IDs de assignment/intervención, rol, origen, reviewStatus, estado unresolved, spans UTF-16 exactos, duplicados, límite por documento y límites agregados del lote.
- **Origen:** solo refs unresolved bajo `participantSource: narrator-reported` se proyectan. La salida directa del productor no se ejecuta dentro del paquete; el host llama al productor y luego al proyector.
- **Límites:** 1.000 documentos; 5.000 assignments/documento; 50.000 assignments/lote; 5.000 refs/documento; 50.000 refs/lote; 10.000 candidatos por lista/asignación.
- **Pruebas nuevas:** 14 en `tests/dialogue-participant-assignments-adapter.test.mjs`; árbol estimado 435 declaraciones en 16 archivos (recuento pendiente de confirmar contra HEAD).
- **Validación histórica:** al registrar inicialmente 0.12.8 la CI estaba pendiente; queda superada por la validación 0.12.9 documentada arriba. La suite 0.12.7 (421/421) no se utiliza como evidencia de las versiones posteriores.
- **Documentación:** `docs/ADAPTADOR_ASIGNACIONES_PARTICIPANTES-0.12.8.md`, `docs/HANDLERS_NATIVOS_Y_CONTRATOS-0.12.8.md` y `docs/INTEROPERABILIDAD_DIALOGO_Y_ANTECEDENTES_PRONOMINALES-0.12.8.md`.


## Compatibilidad exacta del productor de participantes — 0.12.10

La lectura de la fuente real `base de datos/Motor-Literario/typescript/src/narrative-dialogue-participant-resolution.ts` confirmó una función síncrona cuyo input incluye proyecto/documento/revisión/texto, intervenciones, segmentos, entidades y opciones `baseOffset`/`maxAssignments`; el resultado contiene assignments, status y processedInterventions. El puente de Área 2 se ajustó a ese contrato sin importar la fuente externa.

**Implementado:** adaptador 0.2.1 y paquete 0.12.10. Antes de invocar, el puente exige texto del snapshot completo y `baseOffset` cero/ausente, valida listas densas y sus máximos (5.000 intervenciones, 5.000 segmentos, 10.000 entidades) y `maxAssignments` 1–5.000. Rechaza Promise/thenables porque el productor auditado es síncrono. Nuevo contrato de tipos interno `src/dialogue-participant-producer-host-contract.ts`; dos nuevas pruebas de regresión cubren offsets/budgets y callbacks async.

**Pruebas de Área 2:** 13 pruebas del contrato wire y 12 pruebas del adaptador/invocación; CI ejecutó la suite completa de Área 2 **446/446**. Typecheck/build incluyen el nuevo archivo TypeScript de compatibilidad.

**Pendiente externo:** el productor real sigue en propiedad del motor anfitrión. El host debe suministrar entrada de documento completo con offsets absolutos, importar la función real e inyectarla al adaptador y ejecutar el test real productor→Área 2→Área 3. La prueba local usa fixtures y no se declara E2E del productor real. Se documentó el cambio externo propuesto en `docs/PROPUESTA_INTEGRACION_HOST_PRODUCTOR_REAL-0.12.10.md`. No se modificó ninguna ruta fuera de `2/`.


## Resultado verificado de 0.12.10

- **Área 2→3:** [run #46351971146](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46351971146), success; typecheck/build de 2 y 3; suites 2 **446/446** y 3 **716/716**; integración 2→3 **8/8**.
- **Global 1→2→3:** [run #46351971178](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46351971178), success; typecheck/build 1/2/3; Área 1 **407/407**, Área 2 **446/446**, Área 3 **716/716**; integración cruzada **14/14**.
- **Alcance:** el código de Área 2 y su consumo 2→3 está validado por CI. El test del productor real no está dentro de estos workflows; los callbacks locales usan fixtures y la integración de `resolveNarrativeDialogueParticipants` real sigue pendiente del pipeline anfitrión.


## Contabilidad de recursos por etapa — 0.12.11

Se amplía `NarrativeStageExecutionResult` en el runner 0.2.0 con cuatro métricas: cantidad y volumen UTF-16 de artefactos de entrada, y cantidad y volumen UTF-16 de artefactos de salida completamente validados. El coste de entrada se atribuye a cada consumidor, de modo que un artefacto compartido cuenta de nuevo en cada etapa que lo recibe. Las salidas se miden aun cuando el handler informa `partial` y el runner las descarta. `durationMs` conserva su semántica anterior: mide la invocación/espera del handler con el reloj monotónico suministrado por el caller, no la validación posterior.

**Límite de medición:** el contador UTF-16 incluye claves y valores string del payload; no representa bytes, RAM ni CPU. No se implementaron persistencia, reanudación, caché ni invalidación.

**Archivos:** `src/execution-runner.ts`, `src/adapter.ts`, `package.json`, `tests/execution-runner.test.mjs` y `docs/CONTABILIDAD_RECURSOS_POR_ETAPA-0.12.11.md`.

**Versión:** paquete 0.12.11; runner 0.2.0; contrato común 1.0.0 sin cambios.

**Pruebas añadidas/extendidas:** métricas de etapa completada, salida validada descartada por partial y atribución por etapa en DAG de dos pasos. CI en commit `90c0d8291ad4cedd10e5ba25acd32e18ca8480b4`: typecheck/build de Áreas 2 y 3 aprobados; Área 2 447/447, Área 3 778/778 e integración 2→3 8/8 (workflow [46354066814](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46354066814)). La ejecución global previa al merge [46354066877](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46354066877) detectó transitoriamente seis errores TS2339 fuera de `2/`. **Resolución verificada:** el commit integrado en `main`, `b1d801841bc63b748c5b5c857cc4e265663994ae`, pasó la CI global [46354297095](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46354297095): Área 1 429/429, Área 2 447/447, Área 3 778/778 e integración cruzada 14/14.


## Tramos UTF-16 absolutos para el productor de participantes — 0.12.12

**Hallazgo:** el productor anfitrión admite `baseOffset` y valida evidencia mediante `start - baseOffset`, pero el adaptador de Área 2 solo aceptaba el texto documental completo. Esa restricción era más estrecha que el contrato real del productor.

**Implementación:** adaptador de asignaciones 0.2.2 y paquete público 0.12.12. El preflight acepta el snapshot completo o un tramo literal. Cuando se usa un tramo, `baseOffset` debe declararse como entero seguro no negativo, el texto debe coincidir exactamente con `snapshot.text.slice(baseOffset, baseOffset + text.length)` y los límites no pueden dividir un par sustituto UTF-16. El resultado del productor conserva offsets absolutos; el proyector sigue comprobando el excerpt contra el snapshot íntegro. Se añade la capacidad pública `narrative-dialogue-participant-resolution.absolute-utf16-span-input`.

**Semántica:** `complete` del productor significa que procesó todas las intervenciones suministradas; no certifica que el detector upstream haya encontrado todas las intervenciones del documento. Los handlers consumen solo referencias positivas con evidencia y no infieren ausencias por este estado.

**Pruebas añadidas:** uso de tramo después de un carácter astral; comprobación de evidencia absoluta en artefacto y finding; rechazo previo a la invocación de tramo sin offset, offset discrepante, rango inválido, offset no entero/negativo y límites que dividen pares sustitutos. Se conserva el set de pruebas de contrato y budgets.

**Archivos:** `src/dialogue-participant-assignments-adapter.ts`, `src/adapter.ts`, `package.json`, tests del adaptador/capacidades/registry/versiones, propuesta de host, nota de invocación, inventario, backlog, plan y bitácora.

**Validación final de 0.12.12:** Typecheck/build de Áreas 2 y 3 correctos; Área 2 **449/449**, Área 3 **809/809**, integración 2→3 **9/9** ([CI #46355939566](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46355939566)). La CI global [#46355939500](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46355939500) aprobó typecheck/build de las tres áreas, Área 1 **450/450**, Área 2 **449/449**, Área 3 **809/809** e integración cruzada **15/15**. Resultado registrado sobre el commit de código `20bb53a22ced5cb10aa6cf8493ace191c8c91b4b`; las actualizaciones posteriores de esta entrada son documentales.


## Auditoría de extracción por dominio — 0.12.13

Se incorporó `invokeAndCreateNarrativeDomainExtractionAuditArtifact` como puente para la función anfitriona `auditNarrativeExtractionByDomain`. El paquete no duplica el algoritmo de segmentación ni decide qué evidencia debería producir cada extractor: el host inyecta la función y el adaptador valida el borde de entrada/salida.

Se validan los nueve dominios, snapshots de un solo proyecto, revisiones, tramos UTF-16 literales y límites de pares sustitutos, evidencia vigente y exacta, contadores, ratios, gaps omitidos, IDs y spans de salida. Se genera el artefacto revision-scoped `narrative.domain-extraction-audit`, wire 1.0.0. Los gaps representan únicamente falta de evidencia solapada en el conjunto suministrado, nunca ausencia de contenido narrativo.

**Límite de integración:** las pruebas del puente utilizan fixtures compatibles. No importan ni ejecutan el símbolo anfitrión real ni certifican el paso del artefacto por el pipeline real de Área 3. La procedencia/autenticación del callback y el suministro completo de evidencias siguen bajo responsabilidad del host.

**CI 0.12.13:** pendiente de ejecutar y registrar sobre el commit exacto de esta versión; no se reutilizan conteos de 0.12.12.


### Validación CI 0.12.13 — código probado en `38c2d39c7f20abc604f34a2b39fe2fe958948829`

- **CI Área 2→3:** [run #46357645913](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46357645913), success; typecheck/build; Área 2 **463/463**; Área 3 **818/818**; integración 2→3 **10/10**.
- **CI global 1→2→3:** [run #46357646023](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46357646023), job de compilación/typecheck y áreas 2/3/integración cruzada correctos; Área 2 **463/463**; Área 3 **818/818**; integración cruzada **17/17**. El workflow global termina failure exclusivamente por Área 1 **465/466**: el test `1/tests/language-runtime-profile.test.mjs` (`serializa perfiles de forma determinista y sin mapas o referencias runtime`) usa `/Map|Set|undefined/`, que también coincide con el nombre del campo válido `offsetMapModule`. No se cambió Área 1 desde Área 2.
- **Alcance:** los conteos validan el código del adaptador con callbacks fixture. No prueban la invocación de `auditNarrativeExtractionByDomain` real ni el paso de este nuevo artefacto en el pipeline anfitrión.


### Integración definitiva — PR #68 / versión 0.12.13

- **PR:** [#68 — Adaptador de auditoría por dominio](https://github.com/jmpixelapp-jpg/desarrollo/pull/68), fusionado por squash el 30-11-2026.
- **Commit integrado en `main`:** `48a00d6bae0ccb86370a2cac14eeb14fd78c05da`.
- **Commit de código probado:** `38c2d39c7f20abc604f34a2b39fe2fe958948829`; la revisión documental posterior no cambió fuente ni tests.
- **Alcance comprobado:** 12 rutas modificadas, todas bajo `2/**`.
- **CI 2→3:** [#46357800967](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46357800967), success. La suite específica del código había confirmado Área 2 463/463, Área 3 818/818 e integración 10/10.
- **CI global:** [#46357800984](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46357800984), failure únicamente en una prueba de Área 1; el código de Área 2, Área 3 y la integración cruzada pasó. El fallo del test de perfiles lingüísticos no se corrigió desde esta área.
- **Sin falsa afirmación E2E:** el callback host real `auditNarrativeExtractionByDomain` sigue sin ejecutarse desde el pipeline; el adaptador se probó con fixtures estructurales. El siguiente trabajo es la conexión/authenticación del callback y el abastecimiento de evidencias desde el host.


## Conexión de auditoría de cobertura al DAG — 0.12.14

El módulo `domain-extraction-audit` (role `input-adapter`) se añade al registro 0.3.0. El plan requiere `narrative.document-snapshot-set`, `narrative.domain-extraction-audit-evidence` (contrato 1.0.0) y la dependencia externa `narrative-domain-extraction-audit.host-function`. Produce `narrative.domain-extraction-audit`.

Se exporta `createNarrativeDomainExtractionAuditHandler(audit)` para que el caller inyecte la función anfitriona y la componga con `executeNarrativeExecutionPlan`. No se incorpora como handler nativo porque requiere una función externa. El mapa nativo conserva once handlers; el inventario de handlers no disponibles identifica este módulo host-bound.

El handler valida snapshot set, identidad de proyecto/documento/revisión, evidencia, budgets y dependencia reconfirmada. El informe completo puede tener estado parcial por documento cuando el host omite detalles de gaps; el stage queda completed solo porque el informe y las omisiones se publicaron íntegramente. Esto no significa completitud semántica.

**Integración real pendiente:** el host debe suministrar el símbolo real y evidencias auténticas de los nueve dominios, y atestiguar su procedencia. Los tests de esta versión utilizan callback fixture y recorren el runner real del paquete.


### Incidencias iniciales de validación 0.12.14

En la primera ejecución del PR #69, typecheck/build pasaron; Área 2 terminó 469/473 por cuatro expectativas de tests, corregidas en el siguiente commit. Área 3 aprobó 828/828 e integración 2→3 aprobó 12/12. No se cambió runtime de otras áreas.


### Validación final e integración — PR #69 / versión 0.12.14

- **PR:** [#69 — auditoría de cobertura ejecutable desde DAG](https://github.com/jmpixelapp-jpg/desarrollo/pull/69), fusionado por squash el 30-11-2026.
- **Commit de código probado:** `536a9bc09edab15f8f2e416abcd42435055b5e77`.
- **Commit integrado en `main`:** `77cfa34205aa240ab5eda620e5fc97671d4a04b0`.
- **CI Área 2→3:** [#46360441498](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46360441498), success; typecheck/build de Áreas 2 y 3; Área 2 **473/473**, Área 3 **841/841**, integración **12/12**.
- **CI global:** [#46360441491](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46360441491), success; typecheck/build de Áreas 1/2/3; Área 1 **466/466**, Área 2 **473/473**, Área 3 **841/841**, integración cruzada **18/18**.
- **Alcance comprobado:** 17 archivos del PR, todos bajo `2/**`. La fusión preservó la documentación/código concurrente de otras áreas.
- **Límite que permanece:** el handler consume la función de auditoría y el artefacto de evidencias mediante inyección explícita; los tests usan una función fixture. Sigue sin demostrarse una ejecución del símbolo real anfitrión ni la construcción/authenticación upstream de evidencias de los nueve dominios.


### Productor de recurrencia textual de afirmaciones — 2026-11-30

Se incorporó `discoverVerbatimAssertionRecurrence` y su handler incorporado `assertion-recurrence`. Produce el artefacto `narrative.assertion-recurrence-candidates`, organizado por documento y con `assertionDiscovery` (`status`, `references`, `warnings`, `omissions`) compatible con el DTO que consume Carpeta 3. Solo agrupa oraciones idénticas después de normalizar Unicode, mayúsculas y espacios; no infiere paráfrasis ni equivalencia semántica. Cada referencia incluye `projectId`, `documentId`, `revision`, offsets UTF-16 y excerpt verificable. El presupuesto es configurable entre 1 y 10.000 referencias, por defecto 2.000.

Se registró en el DAG, catálogo de capacidades y scope del artefacto; se añadió soporte a `NarrativeIntelligenceAdapter` y pruebas para evidencia exacta, exclusión de paráfrasis y ejecución del handler. Validación de integración 2→3 en el commit `b83e2d7b3aac421faf5db29d873b811f9713c86e`: Carpeta 2 477/477, Carpeta 3 868/868 y E2E 12/12 aprobadas. La matriz completa 1→2→3 del mismo commit está pendiente de finalizar.


### Resultado de CI del snapshot documentado — 2026-11-30

El commit final de documentación `c1f846b35a76e33db7313e948681fababfe14360` quedó validado en las matrices pertinentes:
- Área 3: 868/868 pruebas aprobadas.
- Integración 2→3: Carpeta 2 477/477, Carpeta 3 868/868 y E2E 12/12 aprobadas.
- Matriz global 1→2→3: compilación/typecheck de las tres áreas aprobado; Carpeta 2 477/477; Carpeta 3 868/868; E2E 18/18. La matriz global conserva un fallo ajeno a estos cambios en Carpeta 1: `1/tests/language-corpus-manifest.test.mjs:109`, prueba «acepta etiquetas unknown y mixed con revisión gold doble»; esperaba `valid` y recibió `rejected` (505/506 en Carpeta 1). No se modificó Carpeta 1.


### Prueba E2E real de recurrencia de afirmaciones — 2026-11-30

Se añadió una prueba E2E en `3/tests/integration/areas-2-3.narrative-candidates.integration.test.mjs`. Ejecuta `discoverVerbatimAssertionRecurrence` de Carpeta 2 sobre un snapshot, realiza un JSON roundtrip del DTO y lo entrega mediante `narrativeProvider` al executor real de Carpeta 3 (`narrative-assertion-recurrence`). Verifica el resultado agrupado, las dos ocurrencias y la correspondencia de cada evidencia con el texto, documento y revisión de origen. Esta prueba cierra la brecha entre las pruebas aisladas de productor y consumidor; no añade inferencia semántica.


### CI confirmado para la prueba E2E de recurrencia — 2026-11-30

Validación del commit de código `fbb424ebec7efddf26214a85213fa63405ba9cde` (HEAD de código antes de estos apuntes documentales):
- Área 3: typecheck/build y 868/868 pruebas aprobadas.
- Integración 2→3: Carpeta 2 477/477, Carpeta 3 868/868 y E2E 13/13 aprobadas.
- Matriz 1→2→3: typecheck/build aprobado; Carpeta 1 506/506, Carpeta 2 477/477, Carpeta 3 868/868 y E2E 19/19 aprobadas.

La prueba añadida verifica el productor real de Carpeta 2, el JSON roundtrip y la ejecución del handler de Carpeta 3 con evidencia ligada al snapshot. No quedan fallos en estas ejecuciones para el commit indicado.


### Proveedor directo del contrato narrativo hacia Carpeta 3 — 2026-11-30

Se añadió `provideNarrativeAssertionRecurrence` en `2/src/literary-narrative-provider.ts`, exportado desde `2/src/index.ts`. La función es compatible estructuralmente con `LiteraryOperationExecutor.narrativeProvider`: recibe la solicitud y snapshots ya resueltos, solo responde a `narrative-assertion-recurrence`, valida que haya exactamente un documento y que proyecto/documento coincidan, y devuelve el sobre versionado `narrative-knowledge` con `assertionDiscovery`. Respeta `budgets.maxItems` como presupuesto de referencias, preserva el estado parcial y no ejecuta trabajo para otras operaciones. Se agregaron pruebas de contrato y se actualizó la E2E para usar este proveedor en vez de reconstruir manualmente el DTO. CI de este último cambio pendiente.


### CI del proveedor directo y la E2E — 2026-11-30

Para el código del proveedor `provideNarrativeAssertionRecurrence` y la prueba E2E actualizada, las ejecuciones específicas finalizaron correctamente: Área 3 868/868; integración 2→3: Carpeta 2 482/482, Carpeta 3 868/868 y E2E 13/13. La matriz global compiló las tres áreas y pasó Carpeta 2 482/482, Carpeta 3 868/868 y E2E 19/19, pero reportó 2 fallos ajenos a estos cambios en Carpeta 1 (510/512): `1/tests/language-corpus-evaluation.test.mjs:86` esperaba `canonical-text-digest-mismatch` y recibió `canonical-text-length-mismatch`; `1/tests/language-corpus-manifest.test.mjs:92` esperaba versión `1.0.0` y recibió `1.1.0`. No se modificó Carpeta 1.


### Proveedor narrativo unificado: recurrencia de entidades y afirmaciones — 2026-11-30

Se amplió `provideNarrativeKnowledge` en `2/src/literary-narrative-provider.ts` para despachar dos operaciones explícitas: `narrative-entity-recurrence` y `narrative-assertion-recurrence`. Para entidades exige `options.entityCatalog` proporcionado por el anfitrión; valida proyecto, IDs únicos, nombres y alias, límites de catálogo y presupuesto de menciones, y llama al productor `discoverEntityMentions`. Para afirmaciones mantiene `discoverVerbatimAssertionRecurrence`. Ambos devuelven el mismo envelope versionado y DTO específico; la operación no reconocida devuelve `undefined`. Se conserva `provideNarrativeAssertionRecurrence` como wrapper de compatibilidad. Se añadieron pruebas unitarias y E2E a través del executor real de Carpeta 3. CI del cambio pendiente.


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

 
## Validación estricta de solicitudes — 0.12.15

**Estado:** VALIDADA por CI específica 2→3 y CI global 1→2→3 para el commit de código `6e57a84a594841ca55df55c221bcbce97b7c5fd7`.

`validateOperationRequest` valida ahora toda la solicitud como una estructura JSON acotada antes de consultar sus campos. La inspección de propiedades utiliza descriptores, por lo que los getters/setters ordinarios no se ejecutan durante el preflight.

| Límite o regla | Valor |
|---|---:|
| Profundidad máxima | 16 |
| Elementos por array | 10.000 |
| Nodos JSON agregados | 100.000 |
| Unidades UTF-16 agregadas de valores y claves | 2.000.000 |
| Claves por objeto | 256 unidades UTF-16 |

Rechazos cubiertos por pruebas: arrays con huecos o propiedades extra, getters de opciones y de nivel superior, claves Symbol, campos no enumerables, prototipos no JSON, ciclos, arrays sobredimensionadas, profundidad excesiva, exceso agregado de nodos/cadenas, NaN e instrucciones ejecutables como funciones. Las referencias compartidas no cíclicas siguen siendo válidas.

No se afirma que esta inspección neutralice proxies con traps ejecutables ni que constituya una frontera de aislamiento para código JavaScript hostil. El contrato acepta datos JSON, no objetos JavaScript activos. El contrato de integración 1.0.0 permanece sin cambios.


### CI confirmada para 0.12.15 — 2026-11-30

- [Workflow Área 2→3 #46464600396](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46464600396): typecheck/build OK; Carpeta 2 **495/495**, Carpeta 3 **879/879**, integración **14/14**.
- [Workflow global 1→2→3 #46464600355](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46464600355): typecheck/build de las tres áreas OK; Carpeta 1 **533/533**, Carpeta 2 **495/495**, Carpeta 3 **879/879**, integración **20/20**.
- Ambas ejecuciones terminaron en success. No hubo cambios de código fuera de `2/**`.
- Commit de código validado: `6e57a84a594841ca55df55c221bcbce97b7c5fd7`. Esta anotación posterior es documental y registra la evidencia.


## Mapa de consumidores runtime y resumen de costes — paquete 0.12.16

**Estado:** implementación añadida; CI de este snapshot pendiente.

Se añadió runtime-consumer-audit.ts y se exportó por index.ts:
- 13 módulos registrados: nueve extractores y cuatro adaptadores.
- 12 módulos disponen de handler incorporado; domain-extraction-audit requiere una función host inyectada y dependencia reconfirmada.
- narrative-entity-recurrence y narrative-assertion-recurrence son rutas del proveedor sobre productores registrados.
- narrative-object-event-mentions y narrative-action-relations son operaciones del proveedor para candidatos, pero siguen fuera del registro y del DAG.
- dialogue-participant-resolution sigue como adaptador host fuera del DAG y entrega el artefacto consumido por pronoun-antecedents.
- narrative-action-relation-candidates está exportado y se invoca también mediante narrative-action-relations; aún no tiene ID de registro ni handler DAG propio.
- narrative-object-events es un validador de contrato, no un extractor planificable.
- El mapa calcula consumidores mediante artefactos producidos/requeridos, no mediante imports o dependencias de implementación.

Se añadió summarizeNarrativeExecutionCosts para agregar resultados de NarrativeStageExecutionResult por módulo: invocaciones, duración total/media/máxima, contadores de artefactos, unidades UTF-16 de payload y estados. Límites: 10.000 ejecuciones y 100.000 etapas por llamada.

**Pruebas añadidas:** mapa de 13 módulos y 12 handlers, auditoría host-injected, aliases del proveedor, operaciones objeto y agente–acción–objeto fuera del DAG, API pública/validador, adaptador de diálogo y consumidor pronominal, consumidores de artefactos, inmutabilidad, agregación de fixtures y rechazo de tiempos/estados/contadores inválidos. El adaptador público acepta los cuatro aliases directos del proveedor.

**Versionado:** paquete y adaptador público 0.12.16. Contrato común 1.0.0 y registro 0.3.0 sin cambios.

**Validación honesta:** no se declara ejecución local de Node/typecheck/build. La CI del commit exacto debe confirmar código y pruebas. Las duraciones de tests son fixtures, no benchmarks de libros reales.

**Pendiente:** no se han recogido benchmarks reales; requieren ejecutar libros representativos por módulo/idioma/variante. También queda pendiente registrar narrative-object-event-mentions y narrative-action-relations en el DAG con contratos de entrada/salida y revisión explícita.


### Fixture válido para truncamiento de relaciones — 2026-11-30

La suite de Área 2 seguía fallando en el caso maxCandidates porque el fixture proporcionaba dos oraciones independientes. El productor de sujeto compartido requiere una mención explícita seguida de al menos dos predicados coordinados en la misma oración; no debe inferir continuidad de sujeto entre oraciones. El fixture se corrigió a «Ana perdió la llave y tomó la llave»; ambos predicados están presentes en el perfil verbal ES. El test verifica que el lote completo contiene ambas relaciones y que maxCandidates=1 produce partial, warning y omission. La CI 2→3 y global 1→2→3 del commit 52287d8f01bd72c546ffc686b85db8071145d1fc aprobó el fixture y todas las suites; resultados exactos en la sección de validación final de este archivo.


## Validación global confirmada — paquete 0.12.16 (2026-11-30)

**Commit de código y pruebas validado:** 52287d8f01bd72c546ffc686b85db8071145d1fc.

- **Typecheck/build:** aprobados para las tres áreas en la matriz global.
- **Área 1:** 583/583 pruebas aprobadas.
- **Área 2:** 534/534 pruebas aprobadas.
- **Área 3:** 941/941 pruebas aprobadas.
- **Integración global 1→2→3:** 21/21 pruebas aprobadas.
- **Integración 2→3:** Área 2 534/534, Área 3 941/941 y E2E 15/15 aprobadas.

Workflows:
- [Área 2→3 #46490331518](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46490331518), success.
- [Matriz global 1→2→3 #46490331209](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46490331209), success.

La corrección de tests alineó las expectativas antiguas de versión/capacidades con el adaptador 0.12.16 y usó una coordinación española válida para probar el truncamiento de relaciones. Los cambios funcionales del mapa runtime siguen sin medición con libros reales: los números de los tests del agregador son fixtures y no benchmarks.


## Operación pública de revisión explícita de eventos de objetos — paquete 0.12.17 (2026-11-30)

**Estado:** IMPLEMENTADA Y VALIDADA POR CI para el código del commit 9c19457cd72d641737185aff89c3737ce9aee644.

- Se añadió la operación explícita narrative-object-event-review a provideNarrativeKnowledge y a NarrativeIntelligenceAdapter.
- El proveedor reconstruye los candidatos desde el snapshot actual y los catálogos explícitos de objetos/acciones; no recibe un discovery serializado del caller para convertirlo en eventos.
- options.objectEventReviewDecisions es una lista acotada y validada. Una lista vacía conserva los candidatos como pendientes.
- Solo una decisión confirmed sobre candidato review-required, con timelineId y chronologyOrder explícitos y roles obligatorios de transferencia/movimiento, produce un evento supported. Los candidatos ambiguos permanecen bloqueados.
- Se devuelve el descubrimiento y el resultado de revisión juntos. El estado partial, advertencias y omisiones se conservan cuando se alcanza maxItems.
- El mapa runtime distingue la operación de revisión como ruta provider-only, no como etapa DAG; no se alteró el registro 0.3.0 ni el contrato compartido 1.0.0.
- Pruebas añadidas: recorrido público aprobado, lista vacía/pendientes, propagación de truncamiento, bloqueo por negación ambigua, IDs desconocidos, campos inesperados y cronología inválida; pruebas de mapa runtime y adaptador.
- Documentación técnica añadida: docs/REVISION_EXPLICITA_EVENTOS_OBJETOS-0.12.17.md; también se actualizó el mapa de consumidores y la documentación operativa.
- Validación CI confirmada para el código del commit 9c19457cd72d641737185aff89c3737ce9aee644: typecheck/build aprobados; Área 2→3 [#46493323249](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46493323249), Área 2 539/539, Área 3 956/956 y E2E 15/15; matriz global [#46493323529](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46493323529), Área 1 586/586, Área 2 539/539, Área 3 956/956 y E2E 21/21. Ambos runs success. No se ejecutó npm localmente.
- Límites: la extracción sigue siendo coocurrencia léxica configurable, no análisis sintáctico; las decisiones requieren el mismo snapshot/catálogos; el descubrimiento parcial no es exhaustivo; no hay integración DAG ni benchmark con libros reales; no se declara cobertura multilingüe general.


### Corrección de expectativa de capacidades — CI inicial de 0.12.17

La primera CI del commit e1e038629e0d37685e08bd984657699ad8c402c3 terminó typecheck/build y la integración 2→3 (15/15), pero la suite de Área 2 quedó en 538/539 por una expectativa histórica incompleta en tests/entity-mentions.test.mjs: faltaba incluir narrative-object-event-review.explicit-decision-gated en la lista literal del adaptador. Área 3 terminó 956/956. Se sincronizó la expectativa sin cambiar el comportamiento de runtime. La corrección quedó validada en el commit 9c19457cd72d641737185aff89c3737ce9aee644 mediante los workflows #46493323249 y #46493323529.


## Descubrimiento de eventos objeto–acción integrado al DAG — paquete 0.12.18 (2026-11-30)

**Estado:** IMPLEMENTADA Y VALIDADA por CI sobre el commit cc7018cfb42b48c1d11c37a054d12386d660fe96.

- Se registra el módulo `object-event-mentions` y se añade su handler de primera parte a `getBuiltInNarrativeHandlers`.
- Contratos de entrada versionados 1.0.0: `narrative.object-catalog` (objetos/alias), `narrative.object-action-lexicon` (frases/clases de evento) y `narrative.object-event-context-markers` (negación/modalidad/condición/reporte). Los tres son project-scoped; el snapshot es document-scoped.
- El artefacto de salida `narrative.object-event-mention-discoveries` tiene contrato 1.0.0 y mantiene cada descubrimiento ligado a documentId y revision.
- La salida solo contiene candidatos `review-required` o `ambiguous`; la etapa no genera eventos confirmados ni decisiones de canon.
- El presupuesto de candidatos es acumulado entre documentos. Cualquier truncamiento o documento no procesado produce etapa partial y suprime el artefacto del lote incompleto.
- El mapa runtime refleja 14 módulos registrados, 13 handlers incorporados y un módulo host-injected (`domain-extraction-audit`).
- La revisión explícita `narrative-object-event-review` y las relaciones agente–acción–objeto siguen provider-only, a la espera de sus propios artefactos/prerequisitos y contratos de revisión.
- Pruebas añadidas: registro/contratos, planificación ready/blocked, handler real, evidencia exacta, entradas de otro proyecto/versión inválida y truncamiento de presupuesto.
- Versionado: paquete/adaptador 0.12.18; registro 0.3.0 y contrato común 1.0.0 sin cambios.
- **Validación final:** typecheck/build y todas las suites/matrices pasan sobre el commit cc7018cfb42b48c1d11c37a054d12386d660fe96. Área 2→3 [#46497628552](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46497628552): Área 2 546/546, Área 3 980/980, E2E 15/15. Matriz global [#46497627867](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46497627867): Área 1 596/596, Área 2 546/546, Área 3 980/980, E2E global 21/21. Ambos runs success. No se ejecutó npm localmente.
- **Límites:** el productor sigue siendo coocurrencia léxica con insumos explícitos. No es parser, no valida exhaustividad semántica ni proporciona cobertura demostrada de los 30 idiomas. No hay benchmarks con libros reales.


**Ajuste de validación y versionado de 0.12.18:** el conjunto de handlers nativos pasa a 0.4.0 porque su lista pública incorpora object-event-mentions; el esquema de descriptor del registro se mantiene en 0.3.0. El paquete/adaptador es 0.12.18 y el contrato común 1.0.0. La suite del handler cubre cinco escenarios, incluyendo agotamiento acumulado entre dos documentos y la omisión explícita del segundo documento.


### Ajuste de expectativa de contratos del adaptador — CI inicial de 0.12.18

La primera ejecución 2→3 del commit cb3a127fcaf0cf090650a63b7aa009cbc6c23739 pasó typecheck/build, Área 3 980/980 e integración 15/15, pero Área 2 quedó en 545/546. El fallo único fue una lista histórica literal en canonical-document-adapter.test.mjs que no enumeraba los tres contratos nuevos de catálogo de objetos, léxico de acciones y marcadores contextuales. Se sincronizó esa expectativa; el cambio no altera el adaptador ni el runtime. La suite y la matriz global deben repetirse sobre el SHA de corrección.



## Revisión explícita de eventos objeto–acción integrada al DAG — paquete 0.12.19 (2026-11-30)

**Estado:** IMPLEMENTADA Y VALIDADA POR CI sobre el commit 2ad18ba135ade7e0e4ae2e5b4e5764d5ecca4fa4.

- Nuevo módulo `object-event-review`, operación `narrative-object-event-review`, con handler nativo. El conjunto de handlers cambia a 0.5.0 y el paquete/adaptador a 0.12.19. El esquema de descriptor de registro permanece 0.3.0; contrato común 1.0.0.
- El planificador incluye automáticamente `object-event-mentions` como prerequisito obligatorio. El handler valida que `narrative.object-event-mention-discoveries` haya sido producido por ese módulo durante la misma ejecución; no admite un discovery inicial del caller.
- Entrada `narrative.object-event-review-decisions` (scope documents, contrato 1.0.0) incluye `reviewId`, `reviewerId`, `reviewedAt` y una lista por documento/revisión exacta con decisiones confirmed/rejected. Una lista vacía conserva pendientes.
- Salida `narrative.object-event-reviews` (scope documents, contrato 1.0.0) preserva metadatos declarados, decisiones y revisión por documento.
- Solo candidatos `review-required` no ambiguos se pueden confirmar con timelineId/chronologyOrder. Transferencias y movimientos continúan sujetos a los extremos requeridos; IDs desconocidos/duplicados y revisiones obsoletas fallan.
- El presupuesto de decisiones es acumulado y limitado a 5.000; si se supera, o si el descubrimiento previo fue parcial, no se publica un artefacto de revisión aparentemente completo.
- **Frontera de confianza:** reviewerId/reviewedAt son valores declarados por el caller; no autentican una identidad humana. El host debe autenticar/autorizar la sesión antes de generar el artefacto.
- Pruebas añadidas: revisión confirmada; vacío/pendiente; rechazado; ID no reconocido/obsoleto; ambiguous; discovery aportado por caller; revisión documental obsoleta; timestamp malformado y presupuesto excedido; planificación ready/blocked y mapa runtime.
- **Validación final:** typecheck/build aprobados y matrices completas en el commit 2ad18ba135ade7e0e4ae2e5b4e5764d5ecca4fa4. Área 2→3 [#46501149709](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46501149709): Área 2 555/555, Área 3 1004/1004, E2E 15/15. Matriz global [#46501149828](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46501149828): Área 1 631/631, Área 2 555/555, Área 3 1004/1004, E2E 21/21. Ambos runs success. No se ejecutó npm localmente.
- **Límites:** la detección sigue siendo léxica y dependiente de catálogo/recursos. No se demuestra parser sintáctico, precisión/recobrado, cobertura 30 idiomas o autenticidad del revisor. `narrative-action-relations` permanece fuera del DAG.


### Corrección de aserciones tras la primera CI del DAG de revisión 0.12.19

El commit 819ee5a385d1788324a32dc8ccfff3a1c8fa38c5 pasó typecheck/build, pero la suite de Área 2 quedó en 550/555. Los cinco fallos pertenecían a las pruebas nuevas de revisión: una comparación estricta no consideró el prototipo nulo de los objetos JSON sanitizados por el runner, y cuatro aserciones esperaban que el estado global del run fuera failed cuando, tras completarse el descubrimiento, el fallo de la etapa revisora se representa correctamente como run partial + stage failed. Se ajustaron solo las aserciones para normalizar la comparación y comprobar el estado de la etapa. No se modificó la lógica de producción.

- Área 2→3 run [#46500704935](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46500704935): Área 2 550/555; Área 3 1004/1004; E2E 15/15; build/typecheck aprobados.
- Matriz global [#46500704722](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46500704722): Área 1 611/611; Área 2 550/555; Área 3 1004/1004; E2E 21/21; build/typecheck aprobados.
- Área 2→3 de corrección [#46501149709](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46501149709): success; Área 2 555/555, Área 3 1004/1004, E2E 15/15.
- Matriz global de corrección [#46501149828](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46501149828): success; Área 1 631/631, Área 2 555/555, Área 3 1004/1004, E2E 21/21. Typecheck/build aprobados.


## Relaciones agente–acción–objeto conectadas al DAG — paquete 0.12.20 (2026-11-30)

**Estado:** IMPLEMENTADA Y VALIDADA POR CI sobre el commit 887e37e5df93aafda4d3d55b7f95f5b7a202eb76.

- Nuevo módulo `action-relation-candidates`, operación `narrative-action-relations`, handler nativo. Paquete/adaptador 0.12.20; handler set 0.6.0; registro 0.3.0; contrato común 1.0.0.
- `shared-subject-candidates` ahora emite también `narrative.shared-subject-discoveries`, contrato 1.0.0, con estado y diagnósticos completos por documento/revisión. Se conserva el artefacto anterior para compatibilidad.
- El planificador enlaza las salidas de `object-event-mentions` y `shared-subject-candidates` con la etapa de relaciones. El handler verifica el productor, proyecto, documentos y revisiones exactos.
- `discoverNarrativeActionRelationCandidates` se amplió a versión 0.2.0: la relación incluye `objectEventCandidateId` y `sharedSubjectFindingId` para preservar procedencia.
- Solo coincide cuando el tramo exacto del predicado de sujeto compartido está dentro de la evidencia del candidato objeto–acción. No se infiere un agente por cercanía ni por otra oración.
- Salida `narrative.action-relation-candidates` (scope documents, contrato 1.0.0), solo candidate/ambiguous. No confirma roles sintácticos ni produce eventos supported.
- Presupuesto acumulado: 1.000 por defecto, máximo 5.000 candidatos por ejecución; truncamiento o descubrimiento upstream parcial suprime el artefacto completo.
- Pruebas agregadas: éxito con agente/acción/objeto; no atribución entre oraciones; propagación de ambigüedad desde acciones/objetos repetidos; truncamiento por documento y acumulado entre documentos; registro, planificador y mapa runtime.
- **Límites:** el matcher de sujetos continúa con inventarios léxicos cerrados es/pt/en; coincidir predicados no prueba que el objeto sea argumento directo/indirecto. NAR-007, NAR-008 y el grafo unificado siguen parciales; sin precisión/recobrado anotados ni cobertura de 30 idiomas demostrada.
- **Validación:** pendiente de CI del SHA de implementación; no se afirma typecheck/build aprobado todavía.


### Corrección de typecheck detectada por CI inicial — DAG de relaciones 0.12.20

El commit `d8023a1c741fd22b9007edd220bf5a31ca3f6f4b` falló en typecheck antes de ejecutar las suites. El fragmento de captura de descubrimientos compartidos coincidió también con los handlers de entity-mentions y reviewed-descriptive-references, insertando allí una propiedad inexistente; además, TypeScript necesitó tipado explícito en la validación de IDs del sujeto. Se retiraron las dos inserciones accidentales y se mantuvo la captura solo en `createSharedSubjectHandler`; el callback de IDs ahora recibe `unknown` antes del narrowing. La política de relaciones no cambia.

- Área 2→3 run [#46505013706](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46505013706): typecheck falló; suites no ejecutadas.
- Matriz global [#46505013796](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46505013796): typecheck falló; suites no ejecutadas.
- **Pendiente:** CI sobre el SHA de corrección.


**Validación final CI:** commit `887e37e5df93aafda4d3d55b7f95f5b7a202eb76`. Área 2→3 [#46505356011](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46505356011), success: typecheck/build, Área 2 562/562, Área 3 1016/1016, E2E 15/15. Matriz global [#46505355867](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46505355867), success: typecheck/build, Área 1 659/659, Área 2 562/562, Área 3 1016/1016, E2E 21/21. No se ejecutó npm localmente.

## Revisión humana de relaciones agente–acción–objeto — 0.12.21

- **Implementado en código:** módulo `action-relation-review`, operación `narrative-action-relation-review`, entrada de decisiones versionadas y salida de revisión por documento/revisión.
- **Puerta de aceptación:** solo admite propuestas no ambiguas, de tipo `review-required`, con un único agente candidato y evidencias exactas contra el snapshot. Las relaciones ambiguas no pueden aceptarse.
- **Estados:** `accepted`, `rejected` y `pending`. Una lista vacía de decisiones mantiene todas las propuestas pendientes.
- **DAG:** `action-relation-review` requiere `action-relation-candidates` producido en la misma ejecución; no consume un artefacto de candidatos aportado por el caller.
- **Seguridad de revisión:** las decisiones se limitan al proyecto, documento y revisión; se rechazan IDs desconocidos/duplicados, fechas inválidas, payloads no versionados y desbordamientos de presupuesto.
- **Límites:** `reviewerId` y `reviewedAt` son caller-attested; no se autentica identidad ni firma. Aceptar una relación no resuelve sujeto sintáctico, paciente, causalidad, voz pasiva, discurso referido ni canon.
- **Pruebas añadidas:** pruebas unitarias, integración con planificador/runner, registro de módulos y mapa de consumidores. CI aprobada en `6b1f1a0789ce5c46cb2326ed31ccad150b833a07`; ver recuentos y fallos intermedios en la sección de validación añadida al final.

### Validación de CI y correcciones — revisión humana 0.12.21 (2026-11-30)

La secuencia quedó validada en el commit `6b1f1a0789ce5c46cb2326ed31ccad150b833a07`.

- **Corrección de compilación:** la primera ejecución detectó que faltaba importar `NarrativeActionRelationDiscoveryResult` en `built-in-handlers.ts`. Se añadió el tipo en `fb8780915f8872816fc2ce7a98382b84f734667b`; el siguiente typecheck/build pasó.
- **Corrección de pruebas:** el caso de negación escogido no generaba una relación upstream; se cambió a dos entidades homónimas para producir una ambigüedad observable. El caso Unicode se movió a una segunda oración después del emoji para mantener un ancla detectable y offsets UTF-16 posteriores. El planificador devuelve `partial` cuando otras etapas sí son schedulable y la etapa de revisión queda `blocked`; las pruebas verifican ambos niveles.
- **Commit final de pruebas:** `6b1f1a0789ce5c46cb2326ed31ccad150b833a07`.
- **Área 2→3:** [run #46509840151](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46509840151), success. Typecheck/build; Área 2 **574/574**, Área 3 **1022/1022**, integración **15/15**, cero fallos y cero omitidas.
- **Matriz global 1→2→3:** [run #46509840114](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46509840114), success. Typecheck/build de las tres áreas; Área 1 **662/662**, Área 2 **574/574**, Área 3 **1022/1022**, integración global **21/21**, cero fallos y cero omitidas.
- **Ejecución local:** no se ejecutó npm localmente; estos resultados proceden de GitHub Actions.

**Seguimiento de cambios concurrentes fuera de esta carpeta:** los commits `a82de2f626ff65fc04a43cee9186960474a724ed`, `dae54c94e6b5c3247aa03ef19cdcd8485c8c23e1` y `079e6ddfd45666d0b3c43be097da52daa3e7d102` tocaron exclusivamente archivos de `3/`. Las ejecuciones posteriores [2→3 #46509945666](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46509945666), [Área 3 #46509945729](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46509945729), [global #46509945697](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46509945697), [2→3 #46510146878](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46510146878), [Área 3 #46510146687](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46510146687) y [global #46510147042](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46510147042) reportaron fallos dentro de la suite de Área 3, no en los tests de la etapa nueva de Área 2. En la última ejecución citada fallan `editorial-analysis-workflow connects reviewed descriptive references with historical snapshots` y `editorial-analysis-workflow rejects descriptive evidence without its historical source snapshot`. No se modificó ningún archivo de `3/` en este trabajo.

## Rerun de CI tras el cierre documental — 0.12.21

El commit documental `18b624023977c87b06f197aa0b97bdae36b834b4` volvió a ejecutar ambas matrices sin cambiar código de producción:

- Área 2→3 [#46510694375](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46510694375): **success**; typecheck/build aprobado; Área 2 **574/574**, Área 3 **1027/1027**, integración **15/15**, fail 0 y skipped 0.
- Matriz global 1→2→3 [#46510694371](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46510694371): **success**; typecheck/build de las tres áreas; Área 1 **662/662**, Área 2 **574/574**, Área 3 **1027/1027**, integración global **21/21**, fail 0 y skipped 0.
- SHA sometido a estas ejecuciones: `18b624023977c87b06f197aa0b97bdae36b834b4`. Es un commit documental sobre el mismo código validado en `6b1f1a0789ce5c46cb2326ed31ccad150b833a07`.
- Los fallos transitorios registrados en las ejecuciones intermedias de Área 3 (#465099… y #465101…) no se reprodujeron en esta repetición. El código y las pruebas de `3/` no fueron modificados por el commit documental; no se atribuye aquella variabilidad al módulo de revisión de Área 2.

## Primera proyección documental de grafo — 0.12.22

- **ID:** `2-NAR-021-ACTION-RELATION-GRAPH-PROJECTION-01`.
- **Implementado:** nodos opacos `person-reference` y `object-reference`; aristas `reviewed-action-object-association` solo para decisiones humanas `accepted`/`accept`.
- **Procedencia:** cada arista conserva IDs de candidatos upstream, documento/revisión, reviewId/reviewerId/fecha y evidencia exacta de persona, acción y objeto.
- **Exclusión:** propuestas rechazadas y pendientes se cuentan y se dejan fuera del grafo. IDs y evidencias se validan de nuevo contra el snapshot.
- **DAG:** `action-relation-graph-projection` depende obligatoriamente de `action-relation-review` y consume su artefacto de la misma ejecución.
- **Presupuesto:** 1.000 aristas por defecto; 5.000 máximo. Al excederlo, no se publica un artefacto parcial.
- **Límites:** vista documental, sin persistencia ni consolidación entre capítulos; no modela todos los nodos/eventos/estados del mundo narrativo. La arista no demuestra agente/paciente sintáctico, objeto directo, causalidad o canon. La identidad del revisor sigue caller-attested.
- **Validación:** typecheck/build y suites aprobados en `52f1c6269ec0e69b2ae6f20148f2a096f734e1de`; Área 2 587/587, Área 3 1030/1030, E2E 2→3 15/15; matriz global Área 1 687/687, Área 2 587/587, Área 3 1030/1030 y E2E 21/21. Véase la sección de cierre CI añadida al final.

### Validación CI final de la proyección NAR-021 — 0.12.22

SHA validado: `52f1c6269ec0e69b2ae6f20148f2a096f734e1de`.

- **Typecheck/build:** aprobados en las matrices Área 2→3 y global 1→2→3.
- **Área 2→3:** [run #46514401857](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46514401857), success. Área 2 **587/587**, Área 3 **1030/1030**, integración **15/15**, fail 0, skipped 0.
- **Matriz global:** [run #46514401499](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46514401499), success. Área 1 **687/687**, Área 2 **587/587**, Área 3 **1030/1030**, integración global **21/21**, fail 0, skipped 0.
- **Incidencias corregidas:** fixture inicial mezclaba dos verbos/objetos en la misma oración y el extractor los marcaba como ambiguos; se separaron en dos cláusulas coordinadas independientes. Se actualizaron las expectativas de versión/contratos a 0.12.22. El reader del grafo rechazaba la fecha porque su patrón ISO 8601 estaba doblemente escapado; se corrigió para reconocer dígitos y conservar la exigencia de zona horaria.
- **Estado:** validado por CI; no se ejecutó npm localmente.

**Alcance no cerrado:** NAR-021 sigue parcial. Esta entrega no persiste ni consolida el grafo, no modela todas las familias de eventos/relaciones/estados/tiempo/conocimiento y no deduce roles sintácticos, causalidad ni canon.

## Agregación multi-documento del grafo revisado — 0.12.23

Se incorporó aggregateNarrativeActionRelationGraphProjections y la etapa action-relation-graph-aggregation. La etapa consume solo el artefacto de proyecciones producido por action-relation-graph-projection durante la misma ejecución y crea narrative.action-relation-graphs 1.0.0.

La vista unifica nodos de referencia opacos solo si coinciden proyecto, tipo de nodo e ID. Conserva aristas independientes con documento, revisión, evidencia literal, offsets UTF-16, IDs de candidatos de origen y datos de revisión. Se vincula al mapa exacto de revisiones de la ejecución, por lo que no constituye persistencia ni historial de proyecto.

**Versiones:** paquete/adaptador 0.12.23; registro 0.4.0; handler set 0.9.0; contrato nuevo de agregación 1.0.0; contrato de proyección existente 1.0.0.

**Pruebas añadidas:** ocho casos directos y seis de integración del handler; se ampliaron pruebas de registro, planificador, runtime, adaptador y versión. En esta entrada inicial, el CI del SHA final está pendiente; no se afirma que typecheck/build/suites hayan pasado todavía.

**Límites:** una referencia opaca igual no prueba identidad semántica; persona y objeto nunca se unifican por igualdad textual. El grafo sigue limitado a asociaciones agente–acción–objeto aceptadas, no almacena revisiones históricas, no calcula cambios entre revisiones, no incorpora eventos/estados/tiempo/causalidad/conocimiento completos y no confirma canon. reviewerId y reviewedAt siguen caller-attested.

## Validación de agregación multi-documento — 2026-11-30

**Commit verificado:** 42668c3c9b5b9120171d492e0467151bdaf86283.

| Matriz | Suite | Resultado |
|---|---:|---|
| Área 2→3 | Área 2 | 604/604, 0 fallos, 0 omitidas |
| Área 2→3 | Área 3 | 1036/1036, 0 fallos, 0 omitidas |
| Área 2→3 | Integración real | 15/15, 0 fallos, 0 omitidas |
| Global | Área 1 | 745/745, 0 fallos, 0 omitidas |
| Global | Área 2 | 604/604, 0 fallos, 0 omitidas |
| Global | Área 3 | 1036/1036, 0 fallos, 0 omitidas |
| Global | E2E transversal | 21/21, 0 fallos, 0 omitidas |

Typecheck y build de ambas matrices completados correctamente.

Ejecuciones: [Área 2→3 #46523658075](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46523658075) · [Matriz global #46523658072](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46523658072).

Durante la validación se corrigió la aceptación de `projectId` en la evidencia especializada del detector de eventos-objeto, se alinearon contratos/expectativas de versión y se mejoraron fixtures de mapa de revisiones y duplicados. La suite final se ejecutó sobre el mismo SHA indicado arriba. No se afirma ejecución local de npm; la evidencia de ejecución procede de GitHub Actions.


## 2026-11-30 — Historial append-only del grafo narrativo (0.12.24)

**ID:** `2-NAR-021-ACTION-RELATION-GRAPH-HISTORY-APPEND-01` · **Estado:** implementado y validado por CI en SHA `4c585869f8a5d69ea94a9dd7241076426586a05a`.

Se incorpora una capa versionada para el grafo de asociaciones agente–acción–objeto ya revisadas:

- Conserva snapshots completos por proyecto, secuencia monotónica y enlace al snapshot anterior.
- Registra mapa exacto de revisiones y deltas por documento (aristas/nodos añadidos, retirados y retenidos).
- Distingue `initial`, `revision-advanced`, `review-updated` y `unchanged`; una revisión humana no se presenta como cambio de texto.
- La repetición exacta es idempotente. Se rechazan regresiones, mezcla de proyectos, cadenas manipuladas, referencias incorrectas, offsets UTF-16 incompatibles y presupuestos acumulados excedidos.
- El estado devuelto es inmutable y serializable. El anfitrión aporta el estado previo y persiste el nuevo estado mediante compare-and-swap sobre `lastSequence`; Área 2 no implementa ni afirma persistencia física.

**Artefactos:** input `narrative.action-relation-graph-history-state` (scope project); output `narrative.action-relation-graph-history` (scope project), contrato 1.0.0. La etapa DAG depende del grafo agregado en la misma ejecución.

**Límites:** solo conserva las relaciones revisadas ya soportadas. No amplía otras familias NAR ni deduce alias, identidad semántica, roles sintácticos, causalidad o canon. La evidencia histórica se comprueba estructuralmente; para cotejarla con texto histórico el host debe guardar y aportar esos snapshots. No hay poda automática.


### Validación CI final de historial NAR-021 — 0.12.24

SHA de código y pruebas: `4c585869f8a5d69ea94a9dd7241076426586a05a`.

- **Área 2→3:** [run #46528961208](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46528961208), success; typecheck/build; Área 2 **621/621**, Área 3 **1046/1046**, integración **15/15**; fail 0, skipped 0.
- **Matriz global:** [run #46528961079](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46528961079), success; typecheck/build áreas 1–3; Área 1 **830/830**, Área 2 **621/621**, Área 3 **1046/1046**, E2E **21/21**; fail 0, skipped 0.

**Incidencias corregidas en CI:** tipo recursivo no compatible con TypeScript; expectativa de plan parcial por artefacto de estado faltante; fixtures/expectativas exactas de cantidad de handlers, contratos y capacidades del adaptador. Las matrices finales se ejecutaron sobre el mismo SHA indicado.


## Puerto de persistencia y recuperación del historial — 0.12.25

**ID:** `2-NAR-021-ACTION-RELATION-GRAPH-STORE-PORT-01`.

Se implementa un puerto host-injected de contrato 1.0.0 y un coordinador puro de lectura/append con CAS. La función de carga valida y restaura un historial serializado desde el almacén del proyecto; la función de append valida el grafo y los budgets antes de I/O, recarga en conflictos, reintenta con un máximo configurable y evita duplicados bajo carreras concurrentes.

**Resultado:** el paquete coordina la persistencia, pero no implementa un backend. No se declara persistencia física terminada hasta integrar y probar el almacén real del anfitrión, su durabilidad, autorización, aislamiento, backup y recuperación tras cierres.

**Pruebas añadidas:** 14 escenarios para ausencia, rehidratación, commit, idempotencia, dos formas de concurrencia, pérdida de confirmación, estado corrupto/ajeno, tokens, conflictos agotados y validación previa a I/O. CI final aprobado: Área 2→3 635/635 + 1054/1054 + 15/15; global 842/842 + 635/635 + 1054/1054 + E2E 21/21.


### Validación CI final del puerto de almacenamiento — 0.12.25

El código de Área 2 se publicó en SHA 38f429fdd8b42e0987cb9f2377e5dc455039f4ab y la corrección de una expectativa de prueba CAS en SHA 8ddea535627f36cf2240a54d4f1d485890b99b54. Las ejecuciones finales usaron descendientes en los que los cambios posteriores afectaron únicamente a las carpetas 1/ y 3/, no a 2/.

- **Área 2→3:** [run #46535853723](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46535853723), **success**. Typecheck/build correctos; Área 2 **635/635**, Área 3 **1054/1054**, integración real **15/15**; fallos 0, omitidas 0.
- **Matriz global 1→2→3:** [run #46536089437](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46536089437), **success**. Typecheck/build de las tres áreas; Área 1 **842/842**, Área 2 **635/635**, Área 3 **1054/1054**, E2E transversal **21/21**; fallos 0, omitidas 0.

El cambio desde el SHA 2→3 al SHA global contiene solo archivos de 1/ y 3/; Área 2 permaneció idéntica. La evidencia de CI valida el puerto y su coordinación CAS con almacén en memoria, no una implementación física del backend productivo del anfitrión.


## Suite de conformidad del puerto host — NAR-021

**ID:** `2-NAR-021-ACTION-RELATION-GRAPH-STORE-CONFORMANCE-01`.

Se añadió `tests/helpers/narrative-action-relation-graph-history-storage-port-conformance.mjs`, un runner de ocho invariantes reutilizable por el anfitrión mediante una fábrica `createClient()`. Verifica forma exacta de respuestas, aislamiento, lectura entre clientes, rotación de tokens, stale-write, carrera CAS de ganador único y rechazo de estado cross-project. Incluye tres pruebas meta: fake correcto, CAS que ignora tokens y factory que crea almacenes independientes.

**Estado de esta tanda:** implementación y CI aprobadas en SHA `1fdd65f824523ae70b893c09d49e5a0803614578`. Área 2→3: A2 638/638, A3 1058/1058, integración 15/15; matriz global: A1 850/850, A2 638/638, A3 1058/1058, E2E 21/21; ambos workflows success, fallos 0 y omitidas 0. No cambia el contrato ni la API runtime. La suite no acredita persistencia física tras reinicio de proceso, fsync, permisos o backups; el adaptador productivo deberá ejecutarla y añadir pruebas reales de reinicio/caída.


## Grafo de eventos de objetos revisados — NAR-021 0.12.26

**ID:** `2-NAR-021-OBJECT-EVENT-GRAPH-01`.  
**Estado:** implementación y CI aprobadas en SHA `3e67918b95845c32374717546cdd6686ca056cf8`; 656/656 tests de Área 2, 1.069/1.069 de Área 3 e integración 2→3 15/15; matriz global 856/856, 656/656, 1.069/1.069 y E2E 21/21; sin fallos ni omitidas.

Se incorpora una familia de grafo separada de las asociaciones agente–acción–objeto:

- `object-event-graph-projection` consume exclusivamente `narrative.object-event-reviews` producido por `object-event-review` en el mismo DAG, con documento/revisión exactos.
- Cada evento confirmado se convierte en nodo `object-event`; sus referencias opacas se modelan como nodos `object-reference`, `character-reference` y `location-reference`.
- Las aristas `object-event-participant` declaran el papel explícito: objeto, poseedor, ubicación, poseedor de origen/destino y ubicación de origen/destino.
- Cada nodo de evento conserva tipo de evento, `timelineId`, `chronologyOrder`, documento/revisión, evidencia UTF-16 y metadatos de revisión.
- `object-event-graph-aggregation` reúne exactamente el conjunto documental solicitado, valida revisiones y metadatos y deduplica referencias por proyecto + tipo + ID opaco.
- Rechazados y pendientes no forman nodos; sus contadores se conservan en los resúmenes por documento. Las propuestas ambiguas no se promueven; el contrato de revisión existente mantiene los casos no decididos como pendientes.
- Los límites de eventos, nodos, aristas y documentos son acumulados; al excederse se suprime el agregado completo.

**Separación y límites:** esta entrega no fusiona eventos con el grafo/historial de relaciones agente–acción–objeto, no persiste eventos en el puerto CAS existente, no deduce alias/identidad, orden cronológico entre documentos, intervalos, causas ni verdad narrativa. `reviewerId` sigue caller-attested; autenticación y autorización pertenecen al host. No equivale a cerrar NAR-021.


### Validación CI final NAR-021 — grafo de eventos de objetos 0.12.26

SHA de código y pruebas: `3e67918b95845c32374717546cdd6686ca056cf8`.

- Área 2→3 [#46541567563](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46541567563): success; typecheck/build; Área 2 **656/656**, Área 3 **1069/1069**, integración **15/15**; fallos 0 y omitidas 0.
- Global 1→2→3 [#46541567686](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46541567686): success; typecheck/build de las tres áreas; Área 1 **856/856**, Área 2 **656/656**, Área 3 **1069/1069**, E2E **21/21**; fallos 0 y omitidas 0.

Los workflows finales ejecutaron la suite completa después de corregir tres errores de tipado y las expectativas heredadas de versiones/estados del DAG. La proyección/agregación nueva quedó cubierta dentro de la suite de Área 2. Esta validación no conecta el backend productivo ni incorpora la familia al historial CAS existente.


## Sobre transversal de grafo NAR-021 — 0.12.27

**ID:** `2-NAR-021-CROSS-FAMILY-ENVELOPE-01`.  
**Estado:** código y 10 escenarios automatizados añadidos; typecheck, build, tests y CI pendientes para el SHA final.

- Se exporta `createNarrativeGraphEnvelope` y `validateNarrativeGraphEnvelope` desde el módulo `src/narrative-graph-envelope.ts`.
- El sobre 1.0.0 contiene las agregaciones existentes de `action-relation` y/o `object-event`; registra familias disponibles/ausentes y estados complete/partial con significado limitado al alcance conocido.
- Se exige el mismo proyecto, orden documental y mapa de revisiones exacto. Se revisan resúmenes, contadores, evidencias UTF-16 estructurales, referencias tipadas y enlaces de participantes sin fusionar familias.
- Se crea copia defensiva profundamente inmutable y se limita la entrada JSON (profundidad 32, dos millones de valores y presupuesto de texto acumulado).
- **No cubre:** integración DAG/runtime, persistencia, CAS, auth, exactitud literal del fragmento sin snapshot, nuevas familias, cobertura semántica o idiomas adicionales.
- No se cambia handler set, registry ni contrato común 1.0.0; el capability del adaptador se declara programático.

Documentación: `docs/NAR-021-SOBRE-TRANSVERSAL-GRAFO-0.12.27.md`.  
Pruebas: `tests/narrative-graph-envelope.test.mjs` (10 casos definidos, aún sin resultado de ejecución).


## Dependencias inter-áreas relevantes para la adquisición

- Área 1 mantiene G-DATA-30 en 0/30 paquetes completos; las fuentes inventariadas son candidatas, no recursos incorporados. Consultar su inventario de fuentes antes de usar cualquier dataset y exigir licencia, versión, checksum y cobertura por recurso.
- Área 3 añadió una E2E de snapshot UTF-8 para los 30 códigos, pero quedó pendiente por el typecheck de Área 2. Esa E2E no equivale a extracción narrativa real.
- La ruta UTF-32 del lector Área 1 no llega aún al modelo canónico/adaptador Área 2; el formato no debe considerarse soportado hasta que el recorrido y los offsets UTF-16 superen pruebas.

G-DATA-30: 0/30 acreditado. G-EXTRACT-30: 0/30 integral validado. Interpretación: BLOQUEADA.

## Regla del propietario — desarrollo propio (2026-11-30)

**Norma adoptada:** el Motor Literario completo se desarrollará con algoritmos, motores, analizadores, extractores, recursos funcionales y pruebas propios. No integrar programas, bibliotecas, SDK, paquetes funcionales, binarios, APIs, servicios ni modelos preentrenados de terceros. La política íntegra está en `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md` y se alinea con la copia transversal ya registrada en Área 3.

**Comprobación documental inicial de Área 2:** `2/package.json` no declara dependencias de runtime; declara TypeScript `^5.9.3` como dependencia directa de desarrollo y Node.js `>=22.13.0` como entorno. No se encontró `2/package-lock.json` ni `2/npm-shrinkwrap.json` en las rutas consultadas. El árbol transitivo, otros formatos de lockfile, imports, ejecución de procesos, llamadas externas, workflows y procedencia de los recursos aún no están auditados.

**Estado de cumplimiento:** REGLA ADOPTADA / AUDITORÍA TÉCNICA PENDIENTE (`OWN-02-01`). Esta anotación no certifica que el código existente esté libre de todas las dependencias funcionales externas. No se ha cambiado código ni se ha alterado el manifiesto.

**Siguiente paso:** completar `OWN-02-01` sin instalar ni borrar paquetes y, después, continuar inmediatamente la prioridad P0 de adquisición real de datos en 30 idiomas. La interpretación sigue BLOQUEADA hasta G-DATA-30 y G-EXTRACT-30.


## Avance 0.12.28 — observador propio de superficie (DATA-02/03) y auditoría OWN-02-01

**Fecha:** 2026-11-30. **ID:** `2-SURFACE-30-OBS-001`. **Código:** `src/source-surface-observations.ts`. **Versión del extractor:** 0.1.0.

Se incorporó un extractor propio que recorre el texto declarado para cada uno de los 30 códigos, genera observaciones por punto de código, conserva spans UTF-16 y superficie literal, clasifica con rangos internos escritura/categoría/dirección fuerte aproximada y devuelve tramos, contadores, advertencias y omisiones con límites de procesamiento. Se exportó por `src/index.ts`.

**Pruebas:** ocho grupos en `tests/source-surface-observations.test.mjs`: muestra por cada uno de los 30 códigos, offsets UTF-16 con carácter suplementario/combining mark, categorías y RTL aproximado, resultado parcial, sustitutos aislados, objetos hostiles/presupuestos, texto vacío y regresión de vocales tailandesas/signos matemáticos. En la validación local focalizada, la compilación estricta del módulo pasó con Node 22.16.0 y TypeScript global 5.8.3; los ocho grupos pasaron 8/8. No es la ejecución del paquete completo: la versión declarada es TypeScript 5.9.3, no se ejecutó el build/suite completa ni CI del repositorio para este snapshot.

**Límites:** muestras sintéticas propias; idioma declarado por el caller, no detectado; rangos de escritura parciales; sin grafemas, palabras, lemas, POS, morfología, sintaxis ni interpretación. No se ha evaluado todavía sobre corpus de libros reales ni gold por idioma/variante. La operación demuestra una capacidad inicial de superficie para los códigos, no soporte multilingüe integral.

**Gates:** G-DATA-30 continúa 0/30 acreditado; G-EXTRACT-30 continúa 0/30 integral validado; Fase 2 de interpretación BLOQUEADA. No se ha cambiado ese estado por el hecho de ejecutar fixtures sintéticos.

### Resultado de auditoría de propiedad OWN-02-01

- `2/package.json`: cero dependencias de runtime declaradas; TypeScript `^5.9.3` como única dependencia directa de desarrollo; Node.js `>=22.13.0` como plataforma.
- Tree de Área 2: no se encontró lockfile; por ello no queda acreditado el árbol transitivo.
- Imports: 33 módulos existentes revisados antes del nuevo módulo; no se identificaron imports externos. El módulo nuevo añade solo un import de tipos local.
- Tests: 42 archivos de prueba versionados, sin frameworks de terceros; usan Node built-ins y módulos/helpers locales. Una prueba propia automatiza el control del manifiesto/imports/cargas/procesos/red.
- No se identificaron procesos externos, ejecutables, llamadas de red ni servicios. Las expresiones `import()` vistas en un fichero son referencias de tipos TypeScript.
- Se identificó dependencia de `Intl.Segmenter` en `entity-mentions.ts` y `reviewed-descriptive-references.ts`, y de `String.normalize`/case conversion en diez módulos. Son APIs nativas del runtime, no paquetes externos, pero dejan pendiente crear algoritmos Unicode propios.
- No hay corpus/modelos externos como archivos independientes en el árbol de Área 2; las tablas y vocabularios embebidos necesitan inventario de autoría y procedencia.
- Resultado documentado en `docs/AUDITORIA_PROPIEDAD_Y_RECURSOS_OWN-02-01.md`: OWN-02-01 PARCIALMENTE CERRADA, no certificación total.

**Siguiente trabajo:** crear algoritmos Unicode y segmentación internos (OWN-02-02), auditar procedencia de cada tabla lingüística, y continuar DATA-02/03 hacia corpus reales propios por variante y señales de mayor nivel. No incorporar dependencias externas ni cambiar el orden de adquisición antes de interpretación.


## Avance 0.12.29 — segmentación propia de grafemas DATA-02

**Fecha:** 2026-11-30. **ID:** `2-GRAPHEME-30-SEG-001`. **Código:** `src/grapheme-segmentation.ts` 0.1.0. **Integración:** `src/source-surface-observations.ts`.

Se creó un segmentador de grafemas propio, sin `Intl.Segmenter`, con tablas internas de propiedades y reglas seleccionadas para CR/LF, Extend, SpacingMark, ZWJ, Prepend, Hangul, indicadores regionales, secuencias Extended_Pictographic aproximadas y subconjunto de conjunciones Devanagari/Bengali/Tamil. Conserva `surface` literal y offsets UTF-16. Los presupuestos no emiten un clúster incompleto y señalan el inicio exacto de la zona pendiente. La observación de superficie ahora entrega puntos de código y grafemas en una misma respuesta.

**Pruebas añadidas:** `tests/grapheme-segmentation.test.mjs` con 12 grupos: 30 códigos, combinantes, CR/LF/controles, emoji ZWJ/modificadores/banderas, Hangul, vocales y conjunciones índicas, diacríticos árabes/hebreos, límites, sustitutos aislados, entradas inválidas y texto vacío. `tests/source-surface-observations.test.mjs` verifica que la capa integrada recomponga las 30 muestras.

**CI del primer intento (commit 962899fb53b35d2b80765283bb7d11b62de972ce):** typecheck/build de las áreas 1/2/3 aprobados; las suites de Área 1 y Área 3 aprobaron, y la integración 2→3 pasó 15/15. Área 2 falló por dos errores de pruebas: el parser del guard de imports confundía una cadena literal `"from"` del léxico preposicional con un import y una expectativa antigua de `processedTextUnits` no contemplaba la reserva del último grafema incompleto. Se corrigió el parser para limitarse a declaraciones `import` y se actualizó la prueba para exigir que el clúster incompleto quede en `unprocessedRange`. La nueva CI de esos cambios todavía está pendiente.

**Límites:** algoritmo Unicode parcial, no equivalente a UAX #29 completo ni validado con corpus lingüísticos reales. No segmenta palabras de forma lingüística. Los doce grupos y las muestras por idioma son fixtures sintéticos; no acreditan adquisición integral 30/30.

**Gates:** G-DATA-30 0/30 paquetes completos acreditados; G-EXTRACT-30 0/30 adquisición integral validada; Fase 2 de interpretación BLOQUEADA. Área 1 declara que los 30 manifiestos son plantillas vacías con `resources: []`; no hay corpus autorizados incorporados en esos paquetes.

**Siguiente paso:** ampliar las tablas y reglas propias, implementar segmentación de palabras por escritura/idioma, obtener corpus propios auténticos y revisados por variante, y medir exactitud de límites/omisiones antes de cualquier interpretación.

**Cierre CI global posterior:** run #46551179618 terminó en `success`. Resultados exactos: Área 1 886/886; Área 2 1115/1115; Área 3 689/689; integración global 21/21. El typecheck/build de las tres áreas pasó. El workflow Área 2→3 #46551179658 también terminó `success`: Área 2 1115/1115, Área 3 689/689 e integración 15/15. No hay fallos de pruebas en esos workflows.


## Avance 0.12.30 — estructura superficial DATA-01

**Fecha:** 2026-11-30. **ID:** `2-SOURCE-STRUCTURE-30-OBS-001`. **Código:** `src/source-structure-observations.ts` 0.1.0. **Integración:** `src/source-surface-observations.ts`.

Se añadió un extractor propio que recupera spans de líneas, saltos CRLF/LF/CR/U+2028/U+2029, párrafos, líneas vacías, espacios y segmentos candidatos por puntuación terminal. Conserva el texto original y offsets UTF-16, declara colas sin puntuación como candidatos no terminados, y ofrece presupuestos con rango parcial. No afirma que los candidatos sean oraciones sintácticas confirmadas. La API de superficie ya incluye `sourceStructure`, además de puntos de código y grafemas.

**Pruebas creadas:** `tests/source-structure-observations.test.mjs` (10 grupos sintéticos) para muestras de los 30 códigos, saltos de línea, párrafos, puntuación multiescritura, comillas, cola sin signo, límites y entradas inválidas. La suite de CI del último cambio sigue pendiente de terminar; los resultados de 0.12.29 corresponden al snapshot anterior y no deben atribuirse a esta versión.

**Límites:** tabla de signos inicial, sin reconocimiento de abreviaturas/decimales, citas o convenciones por variante; no hace análisis sintáctico ni interpretación; no usa corpus gold. Es adquisición superficial, no comprensión lingüística.

**Gates:** G-DATA-30 continúa 0/30; G-EXTRACT-30 continúa 0/30 integral; interpretación BLOQUEADA. Área 1 mantiene sus 30 plantillas sin recursos reales acreditados.

**Siguiente paso:** validar las familias DATA-01…DATA-03 con corpus propios auténticos y revisores competentes por variante, ampliar estructura por bloques del documento canónico e implementar adquisición de palabras/unidades para escrituras con y sin espacios. No se iniciará interpretación hasta 30/30.


## CI verificada — paquete 0.12.30 / DATA-01 estructura de fuente

**Commit evaluado:** `bb82ed37d0b8ac7457a9c62d5ef0bfd9fad7cfab`.

- **Typecheck/build 1→2→3:** aprobado.
- **CI global #46552184217:** Área 1 892/892, Área 2 1115/1115, Área 3 699/699 e integración global 21/21; conclusión `success`.
- **CI Área 2→3 #46552184138:** Área 2 1115/1115, Área 3 699/699 e integración 15/15; conclusión `success`.
- **Cobertura de pruebas versionada en Área 2:** 42 archivos `.test.mjs` dentro de `2/tests/` en el snapshot verificado.
- No se detectaron fallos de pruebas en estos workflows. La advertencia de deprecación de runtime de actions pertenece a la infraestructura GitHub Actions, no a las pruebas de Área 2.

Esta CI no cambia el estado de aceptación lingüística: G-DATA-30 continúa 0/30 y G-EXTRACT-30 0/30 integral validado. Los fixtures de los 30 códigos son sintéticos; faltan paquetes de recursos y corpus auténticos propios, gold, revisión y métricas por variante. Interpretación bloqueada.


## CI global 0.12.30

**Commit:** `bb82ed37d0b8ac7457a9c62d5ef0bfd9fad7cfab`. **Resultado:** SUCCESS.

- Typecheck/build de Áreas 1, 2 y 3: aprobados.
- Área 1: **892/892**.
- Área 2: **1115/1115**.
- Área 3: **699/699**.
- Integración global 1→2→3: **21/21**.
- Workflow Área 2→3: Área 2 **1115/1115**, Área 3 **699/699**, integración **15/15**.

Los tests incluyen los diez grupos de `source-structure-observations.test.mjs`; los resultados son técnicos y no convierten fixtures sintéticos en corpus gold. G-DATA-30 y G-EXTRACT-30 siguen 0/30 integral y la interpretación continúa bloqueada.


## Avance 0.12.31 — DATA-03 unidades textuales propias

**Fecha:** 2026-11-30. **ID:** `2-SOURCE-TEXT-UNITS-30-001`. **Código:** `src/source-text-units.ts` 0.1.0. **Integración:** `src/source-surface-observations.ts`.

Se añadió una capa de unidades textuales que preserva superficie literal y offsets UTF-16. Para idiomas con espacios emite candidatos ortográficos; para vietnamita etiqueta sílabas ortográficas, no palabras; para coreano etiqueta unidades eojeol, no morfemas; para chino/japonés/tailandés utiliza un léxico interno pequeño y provisional con coincidencia más larga, conservando secuencias sin coincidencia como `unresolved-script-run`. No usa segmentadores o diccionarios de terceros. La capa se integra en `textUnits` dentro de la salida del observador principal.

**Pruebas:** `tests/source-text-units.test.mjs` añade 16 grupos sintéticos: muestras de los 30 códigos, reconstrucción literal, puntuación/apóstrofos, coincidencias provisionales zh/ja/th, unknown runs, vietnamita, coreano, RTL/diacríticos, UTF-16 y presupuestos. La prueba de superficie comprueba reconstrucción de unidades junto a las demás capas.

**Primer resultado CI:** Área 2 compiló y typecheck pasó; la suite encontró 1 expectativa incorrecta: el test consideraba `物語` desconocido aunque ya está incluido en el léxico semilla. El test se corrigió para esperar `lexicon-word-candidate`, y conservar `山中` como tramo no resuelto. El siguiente CI del commit `c69bbf2b53b1a9ce1da8db0c2c217e8868b9ca96` (versión 0.12.31) está en ejecución al registrar esta entrada; no se anticipan sus resultados.

**Límites:** el léxico CJK/Thai es pequeño; los candidatos ortográficos no garantizan palabra lingüística; faltan variantes, corpus auténticos, gold, revisión competente y métricas. No se implementa lematización, POS, morfología ni sintaxis. Las fixtures son sintéticas.

**Puertas:** G-DATA-30 0/30; G-EXTRACT-30 0/30 integral validado; interpretación BLOQUEADA. El README maestro de Área 1 declara 30 plantillas con arrays `resources` vacíos. La incorporación de una semilla en código no reemplaza los recursos/corpus requeridos.

**Siguiente paso:** obtener corpus propios auténticos con permisos y revisión competente por variante, expandir los léxicos internos con trazabilidad, medir límites/precisión/recobrado y cubrir DATA-04/05 sin interpretar hasta superar 30/30.


## Avance 0.12.32 — observador combinado de cuatro capas 0.2.0

**Fecha:** 2026-11-30. **Código:** `src/source-surface-observations.ts`. La API principal ahora devuelve puntos de código/escritura, grafemas, estructura documental y unidades de texto en un solo resultado. La versión del extractor combinado se incrementó a 0.2.0 porque su contrato de salida incorpora `textUnits`. El nuevo límite `unprocessedRange` y la parcialidad agregada reflejan el primer offset no procesado entre todas las capas.

Se añadió `docs/SOURCE_SURFACE_OBSERVATIONS-0.2.0.md`; la ficha 0.1.0 quedó marcada como histórica. El paquete se incrementó a 0.12.32.

**Validación anterior de la funcionalidad DATA-03 (paquete 0.12.31, commit `c69bbf2b53b1a9ce1da8db0c2c217e8868b9ca96`):** CI global exitosa: Área 1 892/892, Área 2 715/715, Área 3 1122/1122, integración global 21/21. CI específica 2→3 exitosa: las mismas suites de Área 2/3 e integración 15/15. **CI del observador 0.2.0/paquete 0.12.32:** commit `1ce7d5b43d594f153ec1dfb9d14d6a5953bfc587`, run global #46554027955, conclusión `success`: typecheck/build aprobados; Área 1 892/892, Área 2 715/715, Área 3 1123/1123, integración global 21/21. Workflow específico Área 2→3 #46554028026, conclusión `success`: Área 2 715/715, Área 3 1123/1123, integración 15/15. Los tests técnicos pasaron; los gates lingüísticos siguen 0/30.

**Puertas lingüísticas:** G-DATA-30 0/30; G-EXTRACT-30 0/30 integral validado; interpretación BLOQUEADA. La validación técnica no reemplaza corpus reales/gold ni evaluación lingüística.


## Bloqueo de integración externo — Área 3 (HEAD compartido 2026-12-01)

Tras la validación exitosa del paquete 0.12.32 en el commit `1ce7d5b43d594f153ec1dfb9d14d6a5953bfc587`, Área 3 publicó cambios posteriores en `main`. La CI independiente de Área 3 #46554326869, sobre el HEAD compartido `d589fd3c1ac3a56ecf19796dbdbf0c9e2981b5d0`, falla en typecheck con seis errores TS18048: `representative` podría ser `undefined` en `3/src/multilingual-corpus-readiness.ts`, líneas 273, 274, 276, 278, 279 y 281.

**Responsabilidad:** Carpeta 3; fuera del alcance de escritura de Área 2. No se modifica ni se intenta corregir ese archivo. El paquete 0.12.32 de Área 2 ya pasó build/typecheck, sus pruebas 715/715, Área 3 1123/1123 e integración global 21/21 en el snapshot `1ce7d5b`. El fallo posterior de Área 3 no debe atribuirse a los módulos de Área 2. La integración del HEAD actual queda pendiente hasta que el propietario de Área 3 corrija y reejecute su typecheck.


## 2026-11-30 — DATA-08: primer extractor propio de límites de cita (paquete 0.12.33)

**ID:** `2-DATA-08-QUOTE-BOUNDARIES-30-001`. Se añadió `src/source-quote-observations.ts` 0.1.0 y su exportación pública. El productor obtiene spans de cita tipográfica candidatos, contenido literal, delimitadores, profundidad de anidamiento, cierres huérfanos y aperturas no cerradas. Mantiene proyecto/documento/revisión y offsets UTF-16 del snapshot, con presupuestos y rango no procesado. Se añadieron `tests/source-quote-observations.test.mjs` y `docs/SOURCE_QUOTE_BOUNDARIES-0.1.0.md`; el paquete pasa a 0.12.33.

**Prueba focalizada:** compilación estricta aislada del módulo con TypeScript global 5.8.3 y **10/10 pruebas** de Node aprobadas. Los tests incluyen fixtures sintéticas en los 30 códigos declarados, anidamiento, estilos de delimitador, apóstrofos ambiguos, aperturas/cierres incompletos, offsets UTF-16 y presupuestos. No se ejecutó aquí la suite completa del paquete ni CI del repositorio; la validación integral del snapshot queda pendiente.

**Límites:** el catálogo de comillas es parcial, recibe idioma declarado y no detecta locale/variante. No confirma diálogo/pensamiento ni asigna hablantes; fixtures no equivalen a corpus reales ni gold. G-DATA-30 sigue **0/30**, G-EXTRACT-30 **0/30 integral validado**, DATA-08 sin aceptación 30/30 y Fase 2 de interpretación **BLOQUEADA**.


### Confirmación posterior de CI — commit DATA-08 `868cbd3e54e404388dc28624d173dc9c63ca1e84`

Los workflows posteriores al commit terminaron con conclusión `success`:

- CI global [#46556100989](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46556100989): typecheck/build de Áreas 1, 2 y 3 aprobados; Área 1 **892/892**, Área 2 **725/725**, Área 3 **1130/1130** e integración global **21/21**.
- Integración Área 2→3 [#46556101063](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46556101063): typecheck/build de ambas áreas aprobados; Área 2 **725/725**, Área 3 **1130/1130** e integración **15/15**.

Las diez nuevas pruebas DATA-08 están incluidas en la suite de Área 2, que pasa de 715 a 725. **Esta CI demuestra integridad técnica del snapshot, no validación lingüística 30/30.** G-DATA-30 y G-EXTRACT-30 conservan 0/30; interpretación BLOQUEADA.


## 2026-11-30 — Observador integrado de cinco capas, DATA-08 (paquete 0.12.34)

**ID:** `2-SURFACE-30-OBS-003`. Se integró `observeNarrativeQuoteBoundaries` en `observeNarrativeSourceSurface` como `quoteBoundaries`; el observador sube de 0.2.0 a 0.3.0 y el paquete de 0.12.33 a 0.12.34. La parcialidad de citas ahora participa en el estado global y su rango UTF-16 se considera al calcular el primer offset pendiente. Las advertencias del productor se conservan en el agregado.

Se añadieron dos pruebas del agregador: spans de cita anidados preservados en la salida principal y propagación de parcialidad al resultado conjunto. Ficha nueva: `docs/SOURCE_SURFACE_OBSERVATIONS-0.3.0.md`; la ficha 0.2.0 queda como histórica.

**Validación de este cambio:** pendiente de la CI del commit 0.12.34. La CI exitosa registrada para 0.12.33 no se extrapola a esta integración nueva. G-DATA-30 continúa 0/30, G-EXTRACT-30 0/30 integral y la Fase 2 sigue BLOQUEADA. Las pruebas de esta integración siguen siendo sintéticas.


## 2026-12-01 — DATA-INT-30: bloqueo del snapshot compartido para 30 idiomas

Auditoría del contrato: `contracts.ts` limita `EngineLanguage` a `es | pt | en | und`, y `DocumentSnapshot.language` depende de ese tipo. El observador directo `source-surface-observations` admite 30 códigos con su tipo local, pero no está registrado como módulo DAG ni tiene handler incorporado. En consecuencia, la API directa no acredita ingestión 30/30 por el camino canónico.

No se modificaron unilateralmente las copias de `CONTRATO_INTEGRACION.md` en Áreas 1 y 3. Se documentó la propuesta de migración coordinada en `docs/PROPUESTA_CONTRATO_ENTRADA_30_IDIOMAS.md` y se añadió DATA-INT-30 como bloqueo P0. Próximo paso: acordar versión mayor de contrato, 30 códigos más `und`, metadatos de variante/locale, migrar adaptadores y consumidores, y después registry/handler/artefacto con pruebas.

**Puertas:** G-DATA-30 0/30; G-EXTRACT-30 0/30 integral. Las pruebas de CI de los módulos nuevos son técnicas y sintéticas, no gold lingüístico. Interpretación BLOQUEADA.


## 2026-11-30 — DATA-EVAL-30: evaluador propio de extracción gold 0.1.0 (paquete 0.12.35)

Se añadió `src/source-acquisition-gold-evaluation.ts` y se exportó `evaluateSourceAcquisitionGold`. Compara la salida del observador de superficie 0.3.0 con anotaciones adjudicadas en el test de un corpus propio. Mide familias de escalares/escritura, grafemas, líneas, párrafos, candidatos de oración, saltos, unidades textuales y citas. Calcula TP/FP/FN, precisión/recobrado/F1 por código base, tag/variante y familia sin promedios entre idiomas.

La entrada exige origen creado/encargado, derechos/procedencia/creador, tres documentos, dos fuentes independientes, dos géneros, test separado, dos revisores y adjudicación; requiere una fila exhaustiva documento test × familia, con vacíos adjudicados. Los spans gold se verifican contra el slice literal del snapshot y el informe no devuelve el texto fuente. Los estados parciales se propagan. La API no autentica las referencias de derechos/revisores y no calcula SHA-256; depende de la verificación de archivos de Área 1 y de metadatos caller-attested.

Se añadieron diez grupos de tests sintéticos: comparación exacta y métricas, 30 códigos de contrato, separación de variantes, gold vacío, parcialidad, offsets/excerpts, revisión/adjudicación, revisiones/documentos ajenos, cobertura exhaustiva y entradas hostiles. **No son corpus reales.** En la auditoría del mismo HEAD, los 30 manifiestos de Área 1 muestran `resources: []`; no hay textos auténticos/gold propios para ejecutar este evaluador.

G-DATA-30 permanece 0/30, G-EXTRACT-30 0/30 integral y la Fase 2 sigue bloqueada. Próximo paso: recibir/crear/encargar corpus originales autorizados por variante, preparar la partición test y gold revisado, ejecutar estas métricas y cerrar las brechas por idioma sin promedios.


### Enmienda DATA-EVAL-30 — variante comprobada en el snapshot

Se corrigió el primer contrato de evaluación para exigir que cada snapshot test declare `languageTag` y coincida con el tag del manifiesto gold. Los mínimos de tres documentos, dos fuentes independientes y dos géneros se verifican por variante BCP 47; un idioma o variante con pocos documentos no se compensa con el volumen de otra. Se agregaron dos pruebas negativas para desacuerdo de tag y mínimo por variante. La suite final contiene 12 grupos sintéticos. No hay corpus reales incorporados, así que no se ejecutó medición lingüística.


## Enmienda DATA-EVAL-30 — trazabilidad del archivo y revisión por variante

La versión de código final 0.1.0 añade dos controles obligatorios:

1. Cada documento del manifiesto gold debe identificar `sourceResourceId` y `sourceSha256` (64 caracteres hexadecimales) del recurso binario original auditado por Área 1. Cada snapshot test debe traer los mismos valores y ambos deben coincidir con el manifiesto. El evaluador no recalcula ni autentica el hash; el SHA-256 debe provenir del intake/auditor de Área 1.
2. La revisión del gold deja de ser global: el manifiesto incluye un registro de revisión por cada tag BCP 47. Cada registro requiere dos referencias distintas de revisores, fecha, evidencia y adjudicación. Una variante sin su propia revisión se rechaza. La competencia de los revisores y la autenticidad de contratos son referencias caller-attested.

La suite final alcanza **14 grupos de pruebas sintéticas**, incluidos desacuerdo de tag/variante, falta de revisión por variante y mismatch de resource ID/SHA-256. Estos tests verifican los controles del evaluador; no sustituyen datos reales ni una evaluación lingüística.


## 2026-11-30 — DATA-09: adquisición de secuencias numéricas (paquete 0.12.36)

**ID:** 2-DATA-09-NUMERIC-SEQUENCES-30-001.

Se añadió src/source-numeric-observations.ts 0.1.0 con observeNarrativeNumericSequences. Recupera secuencias de dígitos en ocho bloques explícitos (ASCII, árabe-índico, árabe-índico extendido, devanagari, bengalí, tamil, tailandés y ancho completo). Conserva separadores permitidos solo cuando están flanqueados por dígitos, sistemas mezclados, conteos, superficie literal, ordinal, offsets UTF-16 y presupuesto parcial.

El observador combinado sube a 0.4.0: numericSequences participa en el estado agregado, advertencias y primer rango no procesado. El evaluador gold sube a 0.2.0 e incorpora la familia numeric-sequence; admite maxNumericCandidates y propaga parcialidad a las métricas por variante.

**Archivos nuevos:** src/source-numeric-observations.ts; tests/source-numeric-observations.test.mjs; docs/SOURCE_NUMERIC_OBSERVATIONS-0.1.0.md; docs/SOURCE_SURFACE_OBSERVATIONS-0.4.0.md; docs/SOURCE_ACQUISITION_GOLD_EVALUATION-0.2.0.md.

**Archivos actualizados:** src/source-surface-observations.ts; src/source-acquisition-gold-evaluation.ts; src/index.ts; tests/source-surface-observations.test.mjs; tests/source-acquisition-gold-evaluation.test.mjs; package.json; docs/PRIORIDAD_P0_ADQUISICION_30_IDIOMAS.md; docs/MATRIZ_COBERTURA_30_IDIOMAS.md; docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md; docs/INVENTARIO_MAESTRO_CAPACIDADES.md; PLAN_DE_TRABAJO.md; ESTADO_Y_PROGRESO.md; BITACORA_DE_DESARROLLO.md.

**Pruebas añadidas:** diez escenarios del extractor numérico, dos escenarios de integración del observador y dos escenarios del evaluador gold. Son fixtures sintéticas. No se ejecutó aquí typecheck/build/suite/CI porque esta sesión editó el repositorio mediante GitHub remoto sin entorno local de ejecución. CI del nuevo commit queda pendiente y no se afirma que haya pasado.

**Límites:** no es un parser de números; no interpreta fecha/hora/importes/cantidades; no cubre todos los bloques Unicode Nd ni numerales escritos con palabras. Los 30 códigos declarados solo prueban aceptación contractual con ASCII sintético; las muestras de sistemas son fixtures y no representan manuscritos reales.

**Puertas:** G-DATA-30 0/30; G-EXTRACT-30 0/30 integral validado; DATA-09 implementado técnicamente, sin gold lingüístico. Interpretación BLOQUEADA.



### Cierre de validación CI — DATA-09 / paquete 0.12.36

Commit validado: [2a89149714732656038989e309433f241b827146](https://github.com/jmpixelapp-jpg/desarrollo/commit/2a89149714732656038989e309433f241b827146).

- [x] Integración Área 2→3: [workflow #46562843172](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46562843172), **success**. Typecheck/build de Áreas 2 y 3, suites de ambas áreas e integración real 2→3 completadas.
- [x] Matriz global 1→2→3: [workflow #46562842963](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46562842963), **success**. Typecheck/build de las tres áreas, suites de Áreas 1/2/3 e integración cruzada completadas.

Esto acredita la validación técnica del snapshot 0.12.36, no corpus auténtico ni precisión lingüística 30/30. Los tests DATA-09 son sintéticos. G-DATA-30 = 0/30 y G-EXTRACT-30 = 0/30 integral validado; la Fase 2 continúa BLOQUEADA.


## 2026-11-30 — DATA-10: recepción y observación verificable por lotes (paquete 0.12.37)

**ID:** `2-DATA-10-SOURCE-ACQUISITION-BATCH-001`.

Se añadió `observeSourceAcquisitionBatch` en `src/source-acquisition-batch.ts`. La entrada exige proyecto, tags objetivo BCP 47 provenientes de Área 1 y documentos con snapshot y referencias de origen, bytes/hash original, derechos, privacidad, originalidad, autoría humana, revisión lingüística, escritura, dirección y partición. Los 30 idiomas deben estar presentes en el alcance objetivo; el API devuelve una fila por cada tag objetivo aunque no haya documentos.

El lote agrupa `nb` y `nn` dentro del idioma base `no`, preservando sus tags. Por variante exige 3 documentos, 3 fuentes, 2 creadores, 2 géneros, development/validation/test y extracción completa para declarar `readyForGoldAnnotation`. Una misma fuente no puede atravesar particiones.

Se añadió `src/sha256-utf8.ts`: SHA-256 propio sobre texto UTF-8, sin `crypto`, `TextEncoder`, paquetes ni servicios en runtime. Área 2 comprueba la longitud y hash del texto canónico recibido. El SHA del archivo original sigue siendo evidencia del intake/auditor de Área 1, porque Área 2 no recibe sus bytes.

Se añadieron 17 pruebas de lote y 5 pruebas del algoritmo SHA-256. Son fixtures sintéticas. Typecheck/build/suite/CI del nuevo commit quedan pendientes hasta que terminen los workflows.

**Auditoría del corte:** 30/30 manifiestos Área 1 leídos; todos con `packageVersion: 0.0.0` y `resources: []`. Los manifiestos declaran 97 variantes en total. El registro operativo de Área 3 indica 0/97 variantes con originales aceptados; 0 creadores y 0 encargos/derechos acreditados. No hay material original autorizado incorporado que Área 2 pueda procesar en esta sesión.

**Límites:** la API es directa, no está registrada como handler DAG y no amplía `EngineLanguage = es|pt|en|und`. Las aprobaciones y referencias humanas son caller-attested, no autenticadas. El informe no incluye texto. No se ha modificado ningún contrato de las otras áreas.

**Puertas:** G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30 integral validado; interpretación BLOQUEADA.


## Cierre de CI DATA-10 — commit `eaa533d08be38ed61a743b6d5a1d928de185c9f9`

Validación completada el 2026-12-01 UTC sobre el código DATA-10:
- [Área 2→3, workflow #46565471336](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46565471336): **success**; typecheck/build; Área 2 777/777, Área 3 1152/1152, integración 2→3 15/15; fallos 0, omitidas 0.
- [Matriz global 1→2→3, workflow #46565471194](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46565471194): **success**; typecheck/build de las tres áreas; Área 1 923/923, Área 2 777/777, Área 3 1152/1152, integración global 21/21; fallos 0, omitidas 0.

**Interpretación correcta del resultado:** queda validada la compilación y la suite de software del receptor de lotes. No queda validada la obtención de corpus. Los tests de DATA-10 emplean fixtures sintéticas para verificar el programa y no son corpus reales. El CI no cambia ningún contador de recursos.

**Estado real al cierre:** manifiestos Área 1 con `resources: []` en 30/30; originales aceptados 0/97 variantes; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; interpretación bloqueada. El avance técnico no debe comunicarse como avance de adquisición.

**Próxima tarea P0:** incorporar material fuente original y autorizado al intake privado de Área 1 y registrar su evidencia real. No crear más extractores ni promover fixtures para hacer subir contadores. Una prueba técnica aprobada no sustituye un recurso de origen.


## DATA-11 — entrada ejecutable local de corpus JSONL (paquete 0.12.38)

Se implementa el puente ejecutable Área 1 → Área 2 para los recursos reales ya recibidos localmente. `npm --prefix 2 run ingest:own-data -- --project-id ID` recorre el registro de 30 paquetes, abre sus manifiestos y procesa recursos staged `literary-corpus`, `dialogue-corpus` y `gold-evaluation` en JSONL. Lee bytes originales, valida rutas/archivos regulares, SHA-256 y byteLength, decodifica UTF-8 de manera estricta y vuelve a calcular digest por documento. Cada documento pasa por las 14 familias propias de observación de superficie.

El informe entrega filas por idioma y tag objetivo, recibos por documento sin texto, familia, hashes, fuentes, titulares, géneros, particiones, contadores, recursos pendientes/aprobados/bloqueados y omisiones. Los 97 tags se obtienen de los manifiestos en tiempo de ejecución; no se hardcodean como lista fija. Recursos `pending` pueden ser observados para depuración pero no suman cobertura aprobada. No se modifica Área 1, no se suben corpus ni contratos, no se descargan textos y no se generan ejemplos.

**Comando:** `npm --prefix 2 run ingest:own-data -- --project-id motor-literario --output /tmp/motor-literario-ingestion-report.json`. El reporte debe guardarse fuera del repositorio porque puede incluir IDs y referencias privadas, aunque excluye el texto del manuscrito.

**Estado al registrar:** implementación y pruebas añadidas; typecheck/build/CI del paquete 0.12.38 pendientes de ejecución. El repositorio sigue sin paquetes locales staged con recursos. El comando es la entrada efectiva; hasta que haya archivos originales locales autorizados su salida seguirá indicando 0 documentos. G-DATA-30 y G-EXTRACT-30 no cambian.


## PROPIO-02 — Registro histórico: originales propios para DATA-10/DATA-11 (2026-11-30; alcance aclarado 2026-12-06)

La decisión del 2026-11-30 conserva su vigencia únicamente para clasificar y aceptar el inventario de originales humanos propios: DATA-10 admite `project-created`; DATA-11 admite `project-authored`; JSONL de esos intake exige `rightsBasis: author-owned`. La frase histórica «no incorporar contenido de terceros bajo ninguna finalidad» quedó supersedida como prohibición general por PROJECT_PERMISSIONS.md y DATA-159 el 2026-12-06. Los materiales externos admitidos para desarrollo se registran como externos y no se convierten en originales humanos propios ni gold. El texto generado por IA debe marcarse como tal y no puede suplantar autoría humana ni corpus empírico.

**Código actualizado en esta área:** DATA-10 y DATA-11 rechazan `project-commissioned` y licencias/permisos directos de terceros; se añadieron pruebas negativas específicas. La secuencia no cambia: adquisición propia en 30 idiomas primero, interpretación después.

## 2026-11-30 — DATA-11: corrección de regresión de procedencia en el escaneo local

El CI del commit `84ce4cb63aac28a087acffa413bc997cb1b83de7` detectó que el test de recorrido local de DATA-11 esperaba tres documentos extraídos, pero su fixture JSONL seguía declarando `rightsBasis: direct-permission`. Esa entrada contradice PROPIO-02 y el parser la rechazaba correctamente; el defecto estaba en el fixture positivo, no en la política del producto.

Se corrigió el fixture sintético para usar exclusivamente `rightsBasis: author-owned`, conservando su etiqueta de prueba sintética y sin presentarlo como corpus empírico. Se añadió una regresión separada que vuelve a introducir `direct-permission` y exige que el escaneo lo marque `blocked`, con cero documentos y cero recursos aprobados. No se debilitó el validador ni se admitieron permisos/licencias de terceros.

**Validación:** typecheck/build pasaron en la CI anterior; en esa ejecución Área 2 quedó en 795/796 por este fixture. La nueva suite y los workflows del commit de corrección quedan pendientes al publicar. Los fallos concurrentes observados en Área 1 (hash de un XML suplementario) y Área 3 (`zh-Hans`) están fuera de `2/` y no se modifican aquí.

**Efecto sobre datos reales:** ninguno. El texto del fixture solo prueba el código. No se recibió ningún documento real nuevo; G-DATA-30 = 0/30, G-EXTRACT-30 = 0/30 integral y la interpretación permanece bloqueada. Siguiente paso P0: procesar originales creados dentro del proyecto cuando estén disponibles localmente, no generar fixtures para simular adquisición.

## Cierre CI — corrección de procedencia DATA-11 / commit ce3b8d8

Se verificó la CI asociada al commit `ce3b8d8b4e80ed5df3c80b2ef8294cc8f6893669`:

- [Área 2→3, workflow #46570395956](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46570395956): typecheck/build **aprobados**; Área 2 **797/797**, Área 3 **1156/1157** (un fallo ajeno en `3/tests/original-seed-corpus-30.test.mjs`, tag `zh-Hans`); integración real 2→3 **15/15 aprobada**.
- [Matriz global 1→2→3, workflow #46570396002](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46570396002): typecheck/build **aprobados**; Área 1 **932/934** (dos fallos de verificación de referencias CLDR/UCD: `attributeValueValidity.xml` carece de identidad/aviso de procedencia/licencia y el verificador UCD detecta hashes SHA-256 distintos, entre otros, para `Scripts.txt`, `ScriptExtensions.txt` y `UnicodeData.txt`); Área 2 **797/797**; Área 3 **1156/1157** por `zh-Hans`; integración global **21/21 aprobada**.

**Resultado de Área 2:** fixture positiva y regresión negativa validadas en ambas matrices. No hay fallos de typecheck/build, suite de Área 2 ni integración 2→3. El workflow global permanece fallido debido a las suites de Áreas 1 y 3; no debe describirse como CI global verde.

**Límite de originalidad — snapshot histórico de este corte, no prohibición general vigente:** los commits de otras sesiones incorporaron archivos de referencia CLDR/UCD en `1/`. Área 2 no los consume ni los incorpora. La instrucción de no incorporar contenido de terceros reflejaba la política de aquel momento y quedó supersedida como prohibición general el 2026-12-06 por PROJECT_PERMISSIONS.md; cualquier uso actual de CLDR/UCD u otra fuente debe evaluarse por derechos, finalidad y política del área consumidora. Esta nota histórica no convierte esos archivos en recursos aprobados ni en corpus activo. Esta sesión no modificó `1/` ni `3/`.

**Datos:** los fixtures de las pruebas son material sintético interno y solo validan software. No se recibió corpus real en esta corrección; G-DATA-30 = 0/30, G-EXTRACT-30 = 0/30 integral y la Fase 2 permanece bloqueada.


## 2026-11-30 — DATA-11 0.2.0: salida CLI fail-closed

Se corrigió la semántica de salida de `npm --prefix 2 run ingest:own-data`. Antes devolvía 0 tanto para `empty` como para `partial`, aunque el informe mostrara cero corpus o cobertura incompleta. Ahora `ingestionExitCode` asigna: `observed=0`, `blocked=2`, `empty=3`, `partial=4`, estado desconocido=5. El informe sigue escribiéndose antes de devolver un código no cero e incluye `cliExitCode`; el resumen de stdout incluye `exitCode`.

Se añadieron pruebas de la tabla de códigos y dos recorridos de CLI con directorios temporales: recepción vacía (30 idiomas/97 variantes, cero documentos, código 3) y recepción parcial (una variante sintética de prueba, código 4). Ninguna fixture se incorpora como corpus empírico.

La versión del paquete pasa de 0.12.38 a 0.12.39. El alcance sigue limitado a `2/`; el comando es solo lector y no modifica Área 1.

**Estado de datos verificado en `main`:** se inspeccionaron individualmente los 30 manifiestos actuales. Todos conservan `packageVersion: 0.0.0` y `resources: []`. Suman 97 tags objetivo; hay 0 recursos corpus declarados y 0 documentos recibibles en el repositorio. No se cambia el estado de ninguna variante.

**Puertas:** G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; Fase 2 BLOQUEADA. La prueba de código no equivale a recepción real. Typecheck/build/suite/CI del nuevo commit deben comprobarse después de publicar.


## DATA-11 0.2.0 — corrección de inicialización de código de salida

La primera ejecución CI del commit `dff0e1269afbddcceef08d48415d782c2d8c5cbb` encontró que `main()` usaba `exitCode` en la escritura/respuesta sin inicializarlo. Se corrigió calculándolo mediante `ingestionExitCode(report.status)` antes de serializar el informe. El JSON guardado ahora incluye `cliExitCode`, el resumen stdout incluye `exitCode` y el proceso devuelve esa misma variable. Las pruebas de recorrido CLI vacío/parcial ya cubren la ruta afectada.

Esta corrección no cambia la tabla de estados ni los datos. La CI del nuevo commit debe confirmar typecheck/build y la suite completa de Área 2 antes de declarar cierre.


## DATA-11 0.2.0 — precisión del alcance de variantes en fixtures

La primera CI del recorrido CLI informó correctamente `expectedVariantCount=39` para el árbol temporal usado por `area1-local-corpus-scan.test.mjs`. Ese fixture contiene 30 manifiestos de prueba, pero solo 39 tags explícitos; no reproduce los 97 tags del inventario remoto actual. Las expectativas de CLI se cambiaron a una constante derivada de los tags que contiene el propio fixture, y el nombre del test dejó de atribuirle 97 variantes.

La auditoría del repositorio sigue separada: los 30 manifiestos remotos suman 97 tags y declaran cero recursos. La cifra 39 solo describe la fixture sintética parcial del test. Ninguna de ambas cifras representa corpus recibido o cobertura lingüística validada. No cambian G-DATA-30 ni G-EXTRACT-30.


## Corrección de auditoría — semilla léxica LNG-011B.5 / DATA-12 (2026-11-30)

La auditoría original describía el estado anterior a la publicación de la semilla; queda sustituida como descripción del HEAD actual. Área 1 incorporó después 30 recursos `lexicon`, uno por idioma base. Área 2 comprobó remotamente 30 archivos JSONL con 16 filas cada uno: **480 borradores léxicos**. Todas las filas declaran `project-original-ai-assisted-draft` y `pending-native-speaker-review`; los 30 manifiestos conservan revisión `pending`.

Cobertura actual: 30/30 idiomas base, 30/97 variantes y 30/1.358 pares familia × variante; solo 1/14 familias. No es corpus de escritura humana ni gold. G-DATA-30 y G-EXTRACT-30 siguen bloqueadas; interpretación BLOQUEADA.

DATA-12 en Área 2 realiza validación estructural de estos archivos y mantiene los datos separados del corpus. La validación no sustituye la revisión lingüística humana ni certifica los lemas.


CI commit e4f1f098: typecheck/build de Área 2, suite Área 2 e integración real 2→3 aprobados; suites de Áreas 1 y 3 continúan con fallos propios.


## DATA-13 — estado verificado del intake orthography-unicode (2026-12-01)

**Paquete Área 2:** 0.12.46  
**Última validación de código:** commit f3d440f

El escáner local de Área 2 procesa ahora tres flujos separados: léxico original, muestras orthography-unicode y corpus literario/dialogal/gold. Para orthography-unicode se verifican 30 archivos JSONL, uno por idioma base y seis muestras por archivo (180 muestras). El parser comprueba archivo regular, ruta bajo el paquete, UTF-8 estricto, byteLength, SHA-256, referencias de titularidad/creador/fuente, privacidad, idioma/variante base, scripts, dirección, esquema de seis tipos, IDs y correspondencia literal entre texto y puntos de código. La salida excluye muestras y notas.

Inventario que el intake recibe estructuralmente:
- Lexicon: 60 recursos JSONL y 1.440 entradas (30 core × 16; 30 expanded × 32).
- Orthography-unicode: 30 recursos JSONL y 180 muestras (30 × 6).
- Corpus literario/dialogal/gold: 0 documentos recibidos por esta entrada.

Todos los recursos léxicos y ortográficos son borradores originales asistidos por IA, con revisión pending. No se presentan como escritura humana, no se promueven a gold y no abren ninguna puerta P0. Cobertura en estas familias: tags base de 30/30 idiomas; 30/97 variantes; 2/14 familias. Las variantes regionales no reciben cobertura por inferencia.

**Puertas:** G-DATA-30 completo = 0/30; G-EXTRACT-30 integral = 0/30. La fase de interpretación continúa BLOQUEADA hasta que exista adquisición original y revisión suficiente en las 14 familias por variante, corpus pertinente y evaluación gold demostrable.

**CI commit f3d440f:** Typecheck/build de Área 2 correcto; suite Área 2 818/818, 0 fallidas; prueba viva de 30 paquetes y 90 recursos aprobada; integración real 2→3 aprobada. El workflow global permanece fallido por pruebas externas: Área 1 reporta discrepancias de integridad CLDR/UCD; Área 3 falla su prueba regional zh-Hans. No se modificaron rutas fuera de 2/.


## DATA-13.1 — auditoría de coherencia de muestra multi-escritura

Se amplía DATA-13 para no limitarse a comprobar la presencia de una etiqueta. El intake analiza la muestra etiquetada `mixed-script-sample` con un clasificador determinista propio y rangos internos acotados para 13 escrituras. Exige como señal mínima reconocible dos escrituras de letras distintas; números, puntuación, marcas y espacios no cuentan como segunda escritura. Si no detecta dos escrituras, registra una advertencia de calidad, conserva el recurso en `pending-review` y no cambia `gateEffect: none`.

La auditoría viva de los 30 recursos ortográficos encuentra 16 advertencias en el snapshot actual: `cs, da, de, en, es, fr, id, it, nl, no, pl, pt, ro, sv, tr, vi`. El reporte solo incluye scripts reconocidos, recuento y código de advertencia; no expone texto, notas, sampleId ni puntos de código. Los otros 14 recursos muestran al menos dos escrituras reconocibles en su muestra mixta. El clasificador es parcial y no equivale a cobertura Unicode completa.

**Paquete previsto:** 0.12.47. Typecheck/build/suite/CI del commit nuevo deben comprobarse antes de declarar cierre. Puertas sin cambio: G-DATA-30 = 0/30, G-EXTRACT-30 = 0/30; interpretación BLOQUEADA.


## Cierre CI DATA-13.1 — paquete 0.12.47 (2026-12-01)

Commit de código: [dc5d1c658b6cde326ea87e7ea3055e0a7c167ac5](https://github.com/jmpixelapp-jpg/desarrollo/commit/dc5d1c658b6cde326ea87e7ea3055e0a7c167ac5).

- Workflow Área 2→3 [#46577247197](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46577247197): typecheck/build correcto; Área 2 **821/821**, 0 fallidas; integración real 2→3 **15/15**. El workflow completo queda fallido por 2 pruebas de la suite de Área 3.
- Workflow cruzado [#46577247148](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46577247148): typecheck/build correcto; Área 2 **821/821**, 0 fallidas; integración real 1→2→3 **21/21**. El workflow completo queda fallido por 4 pruebas de Área 1 y 2 de Área 3.
- Resultado atribuible a Área 2: verde en compilación, pruebas e integración; los errores del workflow se encuentran en las suites de otras áreas. No se modificó ninguna ruta fuera de `2/`.
- La auditoría viva confirma 16 advertencias de señal mixta en el snapshot actual, y los tests verifican que las salidas no exponen texto, IDs ni arrays U+.
- Sin cambio de cobertura ni puertas: 30/97 tags en las dos familias estructurales; 2/14 familias; corpus humano literario/dialogal recibido por este intake = 0; G-DATA-30 = 0/30 y G-EXTRACT-30 integral = 0/30. Borradores asistidos por IA siguen pending; interpretación BLOQUEADA.


## Corrección de compilación de vista Unicode — paquete 0.12.49 (2026-12-01)

El commit concurrente `8814d504e7eb1d4327096b335adeabcf25c1debf` añadió la vista reversible de consulta Unicode, pero la tabla `DECOMPOSITIONS` quedó con el par de corchetes incompleto en la entrada U+212B. TypeScript informó `TS1005: ',' expected` en la línea 42 y los dos workflows omitieron las suites al fallar el paso de compilación.

Se añade el delimitador de cierre faltante y se incrementa el paquete a 0.12.49. No se cambia ningún mapeo, regla de descomposición, normalización, comportamiento ni recurso lingüístico. La CI del commit correctivo queda pendiente de comprobación antes de cerrar la incidencia.


## Ajuste final de prueba estática de vista Unicode — paquete 0.12.50 (2026-12-01)

La CI posterior al cierre de U+212B/U+00E5 completó typecheck/build, pero la suite de Área 2 detectó una prueba estática demasiado amplia: la cadena `Intl.Segmenter` aparecía en un comentario de alcance, no en una llamada del código. La prueba ahora elimina comentarios antes de comprobar que el módulo no delega segmentación ni normalización a `Intl.Segmenter`, `.normalize(`, `.toLowerCase(` o `.toLocaleLowerCase(`.

La prueba de sustitutos aislados ya fue corregida concurrentemente para comprobar que U+D800 se conserva mientras la letra válida adyacente queda sometida al case-fold normal. Esta entrega conserva esos cambios, no modifica el algoritmo ni los recursos lingüísticos y mantiene el paquete en 0.12.50. La CI de este ajuste queda pendiente.


## DATA-14 — contrato de entrada documental de 30 idiomas (2026-12-01)

Commit de código: `046e915f266332b2ad6df224b64b892973759c42`.

La validación de `DocumentSnapshot` antes solo aceptaba `es/pt/en/und`, contradiciendo el catálogo de 30 idiomas ya usado por el observador de superficie. Se implementa `DOCUMENT_LANGUAGE_CODES` como catálogo único de 30 idiomas, `DOCUMENT_LANGUAGES` (+ `und`) y `DocumentLanguageCode`. El snapshot y su validador ahora aceptan los 30 códigos; el observador de superficie deriva de ese mismo catálogo. El tipo `EngineLanguage` queda explícitamente como subconjunto legacy de operaciones, no como lista de idiomas del intake.

Se añaden pruebas para los 30 códigos, `und`, rechazo de `xx` y coincidencia turca de mención con offsets UTF-16. Esto valida admisión del documento, no cobertura de extractores. No se recibe ni se cuenta corpus humano nuevo y no se promueve ninguna muestra AI-assisted. G-DATA-30 = 0/30, G-EXTRACT-30 = 0/30; interpretación BLOQUEADA.

Siguiente bloqueo P0: el lote `source-acquisition-batch` aún declara `caller-attested-not-authenticated`; los hashes verifican integridad, pero las referencias de autor/revisor no autentican identidades. Preparar atestaciones verificables de primera parte con claves bajo control del proyecto y secretos fuera de Git.

**CI DATA-14:** pendiente de ejecución del commit de contrato y pruebas.


## Corrección DATA-14.1 — separar el contrato de adquisición del motor legacy (2026-12-01)

La primera implementación DATA-14 amplió `DocumentSnapshot.language` a los 30 códigos. La CI mostró que ese tipo es compartido por extractores de interpretación legacy limitados a es/pt/en/und, lo que produjo errores de compilación al exigir tablas para 30 idiomas. Esa ampliación se corrige en paquete 0.12.54:

- `DocumentSnapshot.language` y `validateDocumentSnapshot` vuelven a permanecer en el contrato legacy `es/pt/en/und`.
- Se introduce `SourceDocumentSnapshot` como tipo separado y explícito para los 30 códigos base.
- `NarrativeSourceSnapshot` y el observador de superficie usan ese tipo específico; su validador de límite de adquisición ya comprueba los 30 códigos declarados.
- La suite viva `source-surface-observations.test.mjs` contiene una muestra por cada uno de los 30 códigos y valida observación de superficie, escritura declarada, preservación literal y capas estructurales.
- Se retira el caso turco de la prueba de `entity-mentions`: ese extractor sigue usando el snapshot legacy y todavía no declara compatibilidad con todos los idiomas. La prueba de case-fold turco permanece en la unidad Unicode propia, separada de la capacidad de interpretación del motor.

Esta corrección habilita **la observación de superficie de fuentes declaradas en los 30 idiomas**, no los extractores semánticos completos. No acredita adquisición de corpus humano, morfología, sintaxis ni interpretación multilingüe. Las puertas G-DATA-30 y G-EXTRACT-30 siguen cerradas.


## DATA-14.1 — resultado CI del contrato separado (commit f0b0395, 2026-12-01)

- Typecheck/build de Áreas 1, 2 y 3: correcto en workflow cruzado.
- Suite de Área 2: **835/835**, 0 fallidas, 0 omitidas.
- Integración real Área 2→3: **15/15**, 0 fallidas.
- Integración cruzada 1→2→3: **21/21**, 0 fallidas.
- Suite Área 3 en los workflows: **1185/1190**, 5 fallidas por validaciones de su catálogo de regiones/variantes (tests 595, 600, 601, 602 y 617).
- Suite Área 1 en flujo cruzado: **934/937**, 3 fallidas en verificación local XML/UCD/hash/licencia (tests 320, 907 y 909).

Los workflows completos siguen en rojo por los fallos de las suites propietarias de Área 1 y Área 3; la compilación, suite e integración de Área 2 quedan verdes. No se modificó ningún archivo fuera de `2/` en DATA-14.1.

**Lectura de cobertura:** el test vivo de la capa de observación de superficie cubre los 30 códigos base, pero esa señal no equivale a corpus humano ni a extracción semántica completa. G-DATA-30 sigue 0/30 y G-EXTRACT-30 sigue 0/30; interpretación BLOQUEADA.


## DATA-14.2 — recibos de corpus distinguen aprobación declarada de revisión autenticada

El importador de corpus JSONL conserva la declaración `resource.review.status`, pero ahora añade `reviewAssurance: caller-attested-not-authenticated` a todos sus recibos. Incluso cuando el manifiesto declara `approved`, el importador advierte explícitamente que no autentica las referencias ni firmas de autor/revisores. `gateEffect` permanece `none`.

Se añade una prueba que entrega un manifiesto con revisión declarada aprobada y verifica que la salida conserve el estado declarado, informe que no está autenticado y no filtre el contenido de los documentos. Esto evita elevar una declaración de manifiesto a evidencia criptográficamente validada. La función Ed25519 existente de `source-acquisition-batch` sigue siendo una API distinta; conectarla al formato de corpus JSONL es una tarea posterior, no se declara realizada.

Paquete 0.12.55. Pendiente CI.


## DATA-14.3 — ingesta firmada del corpus JSONL y CLI de 30 paquetes (2026-12-01)

Paquete actualizado a 0.12.56. La capa Ed25519 de primera parte ya está conectada al recurso JSONL y al recorrido local de los 30 manifiestos. El importador firmado recalcula SHA-256 y longitud de los bytes originales, vincula los metadatos del recurso al payload firmado y exige firma del creador y de todos los revisores declarados. Las claves privadas permanecen fuera de Git; el trust store solo contiene claves públicas y debe administrarse por separado.

La CLI ingest:own-data incorpora --trust-store y --attestations-dir como pareja obligatoria. Sin ambos parámetros, una revisión approved del manifiesto sigue como caller-attested-not-authenticated y no suma a approvedCorpusResourceCount. Con ambos, cada recurso aprobado necesita su sobre de firmas; si falta o no verifica, se bloquea sin fallback. El informe separa declaredApprovedCorpusResourceCount, approvedCorpusResourceCount y pendingCorpusResourceCount, y pasa a partial si quedan recursos sin autenticación.

Validación de código en CI (commit de código anterior a la actualización de versión): typecheck/build de Áreas 2 y 3 correctos; suite de Área 2 853/853; integración real Área 2→3 15/15. Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46581905187. La suite de Área 3 en ese workflow mantuvo cinco fallos de catálogo regional (tests 595, 600, 601, 602 y 617); no se modificó Área 3. Los workflows disparados por la versión 0.12.56 deben confirmarse por separado.

Cobertura no alterada: G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; documentos literarios/dialogales humanos recibidos = 0; interpretación de fase 2 = BLOQUEADA. Los fixtures con texto sintético y claves efímeras verifican el software, no se consideran corpus ni anotación gold.

Siguiente paso: cargar el trust store público que administre el proyecto, obtener sobres reales firmados por los creadores y revisores competentes, recibir recursos originales de forma privada y ejecutar la CLI por idioma/variante. No se debe abrir la fase de interpretación hasta cerrar las puertas de adquisición reales.


## DATA-14.4 — verificación antes de extraer el corpus (2026-12-01)

La siguiente mejora separa la validación del sobre de entrada de la extracción documental. La ruta firmada primero valida manifiesto, idioma, bytes, longitud, SHA-256, equivalencia UTF-8, variantes y titularidad sin parsear líneas; después verifica al creador y a todos los revisores esperados contra el trust store; solo entonces ejecuta la extracción completa. La vía sin firmas continúa marcada como `caller-attested-not-authenticated`.

La prueba usa una firma de revisor ausente junto con un límite de extracción inválido: debe fallar por la atestación antes de llegar al límite. Se prevé paquete 0.12.56; la CI de esta iteración debe confirmarse. El cambio no añade corpus, no abre `gateEffect` y no promueve pruebas sintéticas a datos reales. G-DATA-30 = 0/30, G-EXTRACT-30 = 0/30; interpretación BLOQUEADA.


### Auditoría del registro de idiomas y variantes

La inspección de los manifiestos reales de Área 1 confirma 30/30 paquetes y 97 variantes declaradas. También confirma cero recursos literary-corpus, dialogue-corpus o gold-evaluation en los 30 manifiestos. Esta es la razón material por la que la adquisición de corpus permanece en 0: no se puede extraer texto que aún no se ha recibido ni contar borradores léxicos/ortográficos como corpus narrativo.


### Cierre CI de la iteración 0.12.56 (commit 3c960d2, 2026-12-01)

El test adicional lee el registro real de Área 1 y comprueba 30/30 manifiestos y 97/97 variantes declaradas. En este commit, el workflow de compilación cruzada reportó typecheck/build correcto; Área 2 855/855; integración Área 2→3 15/15; integración real 1→2→3 21/21. Resultado: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46582335679.

El workflow global quedó en rojo únicamente por suites ajenas a Área 2: Área 1 968/971 (tests 320, 941 y 943, verificación de archivos de referencia); Área 3 1185/1190 (tests 595, 600, 601, 602 y 617, contrato de variantes regionales). Los pasos de Área 2 e integración cruzada concluyeron en verde.

La auditoría de manifiestos confirma 0 recursos literarios, dialogales o gold registrados en los 30 paquetes. Por eso, a pesar de existir 97 variantes y un importador funcional, los datos narrativos humanos permanecen en 0 y G-DATA-30 sigue 0/30. La fase de interpretación continúa bloqueada.


## DATA-15 — auditoría separada de borradores léxicos no registrados (2026-12-01)

Paquete actualizado a **0.12.57**. Área 2 audita el registro lexicon-v0.3.0 publicado fuera de los manifiestos: 30 archivos, 32 filas por idioma, 960 entradas. Comprueba esquema, procedencia AI-assisted, revisión pending-native-speaker-review, UTF-8 estricto, byteLength, Git blob SHA-1, SHA-256 y ausencia de solapamiento con los 48 conceptos activos de cada idioma. El informe CLI incorpora la auditoría en un campo separado; no suma recursos, entradas aceptadas ni corpus humano.

CI del código anterior al bump de versión (commit 152ffb0, 2026-12-01): Área 2 typecheck/build correcto y **864/864** pruebas; integración real Área 2→3 **15/15**; integración cruzada 1→2→3 **21/21**. Workflow Área 2→3: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46586134664. Workflow global: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46586134644; falló por 3 pruebas de recursos de referencia en Área 1 (320, 961, 963) y una expectativa de mensaje en Área 3 (601). Los pasos de Área 2 y la integración cruzada concluyeron en verde. La verificación del commit de versión 0.12.57 debe confirmarse por separado.

Estado material: 60 recursos léxicos activos/1.440 filas y 30 ortográficos/180 muestras permanecen AI-assisted y pending-native-speaker-review. Se auditan además 30/30 borradores v0.3.0/960 filas, pero siguen no registrados. No hay documentos literarios/dialogales humanos recibidos. G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; interpretación BLOQUEADA.


## DATA-15.1 — comprobación real de referencias a manifiestos (2026-12-01)

Se reforzó el criterio de verificación: el auditor ya no se basa solo en packageManifestReference=false declarado por el índice. El CLI pasa las rutas reales de manifest.resources de los 30 paquetes; el parser comprueba que cada lista sea válida y canónica y contrasta la ruta relativa de cada JSONL v0.3.0 contra la lista efectiva del manifiesto correspondiente. Rechaza referencias activas y rutas con segmentos vacíos, . o .., barras invertidas, esquemas/drive o rutas absolutas.

El resultado incluye manifestReferenceCheckStatus, manifestReferenceCheckedLanguageCount y activeManifestDraftReferenceCount. Solo se emite verified-unregistered-draft si hay 30/30 comparaciones activas de conceptId y 30/30 comprobaciones de rutas de manifiesto. Un inventario incompleto pasa a partial-unregistered-draft; el escaneo global queda partial. Se añadieron pruebas para referencia real, ruta no canónica y manifiesto ausente.


## DATA-15.1 — cierre CI y auditoría viva del paquete 0.12.58 (2026-12-01)

Código verificado en el commit f4fa8e2d (paquete 0.12.58): typecheck/build de Áreas 2 y 3 correcto; suite de Área 2 **867/867**; integración real Área 2→3 **15/15**; integración cruzada 1→2→3 **21/21**. Workflow Área 2→3: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46586991103. Workflow cruzado: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46586991090. Aunque el workflow global concluyó failure por suites externas, los pasos de Área 2 y las pruebas de integración cruzada finalizaron en verde.

La auditoría viva del registro v0.3.0 verificó los 30 archivos/960 filas, 48 conceptId activos por idioma, 30/30 comparaciones sin solapamiento y las rutas reales de manifest.resources de 30/30 paquetes; referencias activas a los JSONL de borrador: **0**. Un manifiesto incompleto o una ruta no canónica deja el resultado partial/blocked; no puede elevarse a verified-unregistered-draft.

Fallos externos del workflow cruzado: Área 1, tests 320, 961 y 963 (comprobaciones de archivos de referencia); Área 3, test 601 (expectativa textual del catálogo de idiomas). No se modificaron archivos fuera de 2/ para esta entrega.

**Cobertura de producto sin cambios:** los 960 borradores siguen assistant-generated-original-draft y pending-native-speaker-review, fuera de manifest.resources. Los recursos activos anteriores (1.440 filas léxicas y 180 muestras ortográficas) también siguen pendientes de revisión nativa. Corpus literario/dialogal humano recibido: 0. G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; interpretación BLOQUEADA.


## OWN-02-02 — migración Unicode reversible de consumidores (paquete 0.12.62, 2026-12-01)

Se añadieron migraciones de la vista Unicode propia en pronoun-antecedents.ts, narrative-object-event-mentions.ts, literary-narrative-provider.ts, narrative-action-relation-candidates.ts, narrative-action-relation-review.ts, narrative-action-relation-graph.ts, implicit-subject-candidates.ts y verbal-ellipsis-candidates.ts. Sumados a entity-mentions.ts y reviewed-descriptive-references.ts, hay **10 consumidores** que usan project-unicode-view.ts para claves/validación. En implicit-subject-candidates.ts los patrones se ejecutan sobre una vista reversible por oración y cada coincidencia se remapea al texto fuente mediante originalStarts/originalEnds; se mantienen offsets UTF-16 y evidencia literal. En verbal-ellipsis-candidates.ts se migraron las claves de preposición; la búsqueda de superficie sigue usando regex Unicode.

**Validación CI del paquete 0.12.62 (commit de versión 70c3dbc):** typecheck/build correcto; Área 2 **884/884**; integración real Área 2→3 **15/15**; integración cruzada 1→2→3 **21/21**. Workflow Área 2→3: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46590443849. Workflow cruzado: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46590443838. Los workflows globales concluyeron failure por pruebas externas a Área 2: Área 1 tests 320/961/963 (referencias XML/UCD) y Área 3 test 601 (contrato/catálogo regional). Los pasos de Área 2 y las integraciones concluyeron en verde.

**Pendiente técnico Unicode:** narrative-graph-envelope.ts sigue comparando excerpt/actionPhrase con NFC/case-fold del runtime porque el envelope no transporta el idioma del documento. No se sustituye esa comparación hasta ampliar el contrato y las pruebas de ambos productores. También quedan conversiones minúsculas auxiliares en relative-clause-candidates.ts y etiquetas de clase/identificadores; no se clasifican como case-fold lingüístico. La vista del proyecto es un subconjunto canónico explícito: no es NFC/NFD completo, CaseFolding completo ni UAX #29.

**P0 sin cambios:** 30 idiomas/97 variantes declaradas; recursos de corpus literario/dialogal humanos recibidos = 0; G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30; interpretación bloqueada. Los léxicos activos y los borradores v0.3.0 siguen AI-assisted/pending-native-speaker-review, no equivalen a corpus humano ni gold.


## OWN-02-02.3 — cierre CI de las migraciones Unicode reversibles (paquete 0.12.62, 2026-12-01)

Se confirmó el siguiente inventario de consumidores con project-unicode-view.ts: entity-mentions.ts, reviewed-descriptive-references.ts, pronoun-antecedents.ts, narrative-object-event-mentions.ts, literary-narrative-provider.ts, narrative-action-relation-candidates.ts, narrative-action-relation-review.ts, narrative-action-relation-graph.ts, implicit-subject-candidates.ts y verbal-ellipsis-candidates.ts (claves de preposición). En implicit-subject-candidates.ts la vista se construye por oración y las coincidencias se mapean de vuelta a los offsets UTF-16 originales. En verbal-ellipsis-candidates.ts se migran las claves de preposición, pero la búsqueda literal sigue usando regex Unicode.

**CI del código incluido en 0.12.62 (commit previo a la documentación final):** build/typecheck de las áreas 2 y 3 correcto; Área 2 **884/884**; integración real Área 2→3 **15/15**; integración cruzada 1→2→3 **21/21**. Workflow Área 2→3: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46590293491. Workflow cruzado: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46590293450. El resultado global concluyó failure por tres pruebas externas de Área 1 (320, 961, 963: validación de recursos XML/UCD) y un test de Área 3 (601: contrato/catálogo de códigos regionales). Los pasos de Área 2 y las integraciones terminaron en verde.

**Deuda restante:** narrative-graph-envelope.ts sigue comparando excerpt/actionPhrase con NFC+case-fold del runtime. El envelope no recibe ni serializa el idioma de origen del documento; migrarlo correctamente requiere un cambio versionado del contrato y pruebas en ambos lados, no una inferencia silenciosa. También quedan conversiones de minúsculas auxiliares/identificadores y regex de búsqueda, que no son equivalentes a una normalización lingüística completa.

La vista propia sigue siendo un subconjunto canónico explícito: no declara NFC/NFD total, CaseFolding completo, reordenación canónica completa ni UAX #29 completo. OWN-02-01 sigue parcialmente cerrada por la ausencia de lockfile para transitivas y por la falta de expedientes independientes de procedencia/revisión para las tablas. OWN-02-02 continúa en progreso.

**Prioridad P0 sin cambios:** no hay corpus literario/dialogal humano recibido; G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30; los 1.440 recursos léxicos activos, 180 muestras ortográficas y 960 borradores v0.3.0 siguen AI-assisted/pending-native-speaker-review. Interpretación BLOQUEADA.


## DATA-16 — observabilidad de familias de recursos no implementadas (2026-12-01)

El intake local de Área 2 ahora separa las familias desconocidas del inventario de corpus y expone su identidad por recurso, idioma base y variantes admitidas. Añade `unhandledResourceCount`, `unhandledResourceFamilies` y `unhandledResources`. Las rutas y el contenido fuente no se serializan. Si aparece una familia sin parser, el informe pasa a `partial` incluso cuando ese recurso es lo único declarado; no puede confundirse con `empty`. `gateEffect` permanece `none`.

Se añadió prueba sintética propia que verifica el estado parcial, los contadores por alcance, la ausencia de ruta/marcador privado y el mantenimiento del recuento de corpus en cero. La prueba no añade cobertura lingüística empírica. Ficha: `docs/DATA_16_UNHANDLED_RESOURCE_FAMILY_AUDIT_0.1.0.md`.

Auditoría real de manifiestos: 30 idiomas base, 97 variantes, 90 recursos (60 lexicon + 30 orthography-unicode), cero recursos de las familias literary-corpus, dialogue-corpus y gold-evaluation. No hay documentos literarios/dialogales humanos recibidos. G-DATA-30 = 0/30; G-EXTRACT-30 = 0/30 integral; interpretación BLOQUEADA. No se modificaron `1/` ni `3/`.


### DATA-16.1 — corrección y evidencia CI (2026-12-01)

La primera CI de DATA-16 detectó una diferencia de prototipo en el mapa de familias de las filas de variante. Se corrigió el objeto del reporte público clonando el mapa a un objeto serializable ordinario, sin perder el uso interno de mapas de prototipo nulo para claves controladas. Commit correctivo: `97056365811b395e11904208a8f1d48f5c7ef54b`.

Verificación de ese commit:
- Typecheck/build de Áreas 2 y 3: correcto.
- Suite de Área 2: **885/885 aprobadas**.
- Integración real Área 2→3: **15/15 aprobadas**.
- Suite de Área 3: fallo global por tests 601, 630 y 631; no se modificó Área 3.
- Workflow global 1→2→3: suite de Área 1 y Área 3 en fallo; suite de Área 2 aprobada y pruebas cruzadas 21/21 aprobadas.

Ejecuciones: [Área 2→3 #46692971711](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46692971711) y [integración cruzada #46692971698](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46692971698). Las suites externas no se reportan como validadas por este cambio. La adquisición empírica permanece en 0/30 y la interpretación bloqueada.


## DATA-17 — corpus piloto original asistido por IA para QA de adquisición (2026-12-01)

Por instrucción del propietario de crear internamente cualquier material/herramienta que haga falta, Área 2 incorpora un paquete QA separado: `data/assistant-generated-corpus-pilot/corpus-pilot-30-97.jsonl` y `registry.json`. Contiene 291 borradores breves originales asistidos por IA, organizados en 30 idiomas y 97 variantes, tres por variante. Un auditor propio (`scripts/audit-assistant-generated-corpus.mjs`) ejecuta `observeNarrativeSourceSurface` sobre cada texto y verifica hashes UTF-8/SHA-256, procedencia, escrituras/dirección, tags, particiones/géneros y spans UTF-16. El reporte no contiene textos y muestra complete/partial y unidades no procesadas por variante.

**Clasificación:** assistant-generated-original-draft; humanAuthored=false; pending-native-speaker-review; not-gold; non-human-empirical; productIntakeEligible=false. Los ejemplos por variante son neutrales y no dialectales. No se incorporó contenido de terceros. El conjunto es exclusivamente QA, fuera de `manifest.resources` y del intake productivo.

Comando: `npm --prefix 2 run audit:assistant-corpus`. La auditoría técnica, aun aprobada, no acredita naturalidad, revisión nativa, corpus empírico ni gold.

**Puertas oficiales sin cambio:** G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; corpus literario/dialogal humano recibido = 0; interpretación BLOQUEADA. Ficha: `docs/DATA_17_ASSISTANT_GENERATED_CORPUS_PILOT_30_97.md`. CI verificada: Área 2 889/889, build/typecheck y Área 2→3 15/15 aprobados; integración cruzada 21/21 aprobada. Workflow global falla por suites de Áreas 1 y 3, fuera de DATA-17.


### DATA-17.1 — corrección del identificador de dataset (2026-12-01)

La primera CI detectó un desacuerdo entre el identificador de las filas y el del registro. Se corrigieron las 291 filas JSONL y se recalcularon `byteLength` y SHA-256. Nuevo digest: `053dc10ec22098c97faa6d9e97d7ad4e2a5c467f5cfec8c9a57fe9b73a31de9`; bytes UTF-8: 254.792. La prueba de Área 2 fallida por esta inconsistencia se vuelve a ejecutar sobre el commit de corrección. No cambia la cobertura empírica ni las puertas.


### DATA-17.2 — cierre CI técnico del paquete QA (2026-12-01)

Validación CI sobre el paquete de datos corregido: build/typecheck aprobado; Área 2 **889/889**; integración real 2→3 **15/15**; integración cruzada **21/21**. El workflow global termina en failure por 3 tests de Área 1 (320, 970, 972: XML/UCD) y 4 tests de Área 3 (557, 562, 581, 616: recepción/umbrales por variante y código de idioma). No se modificaron esas carpetas.

Ejecuciones: [Área 2→3 #46697013265](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46697013265) · [cruzada #46697029824](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46697029824).

Los resultados prueban el funcionamiento técnico de este paquete QA; los 291 textos siguen siendo AI-assisted, no humanos ni gold. G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; corpus humano recibido = 0; interpretación BLOQUEADA.


## DATA-18 — ocho sistemas numéricos y auditoría ampliada de spans (2026-12-01)

Se ampliaron los 291 documentos del paquete QA con `expectedDigitSystem` y dígitos de ocho familias: ASCII, fullwidth, arabic-indic, extended-arabic-indic, Devanagari, Bengali, Tamil y Thai. El recurso actualizado mide 265.421 bytes; SHA-256 `5860111f524a04e55a6df723b496b8fd83f75f29d80c3273225e91676490c7c9`.

El auditor también valida spans de grafemas, citas abiertas/cerradas, delimitadores y candidatos numéricos. Verifica el sistema de dígitos esperado en cada documento y agrega contadores por idioma/variante.

Evidencia CI sobre el paquete 0.12.65, workflow [Área 2→3 #46698780001](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46698780001):
- Build/typecheck: aprobado.
- Área 2: **891/891**.
- Auditor de corpus QA: aprobado.
- 30 idiomas, 97 variantes, 291 documentos procesados.
- Observaciones completas: 291; parciales: 0; unidades no procesadas: 0.
- Puntos de código: 28.693; spans UTF-16 comprobados: 80.472.
- Candidatos de oración: 869; unidades textuales: 4.749.
- Grafemas: 27.342; spans de cita: 144.
- Candidatos numéricos: 291/291 con el sistema esperado.
- Integración real 2→3: **15/15**; integración cruzada [#46698770831](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46698770831): **21/21**.

Workflows globales siguen rojos por pruebas externas: Área 1 tests 320, 819, 974 y 976; Área 3 tests 564, 568, 583, 592 y 622. No se modificaron las carpetas 1/ o 3/.

Reporte íntegro: `2/reports/assistant-generated-corpus-pilot-30-97-2026-12-01.json`. Ficha técnica: `docs/DATA_18_DIGIT_SYSTEMS_AND_SPAN_AUDIT_30_97.md`.

**Puertas sin cambio:** G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; corpus humano recibido 0; interpretación BLOQUEADA. El paquete QA sigue `assistant-generated-original-draft`, `humanAuthored:false`, `pending-native-speaker-review`, `not-gold`, `non-human-empirical`, `productIntakeEligible:false`.


## DATA-18.1 — regresiones de dígitos mezclados y offsets parciales (2026-12-01)

Se añadieron dos pruebas originales en `tests/assistant-generated-corpus-pilot.test.mjs`: detección de una secuencia mixta ASCII/arábigo-índica tras un emoji, con offsets UTF-16 [3,8), y detección de una segunda secuencia fullwidth [11,13); además, presupuesto `maxCandidates: 2` que debe devolver `partial` y el rango pendiente exacto [6,8). No se modifican los documentos de corpus ni el intake.

CI del paquete 0.12.66:
- Build/typecheck: success.
- Área 2: **893/893**.
- Auditor QA: success.
- Integración 2→3: **15/15**.
- Integración cruzada: **21/21**.

Ejecuciones: [Área 2→3 #46700112719](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46700112719) y [cruzada #46700112656](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46700112656). Workflows globales siguen rojos por tests externos: Área 1 (320, 974, 976) y Área 3 (564, 568, 571, 584, 593, 597, 627). No se modificaron 1/ ni 3/.

Informe: `2/reports/DATA-18-1-mixed-numeral-regressions-CI-2026-12-01.json`. Ficha: `docs/DATA_18_1_MIXED_NUMERAL_REGRESSIONS_0.1.0.md`.

Las pruebas no elevan las puertas: G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; corpus humano = 0; interpretación BLOQUEADA.


## DATA-19 — pruebas adversariales Unicode por las 97 variantes (2026-12-01)

Se agregan sondas temporales de QA para los 97 tags. El segmentador propio incorpora U+3099/U+309A y U+FF9E/U+FF9F como grafema extensores; el observador de superficie los clasifica como marcas combinantes. La batería cubre secuencias combinantes de escrituras objetivo, Hangul Jamo, conjunciones índicas, ZWJ/emoji, pares regionales, keycap, citas, CRLF/U+2028/U+2029, controles bidi, números mixtos y un surrogate aislado. Verifica que scalar spans, grapheme clusters y script runs particionen el texto sin huecos ni solapamientos.

Evidencia CI [#46702184915](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46702184915):
- Build/typecheck Área 2: aprobado.
- Suite Área 2: **893/893**.
- Auditor: aprobado.
- Sondas adversariales: **97/97 complete**, 0 partial.
- Puntos de código: 13.907; spans comprobados: 31.767.
- Grafemas: 12.431; spans de cita: 291; candidatos numéricos: 291.

El build de Área 3 continúa fallando por errores TS2345/TS18048/TS2532 en `src/multilingual-corpus-readiness.ts`, líneas 176/180/182; por eso sus pruebas y la integración cruzada quedan saltadas en este workflow. Área 1 muestra tres fallos externos (tests 320, 978 y 980). No se modificaron 1/ ni 3/.

Ficha: `docs/DATA_19_ADVERSARIAL_UNICODE_STRESS_30_97.md`. Reporte: `reports/DATA-19-adversarial-unicode-stress-97-2026-12-01.json`.

**Cobertura sin cambios:** G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, corpus humano 0, interpretación BLOQUEADA. Las sondas son fixtures de QA AI-assisted, no corpus humano ni gold.


## DATA-20 — unidades textuales y tramos no resueltos (2026-12-01)

Se incorpora una sonda independiente para cada uno de los 97 tags BCP 47. Comprueba reconstrucción literal y spans contiguos, clasifica la estrategia por idioma y exige conservar lo desconocido.

Resultados CI [#46703475239](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46703475239): Área 2 build success; suite 893/893; auditor success; unidades 97/97 complete, 0 partial; 1.709 candidatos, 11 tramos no resueltos preservados, 3.607 spans comprobados.

Resultados por estrategia:
- zh: 9 variantes, léxico provisional con 5 candidatos y 1 unresolved-run por variante.
- ja: 2 variantes, léxico provisional con 6 candidatos y 1 unresolved-run por variante.
- th: 2 variantes, léxico provisional con 3 candidatos, 0 unresolved.
- ko: 3 variantes, candidatos eojeol.
- vi: 2 variantes, candidatos silábicos.
- Otros idiomas: candidatos ortográficos delimitados por espacios.

Los workflows globales siguen en failure por compilación de Área 3 (TS2345/TS18048/TS2532 en src/multilingual-corpus-readiness.ts) y tres pruebas de Área 1 (320, 978, 980). No se modificaron 1/ ni 3/. Ficha: docs/DATA_20_TEXT_UNIT_ACQUISITION_PROBES_97_VARIANTS.md. Reporte: reports/DATA-20-text-unit-probes-97-2026-12-01.json.

Límite: estas salidas siguen siendo candidatos, no palabras confirmadas. Los léxicos pequeños son provisionales, los tramos unresolved son una abstención deliberada y los probes son QA sintético. G-DATA-30 y G-EXTRACT-30 integral siguen 0/30; corpus humano recibido 0; interpretación BLOQUEADA.


## DATA-21 — prueba de presupuesto parcial por las 97 variantes (2026-12-01)

Paquete Área 2: **0.12.69**. Se añade una segunda pasada de unidades textuales por cada tag con \`maxUnits: 1\`. La prueba exige un único span inicial y una cola pendiente que comience exactamente donde termina ese span, finalice en \`text.length\`, no esté vacía y coincida literalmente con el texto de origen. Se comprueba además la partición exacta del prefijo.

CI [#46704554145](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46704554145): build Área 2 success; suite 893/893; auditor success; procesamiento completo 97/97 complete; presupuesto limitado 97/97 partial esperados; 9.672 unidades UTF-16 pendientes agregadas; 97 spans de prefijo comprobados; 1.709 candidatos y 11 unresolved conservados.

El workflow reporta fallo solo por la compilación de Área 3 (TS2345/TS18048/TS2532 en su archivo \`src/multilingual-corpus-readiness.ts\`); sus pruebas e integración se saltaron. No se modificó Área 3. Reporte DATA-21: \`reports/DATA-21-text-unit-budget-97-2026-12-01.json\`; ficha: \`docs/DATA_21_TEXT_UNIT_BUDGET_97_VARIANTS.md\`.

Los resultados partial son deliberados por el límite de una unidad, no un fallo de la pasada completa. G-DATA-30 = 0/30, G-EXTRACT-30 integral = 0/30, corpus humano recibido = 0, interpretación BLOQUEADA.


## DATA-22 — presupuesto parcial de grafemas, citas y números (2026-12-01)

Paquete: **0.12.70**. La auditoría ejecuta pruebas con un presupuesto mínimo en tres capas por cada uno de los 97 tags. Resultado CI [#46705341634](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46705341634): Área 2 build success, suite 893/893, auditor success. Grafemas 97/97 partial intencionales (14.578 unidades UTF-16 pendientes); citas 97/97 (9.215); números 97/97 (194). La pasada de unidades DATA-21 suma 97/97 partial (9.672). El procesamiento completo DATA-20 sigue 97/97 complete.

El build de Área 3 falla externamente (TS2345/TS18048/TS2532 en \`src/multilingual-corpus-readiness.ts\`); sus pruebas e integración se saltan. No se modificó Área 3. Ficha: \`docs/DATA_22_LAYER_BUDGETS_97_VARIANTS.md\`; informe: \`reports/DATA-22-layer-budgets-97-2026-12-01.json\`.

Los cortes partial son intencionales para QA de presupuesto: el texto pendiente no se contabiliza y se conserva. Corpus QA sigue AI-assisted, no humano ni gold. G-DATA-30 0/30; G-EXTRACT-30 0/30; corpus humano 0; interpretación BLOQUEADA.

## DATA-24 — regresiones de límites complejos por 97 variantes (2026-12-01)

Paquete **0.12.72**. Nueva suite con cinco pruebas por todos los 97 tags: CRLF, variation selectors, ZWJ, indicadores regionales, enlaces Indic, citas anidadas, varios candidatos numéricos y entradas largas. Se verifican superficies exactas, offsets UTF-16, profundidad de citas y cola pendiente literal.

CI #46707402776: build y suite de Área 2 aprobados; auditor 30 idiomas/97 variantes aprobado; integración 2→3 aprobada. La suite de Área 3 falló de forma independiente. Los fixtures son QA sintético original, no corpus humano. G-DATA-30 0/30; G-EXTRACT-30 0/30; corpus humano 0; interpretación BLOQUEADA.

## DATA-25 — auditoría tipográfica propia en 30 idiomas / 97 variantes (2026-12-01)

Paquete **0.12.73**. Se añadió un observador tipográfico propio con offsets UTF-16 literales y roles candidatos, más un auditor de tres colecciones no registradas de Área 1: **180 muestras base + 372 regionales compatibles + 30 Hant = 582**. Cada uno de los 97 tags presenta seis tipos.

Validación: UTF-8 estricto/no BOM/LF, byteLength, SHA-256, JSONL, IDs, codePoints, scripts, dirección, procedencia y correspondencia con los 30 manifiestos actuales. El informe devuelve métricas sin reproducir textos ni notas.

CI [#46711320115](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46711320115): build Área 2 success, suite **909/909**, auditor 30/97 success, suite Área 3 **1259/1259**, integración 2→3 **15/15**.

Límite: las 582 muestras son assistant-generated-original-sample, no escritura humana ni corpus empírico. Revisión nativa y derechos siguen pending. Las 62 variantes regionales usan baseline compartida, sin reclamar diferencias regionales. Colecciones fuera de manifests, productIntakeEligible false y gateEffect none. G-DATA-30 0/30; G-EXTRACT-30 0/30; corpus humano 0; interpretación BLOQUEADA. Ver `docs/DATA_25_OWN_PUNCTUATION_DRAFT_AUDIT_30_97.md`.

## DATA-26 — staging privado y preflight de originales (2026-12-01)

Paquete **0.12.74**. Se añadieron un preparador de workspace privado y un preflight para recursos propios `literary-corpus`/`dialogue-corpus` en 30 idiomas y 97 tags. El staging prepara **194 slots vacíos**, conserva archivos existentes y no crea contenido narrativo. El preflight comprueba bytes, UTF-8, SHA-256, metadatos y filas JSONL; ejecuta el importador real y devuelve solo métricas, nunca texto.

Estados separados: not-received, blocked, partial, pending-human-review y pending-signature-verification. El preflight no autentica firmas, no modifica manifests de Área 1 y no abre G-DATA/G-EXTRACT.

CI #46714559310: build Áreas 2/3 success; Área 2 **918/918**, auditor success; Área 3 **1275/1275**, integración 2→3 **15/15**. Workflow cruzado #46714559329: build 1/2/3 success, Área 2 918/918, Área 3 1275/1275 e integración 1→2→3 21/21; 3 fallos de Área 1 en tests 320/1002/1004 sobre XML/UCD/hash/licencia.

No se recibieron originales reales por esta implementación; los 194 slots siguen vacíos. G-DATA-30 0/30; G-EXTRACT-30 0/30; corpus humano 0; interpretación BLOQUEADA. Ver `docs/DATA_26_PRIVATE_SOURCE_INTAKE_WORKSPACE_30_97.md`.

## DATA-27 — unicidad de fuentes originales entre variantes (2026-12-01)

Paquete **0.12.75**. El preflight de DATA-26 compara `sourceId` y SHA-256 de texto entre todos los tags BCP 47. Si una fuente o texto se repite en variantes diferentes, todos los slots implicados pasan a `blocked`; el informe solo muestra cantidades, no IDs, hashes ni texto. El informe cambia a v0.2.0 y las métricas nuevas son grupos de source duplicado, grupos de texto duplicado y slots afectados.

Se añaden pruebas para sourceId repetido con texto distinto y texto idéntico con sourceId distinto. La regla no restringe que un autor interno escriba en varios idiomas; restringe reutilizar la misma fuente para inflar cobertura de variantes.

No detecta paráfrasis/traducciones y no autentica revisión, autoría, competencia o derechos. No produce corpus. G-DATA-30 0/30; G-EXTRACT-30 0/30; corpus humano recibido 0; interpretación BLOQUEADA. Ficha: `docs/DATA_27_CROSS_VARIANT_SOURCE_UNIQUENESS.md`.

## Validación DATA-27 — commit de la unicidad entre variantes

CI [Área 2→3 #46717402787](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46717402787): builds Áreas 2/3 success; suite Área 2 **920/920**; auditor QA success; suite Área 3 **1294/1294**; integración 2→3 **15/15**.

CI cruzada [#46717402704](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46717402704): builds 1/2/3 success; Área 2 920/920; auditor success; Área 3 1294/1294; integración 1→2→3 21/21. Área 1 1035/1039 con fallos 320/870/1009/1011 (XML/kit de revisión/UCD/hash/licencias), fuera de esta entrega. No se modificó Área 1.
## DATA-28 — unicidad de resourceId entre variantes (2026-12-01)

### DATA-28.1 — coherencia de métricas agregadas por idioma

La revisión del preflight encontró que `languages[]` se resumía sobre los slots antes de aplicar los conflictos transversales. Ahora el resumen consume `assessedSlots`, de modo que sus contadores de bloqueados reflejan las mismas decisiones que el detalle por slot y los totales globales. Se añade una aserción al caso resourceId repetido: el idioma base debe reportar los dos slots afectados como blocked. Commits: `ba7bfb4f613eca5930fa5869a5bad1cf1e9069bc` (corrección) y `b0498bd5d71270b5627bba3290db31f56e0f4042` (regresión). CI sigue sin estado publicado para el HEAD actual; build/typecheck/tests no se declaran ejecutados.

Paquete **0.12.76**; preflight **0.3.0**. Se amplía `scripts/audit-original-source-intake.mjs`: todo recurso recibido requiere `resourceId` no vacío; el auditor agrupa ese ID entre los 97 tags y bloquea todos los slots afectados si la misma identidad aparece bajo tags distintos. El informe añade `crossVariantDuplicateResourceGroupCount` y `crossVariantDuplicateResourceCount` por slot, sin divulgar identificadores ni contenido. DATA-27 ya controlaba `sourceId` y SHA-256 del texto literal; ahora se controlan los tres niveles.

Pruebas nuevas en `tests/original-source-intake-workspace.test.mjs`: reutilización de `resourceId` con `sourceId`/textos distintos y rechazo de ID vacío. La expectativa de versión del informe se actualiza a 0.3.0.

Auditoría de solo lectura del registro/30 manifiestos de Área 1: 30 paquetes, 97 tags, 3 recursos por paquete (lexicon core, lexicon expanded y orthography-unicode), **90 recursos declarados**; los 90 conservan `review.status=pending` y sus `variantTags` solo apuntan al idioma base. No se encontró una cuarta familia. No se modificó Área 1. Estos recursos no se cuentan como corpus humano ni gold.

**Validación DATA-28:** código y pruebas comprometidos; CI del nuevo HEAD aún pendiente de consulta. No afirmar typecheck/build/suite como aprobados hasta obtener ese resultado.

**P0 sin cambios:** 194 slots literarios/dialogales privados siguen sin originales humanos recibidos; G-DATA-30 **0/30**, G-EXTRACT-30 integral **0/30**, corpus humano recibido **0**, interpretación **BLOQUEADA**. La siguiente acción real sigue siendo recibir originales creados internamente para cada tag/familia, revisar por personas competentes independientes, registrar recursos en Área 1 y ejecutar ingesta Ed25519 en Área 2. No crear muestras de IA para aparentar cobertura.
## DATA-29 — detectar resourceId duplicados aunque falle el primer payload (2026-12-01)

Paquete **0.12.77**. Se corrige el orden del preflight **scripts/audit-original-source-intake.mjs**: tras parsear **resource.json** y validar que **resourceId** sea no vacío, registra la identidad y el slot antes de comprobar familia/tag/ruta, UTF-8, byteLength, SHA-256 o importar documentos. Así, un primer recurso con hash incorrecto también participa en la detección de reutilización; el segundo tag con el mismo ID no puede quedar pendiente como si fuera independiente.

Regresión añadida a **tests/original-source-intake-workspace.test.mjs**: primer recurso con SHA-256 incorrecto, segundo recurso con mismo resourceId pero sourceId/texto distintos y hash válido; ambos slots deben quedar bloqueados, contador de grupo = 1 y el reporte no filtra ID ni texto. Se conservan todas las validaciones estrictas del importador (metadatos, byteLength y SHA-256 obligatorios/exactos).

Ficha: **docs/DATA_29_RESOURCE_ID_CLAIM_BEFORE_VALIDATION.md**. Commits: código 9df3b49d87c409f6b5417310d42e328d5b407fab; prueba 22cae36d9c961e419cb8780514760ea53442adc0; versión 24c38e7e07fa68e803dffade293945906ec1f775; ficha dc9e45ef0608c18c91f3be350e891a236201e87a.

**Validación:** CI del HEAD que contiene DATA-29 pendiente de consulta. No se afirma typecheck/build/suite aprobados sin ejecución.

**P0 sin cambios:** 194 slots de literatura/diálogo siguen sin originales humanos recibidos; G-DATA-30 **0/30**, G-EXTRACT-30 integral **0/30**, corpus humano **0**, interpretación **BLOQUEADA**. No se modificó Área 1/3 ni manifests. Próximo paso productivo: recibir originales creados dentro del proyecto por tag/familia, completar procedencia/derechos/privacidad y revisión humana independiente, registrar autorizadamente y ejecutar ingesta Ed25519.
## DATA-30 — identidad global de resourceId entre slots y familias (2026-12-01)

Paquete **0.12.78**; preflight **0.4.0**. Se amplía la unicidad de resourceId de DATA-28/29: antes se bloqueaban repeticiones entre tags BCP 47 distintos; ahora también se bloquea la reutilización entre dos slots distintos del mismo tag, por ejemplo literary-corpus y dialogue-corpus. El criterio para la identidad del recurso pasa a ser occurrence.slots.size > 1. DATA-27 conserva sus reglas previas de sourceId y SHA-256 de texto entre tags.

El informe incorpora nombres canónicos duplicateResourceIdGroupCount y duplicateResourceIdCount; mantiene los antiguos crossVariantDuplicateResourceGroupCount/crossVariantDuplicateResourceCount como alias compatibles, cuyo valor ahora cubre también colisiones entre familias del mismo tag. Versión de informe 0.4.0.

Nueva regresión: misma variante en, dos familias (literary/dialogue), mismo resourceId, sourceIds diferentes y textos diferentes. Ambos slots deben quedar blocked; los contadores globales y agregados por idioma deben coincidir; el reporte no revela ID ni contenido. Se amplió el fixture de pruebas para crear ambas familias.

Ficha: docs/DATA_30_RESOURCE_ID_UNIQUENESS_ACROSS_FAMILIES.md. Commits principales: regla 54f96f82530266360d335f6a4e42ae35c035ec5e; informe/campos 351640b47ebec6f515eed2eab50e9ce55f2a0be7; prueba final 370a3b39bc2dbc542b82d20b2022ea1371ff798a; versión 8ddd46d1e720b6c6cc3f8c7ea8c682beabdee1d7; ficha 202017b609e3a39b04d1ced45fe3c823daa3c241.

**Validación:** CI del HEAD DATA-30 pendiente; no se declaran build/typecheck/suite aprobados sin ejecución.

**P0 sin cambios:** no se recibió corpus humano nuevo. G-DATA-30 **0/30**, G-EXTRACT-30 integral **0/30**, corpus literario/dialogal humano recibido **0**, interpretación **BLOQUEADA**. Los 194 slots vacíos continúan not-received. No se modificó Área 1/3 ni manifiestos.
### DATA-30.1 — conservar claims de resourceId en slots sin payload (2026-12-01)

Paquete **0.12.79**; preflight **0.5.0**. Se corrige el early-continue de documents.jsonl vacío en el preflight. Si no existe resource.json, el slot sigue not-received (plantilla vacía normal). Si existe resource.json y declara un resourceId no vacío, el slot queda blocked por payload vacío y esa identidad se incorpora al mapa global para bloquear reutilizaciones en otros slots. Los IDs siguen siendo privados y no se serializan.

Prueba añadida: primer slot con JSONL vacío pero resource.json válido y segundo slot regional con el mismo resourceId y contenido distinto; ambos deben quedar blocked, un grupo duplicado y dos slots. Se mantiene la regresión de staging totalmente vacío (194 not-received).

Commits: registro de claim 052b9eb16d7779c24bceda1af7ca0363192ae5cc; prueba 8aaa62ecbc4a050232972e5d0b2930956f297b54; versión del informe 2a14ec5d75e216aefe471d5904df19e0e78f8414; aserciones ac9ee4c17d672dc927c36c6f39cb259a995b3796; paquete 2cc72276ec9bf96c39413ce5fcd49b4c7f10dfe7; ficha actualizada d8387dc00d1339e48117e10fba638d73541ab392.

**Validación:** CI del HEAD DATA-30.1 pendiente; no afirmar aprobación del build/typecheck/tests sin ejecución. G-DATA-30 **0/30**, G-EXTRACT-30 integral **0/30**, corpus humano **0**, interpretación **BLOQUEADA**.
### DATA-30.2 — no confundir lote vacío con recurso declarado sin payload (2026-12-01)

Paquete **0.12.80**; preflight **0.6.0**. Se corrige la precedencia del estado global: si no hay documentos recibidos y tampoco hay claims de recursos, el lote permanece empty (CLI 3); si hay uno o más slots bloqueados por resource.json declarado sin JSONL, el lote queda blocked (CLI 2). Si existen documentos recibidos en otros slots junto a bloqueos/faltantes, se mantiene partial con los bloqueos detallados. Esto impide que la automatización interprete como "sin datos" un lote que sí contiene una declaración inválida.

Nueva prueba: una sola declaración resource.json con documents.jsonl vacío, 193 slots sin recursos y ningún payload recibido; debe informar status blocked, blockedSlotCount 1, notReceivedSlotCount 193 y auditExitCode 2, sin exponer el ID. Se conserva la prueba de workspace vacío (194 not-received, status empty, CLI 3).

Commits: lógica de estado 3dfdd6f5d83feb7640352c4393ead4ff0e1b96f9; regresión df7a633d66fc5760023fc7e159c7e764691f8d9f; paquete 9cbeccc1946139b7aca63d4a6c8c12d889f0a27c; ficha 6147b52cb35dee255d3acd85d8e9ff03213728d2. CI del HEAD todavía pendiente; no se declara suite aprobada.

G-DATA-30 **0/30**, G-EXTRACT-30 integral **0/30**, corpus humano **0**, interpretación **BLOQUEADA**.
## DATA-31 — resourceId declarado cuando falta el JSONL (2026-12-01)

Paquete **0.12.81**; preflight **0.7.0**. Se cierra el caso que quedaba tras DATA-30.1: cuando documents.jsonl no existe, el preflight ya no interpreta automáticamente el slot como no recibido. Ahora inspecciona resource.json. Si está presente y tiene un resourceId parseable/no vacío, registra la identidad y bloquea por falta del payload. Una reutilización de ese ID en otra variante/familia bloquea todos los slots implicados. Si faltan ambos archivos de datos (JSONL y resource.json; la plantilla resource.template.json no es una declaración), el slot conserva not-received.

Se centraliza la lectura del resource.json para payload presente, vacío o ausente. Regresiones:
- metadata con ID y JSONL ausente, más otro slot con el mismo ID y payload distinto: ambos blocked, un grupo duplicado y dos slots; no se filtran IDs/textos.
- JSONL ausente y sin resource.json: slot not-received; los 194 espacios siguen sin datos; informe global empty/CLI 3.

Informe 0.7.0, paquete 0.12.81. Ficha: docs/DATA_31_MISSING_JSONL_RESOURCE_DECLARATION.md. Commits: código ec3e194c360ecc23b8509f12813fe1fd8a4600e1; pruebas c0cb4beee7711efd546692465477c23a1ef5f248 y 46f0a09f1af1b64559df3dcfab110c6303b45b23; paquete 266ae9a91d6094d45f425f117546e10dfbd315c4; ficha 5498cb0fd65a629f1b81ec24bfd5c7405f856a6c.

CI del HEAD DATA-31 pendiente; no declarar build/typecheck/suite aprobados. No se recibe corpus nuevo: G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, corpus humano 0, interpretación BLOQUEADA.
## DATA-32 — reclamar sourceId y texto antes de validar/importar (2026-12-01)

Paquete **0.12.83**; preflight **0.9.0**. Se cierra un bypass de DATA-27: los mapas sourceId y SHA-256 de texto se llenaban después de una ingesta completa, por lo que un payload que fallara por hash incorrecto o por resource.json ausente no dejaba sus identidades en memoria. Ahora el auditor escanea filas JSONL parseables antes de elevar esos errores y antes de llamar al importador.

Se registra sourceId cuando cumple la restricción de cadena requerida por el importador, y se registra SHA-256 de text cuando el texto es válido, no vacío y dentro del límite Unicode/documento. La huella se calcula con sha256Utf8 propio del proyecto. Cada claim se liga al slot/tag recibido; cualquier duplicación transversal bloquea todos los slots. No se serializan IDs, hashes de texto ni manuscritos. Se elimina el registro tardío desde ingestion.documents.

Regresiones:
- primer slot con hash incorrecto y sourceId/texto iguales a otro tag válido: ambos slots blocked; un grupo sourceId y un grupo texto.
- primer slot con JSONL parseable pero resource.json ausente y segundo tag con las mismas identidades: ambos slots blocked; reporte sin datos privados.
Se conservan DATA-30/31 y la plantilla sin recursos continúa not-received.

Ficha: docs/DATA_32_PREIMPORT_SOURCE_TEXT_IDENTITY_CLAIMS.md. Commits: escaneo 0b560b6f385d4a87e6c0ca4733eb7a9f4faa12cf; pruebas 7b225e8d9f2267554217ed65a6db670e743628a7; informe 0.9.0 aeddedb76b4e7cd76f029b7fe79495ced843faf3; tests de versión 06d637ddcd3a4a7bb74adfe3e121e556a1a572e1; paquete 0.12.83 42eeb6b0b38474c5fc3df2a6f20204c2206067a9; ficha 201e20dcc00ed7375f6a09101f0eeed5430df41f.

**Validación:** CI del HEAD DATA-32 pendiente de consulta; no declarar build/typecheck/tests aprobados sin ejecución. Sin cambio empírico: G-DATA-30 **0/30**, G-EXTRACT-30 integral **0/30**, corpus literario/dialogal humano **0**, interpretación **BLOQUEADA**.


## DATA-33 — puntuación conectada al observador de superficie (2026-12-02)

El paquete pasa a **0.12.84** y `source-surface-observations` a **0.5.0**. El resultado combinado incorpora `punctuation`, invoca el extractor propio de signos y ofrece `maxPunctuationMarks`. El agotamiento del presupuesto se refleja como parcial en el resultado global y conserva el menor offset UTF-16 pendiente.

Se corrige U+037E como interrogación griega, manteniendo U+003B ASCII como separador. La prueba agregada recorre muestras técnicas propias de los 30 códigos y verifica que cada marca coincide con `text.slice(start,end)`.

Archivos de código/pruebas: `src/source-surface-observations.ts`, `src/source-punctuation-observations.ts`, `tests/source-surface-observations.test.mjs`, `package.json`. Documentación: `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`, `docs/SOURCE_PUNCTUATION_OBSERVATIONS-0.1.0.md`, `docs/SOURCE_SURFACE_OBSERVATIONS-0.5.0.md`, instrucciones, estado, plan y bitácora.

**Validación:** pruebas añadidas, pendiente de ejecutar por CI en el commit resultante. No se afirma build/typecheck/tests aprobados todavía. Fixtures sintéticas, no corpus humano/gold; no prueban variantes regionales exhaustivas ni aceptación en DAG. RUNTIME-30 0/30, G-DATA-30 0/30, G-EXTRACT-30 0/30, corpus humano recibido 0; interpretación BLOQUEADA.


## DATA-33 — ajuste de expectativa de versión tras CI (2026-12-02)

CI del commit `acd4038b5179c37e973858cf0b2f71c7137f6dbc`: typecheck/build de Área 2 y Área 3 correctos; auditoría de QA sintético correcta; suite Área 2 **935/936**. La única falla fue una expectativa desactualizada en `tests/source-acquisition-gold-evaluation.test.mjs:341`: el contrato del agregado ahora informa `sourceSurfaceVersion = 0.5.0`, pero la prueba aún exigía `0.4.0`. La prueba se sincroniza con la versión nueva; no se cambia el algoritmo ni el resultado funcional. La repetición de CI queda pendiente en el commit correctivo.


## DATA-33 — CI final aprobada (2026-12-02)

El commit correctivo `2cceda1cda30b6702038cf02e08ebbf322677063` sincronizó la expectativa heredada `sourceSurfaceVersion = 0.5.0` en `tests/source-acquisition-gold-evaluation.test.mjs`. Workflow Área 2→3 #46780713665: **success**. Typecheck/build Área 2 y Área 3: success; suite Área 2: **936/936**, suite Área 3: **1411/1411**, auditoría QA sintético (30 códigos/97 variantes): success, integración real 2→3: **16/16**. Todas las suites indicadas finalizaron con 0 fallos. Evidencia: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46780713665

Los fixtures son sintéticos y no acreditan corpus humano, revisión nativa ni cobertura empírica. Las puertas no cambian: RUNTIME-30 0/30 aceptados, G-DATA-30 0/30, G-EXTRACT-30 integral 0/30; corpus humano recibido 0; interpretación BLOQUEADA. Próximo trabajo: nuevas señales de adquisición conectadas y medibles, sin empezar interpretación.


## DATA-34 — contabilizar puntuación desde extracción hasta dataset y evaluación (2026-12-01)

Se corrige una omisión de trazabilidad: DATA-33 ya recuperaba signos en el observador de superficie, pero el lote de adquisición, el recibo JSONL por documento y el evaluador gold no enumeraban esa familia. La puntuación se detectaba, pero se perdía como contador/familia en el dataset entregable.

**Implementación:**
- `SourceAcquisitionFamily` incorpora `punctuation-mark`; el evaluador gold añade predicciones por rol tipográfico y span UTF-16 exacto.
- `observeSourceAcquisitionBatch` pasa a 0.2.0, incluye el recuento de marcas en cada recibo y en métricas por variante, y acepta `maxPunctuationMarks`.
- `ingestSourceCorpusJsonlResource` pasa a 0.2.0, añade la familia al recuento agregado y por documento, y acepta `maxPunctuationMarksPerDocument`.
- `evaluateSourceAcquisitionGold` pasa a 0.3.0, compara marca/rol/span exactos y acepta `maxPunctuationMarks`.
- El paquete pasa a **0.12.85**.

**Reglas de parcialidad:** si se agota el presupuesto, la familia aparece en `partialFamilies`, la extracción del documento queda parcial y la métrica gold no se etiqueta como completa. Los recibos siguen sin incluir textos ni excerpts del manuscrito. La procedencia, bytes, hashes y atestaciones Ed25519 conservan el contrato existente.

**Pruebas añadidas:** recuentos en lote y por variante; agotamiento e invalidación del presupuesto del lote; coincidencia gold exacta de roles/spans; parcialidad de métrica gold; recuentos JSONL por documento/variante; parcialidad e invalidación del presupuesto JSONL. Son fixtures técnicas sintéticas y no corpus humano, gold lingüístico adjudicado ni revisión nativa.

**Validación:** implementación y pruebas añadidas; ejecución CI de este commit pendiente. No declarar build/typecheck/suite aprobados hasta consultar el workflow del HEAD exacto.

**Puertas sin cambio:** RUNTIME-30 **0/30** aceptados; G-DATA-30 **0/30**; G-EXTRACT-30 integral **0/30**; corpus humano literario/dialogal recibido **0**; interpretación **BLOQUEADA**. Esta integración no crea textos, no autentica autores/revisores y no transforma muestras sintéticas en evidencia empírica.


## DATA-34 — validación posterior al merge (2026-12-02)

Commit integrado en `main`: `874932223b305a3733e95682601fbfc0aea5b31f`. Paquete 0.12.85; lote 0.2.0; ingesta JSONL 0.2.0; evaluador gold 0.3.0.

**Resultados verificados en CI del commit integrado:**
- Typecheck/build de Áreas 1, 2 y 3: success.
- Suite de Área 2: **942/942 aprobadas, 0 fallidas**.
- Auditoría de paquetes originales de idiomas y verificación de muestras base: success.
- Ingesta local de recursos originales en Área 2: success.
- Auditoría de QA sintético (30 idiomas / 97 variantes): success; sus muestras siguen siendo sintéticas/no empíricas.
- Integración real Área 2 → Área 3: **16/16 aprobadas**.
- Integración cruzada Área 1 → Área 2 → Área 3: **23/23 aprobadas**.
- La suite de Área 3 queda **1413/1414**: un único fallo externo a esta carpeta en `3/tests/narrative-temporal-relation-candidates.test.mjs`, test `classifies explicit simultaneity markers for all 30 target languages`, marcador `ta` (tailandés), esperado 1 y actual 0. No se modificó Área 3 en DATA-34.

Workflows: [Área 2–3 #46783889830](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46783889830) y [contratos cruzados #46783889798](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46783889798). Ambos workflows aparecen globalmente `failure` exclusivamente por esa prueba de Área 3; sus etapas de Área 2 y las integraciones indicadas finalizaron en success.

**Puertas y evidencia empírica sin cambio:** RUNTIME-30 0/30 aceptados; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; corpus humano literario/dialogal recibido 0; interpretación BLOQUEADA. DATA-34 traza signos ya extraídos; no convierte fixtures sintéticas en corpus humano/gold ni valida normas de puntuación por variante.


## DATA-35 — ingreso de 67 candidatos regionales al intake (2026-12-02)


## DATA-35 — ingesta de candidatos léxicos regionales no registrados (2026-12-02)

Se añade `source-regional-lexical-draft-ingestion.ts` y se conecta a `scanArea1Packages` en `scripts/ingest-own-language-data.mjs`. El flujo local lee `1/data/own-language-packs/drafts/own-regional-lexical-variation-67-v0.1.0.jsonl`, deriva los 67 tags esperados de los 30 manifiestos y valida bytes exactos, SHA-256, UTF-8, JSONL, esquema, unicidad, alias nb/nn → no, script ISO 15924 y dirección. La salida pública del CLI está sanitizada y no contiene lemas ni ejemplos.

**Corte inspeccionado del lote real de Área 1:** 67 tags presentes / 30 códigos base representados; 65 candidatos con metadata de escritura/dirección utilizable; 2 filas bloqueadas (`nb-NO`, `nn-NO`) porque omiten `languageName` y contienen `scriptCodes: [null]`. El importador conserva las dos razones (`missing-or-invalid-language-name`, `invalid-script-codes`) sin inventar metadata ni reescribir la fuente. Estado esperado: `partial-unregistered-draft`.

Todos los registros siguen siendo borradores asistidos por IA: revisión nativa/regional, derechos y privacidad pendientes; no gold ni corpus empírico. El importador no modifica `manifest.resources`, mantiene `packageIntegration: false` y `gateEffect: none`. No se incrementa DATA-30, G-DATA-30, G-EXTRACT-30 ni RUNTIME-30.

Pruebas incorporadas: 8 pruebas del contrato regional y una integración del CLI sobre staging actual; además se comprueba `not-present` cuando el archivo regional falta. **CI del commit que incorpora DATA-35: pendiente de ejecución.**


## DATA-35 — evidencia confirmada en main

## DATA-35 — validación posterior al merge (2026-12-02)

**Commit integrado:** `344862aae0103b2c2e7fff0085cae95a63a090b4`  
**Versión Área 2:** 0.12.86  
**PR:** [#87](https://github.com/jmpixelapp-jpg/desarrollo/pull/87)

### Evidencia de CI del commit en main

- Build/typecheck Área 1: success.
- Build/typecheck Área 2: success.
- Suite Área 1: **1131/1131**, 0 fallidas.
- Suite Área 2: **951/951**, 0 fallidas.
- Auditoría de los 30 paquetes originales, comprobación de muestras base e ingesta de recursos locales: success.
- Auditoría de QA sintético (30 idiomas / 97 variantes): success. Sigue siendo evidencia técnica sintética, no corpus empírico.
- Build/typecheck Área 3: failure ajeno a DATA-35, con cuatro errores TypeScript en archivos de Área 3:
  - `3/src/narrative-document-continuity.ts:148` — TS2345, el tipo de destino se resuelve como `never`.
  - `3/src/narrative-pronoun-continuity-context.ts:63` — TS7006, parámetro `candidate` sin tipo.
  - `3/src/narrative-pronoun-dialogue-bridge.ts:90` — TS7006, parámetro `c` sin tipo.
  - `3/src/narrative-pronoun-dialogue-bridge.ts:100` — TS7006, parámetro `candidate` sin tipo.
- Por el fallo de compilación de Área 3, CI omite la suite e integración de esa área en estos dos workflows; no se presenta esa frontera como verificada en este commit.

### Resultado comprobable del lote regional recibido desde Área 1

- 67/67 tags regionales recibidos; 30/30 códigos base representados.
- 65 registros conservados como candidatos no registrados.
- 2 registros bloqueados: `nb-NO` y `nn-NO`; ambos omiten `languageName` y traen `scriptCodes: [null]`. Se informan ambas razones por fila; no se adivina ni corrige metadata fuente.
- Estado global: `partial-unregistered-draft`.
- La CLI no expone lemas, glosas, ejemplos ni texto fuente.

### Restricciones preservadas

Todos los registros siguen siendo borradores propios asistidos por IA, con revisión nativa/regional, derechos y privacidad pendientes; no son gold ni corpus empírico y no se integran en `manifest.resources`. `packageIntegration: false`; `gateEffect: none`.

**Puertas sin cambio:** RUNTIME-30 0/30; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; corpus humano recibido 0; interpretación BLOQUEADA. El siguiente trabajo continúa en adquisición/recepción y validación original por idioma/variante. No iniciar interpretación por haber recibido estos candidatos.


## DATA-36 — adquisición literal de numerales ideográficos chinos y japoneses (2026-12-01)

**Paquete:** 0.12.87. Se amplía src/source-numeric-observations.ts a 0.2.0. El extractor ahora distingue dígitos decimales de símbolos numéricos ideográficos; habilita cjk-ideographic únicamente para idioma declarado zh y ja, conserva el fragmento literal, offsets UTF-16, conteos separados y estado parcial por presupuesto. Se mantienen los campos digitSystems y countsByDigitSystem por compatibilidad y se añaden numericSystems y countsByNumericSystem.

**Pruebas añadidas:** cinco regresiones de numerales chinos y japoneses, formas financieras, offsets tras emoji, no extrapolación a coreano y agotamiento de presupuesto. En harness aislado: TypeScript 5.8.3 compiló y Node 22.16.0 ejecutó **15/15 pruebas aprobadas, 0 fallidas**. El harness usa un stub mínimo solo para los tipos importados de source-surface-observations.ts; no equivale al build ni a la suite completa de 2/.

**Límites:** no se convierten símbolos a valores ni se interpretan fechas, ordinales, edades, capítulos o cantidades. Puede haber falsos positivos léxicos; los resultados siguen siendo candidatos. La regla no se extrapola a otros idiomas. Fixtures técnicas propias no son corpus ni gold. CI del commit final aún no comprobada.

**Puertas sin cambio:** RUNTIME-30 0/30 aceptados; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; corpus humano recibido 0; interpretación BLOQUEADA. DATA-36 mejora una familia de señales para zh/ja, pero no acredita validación lingüística integral.


## DATA-37 — corrección de unidades ortográficas japonesas y tailandesas (2026-12-01)

El extractor `source-text-units.ts` pasa a 0.2.0. Para `ja`, U+30FB `・` ya no divide una secuencia contigua en falsos tokens; el ejemplo `マリー・キュリー` permanece como un tramo no resuelto completo. Para `th`, U+0E46 `ๆ` y U+0E2F `ฯ` se adhieren al tramo precedente, incluso cuando este permanece sin resolver. Se añadieron cuatro regresiones, una de ellas invoca el observador integrado de superficie. Paquete 0.12.88; commit de implementación `5fa54cef399a5e6cf98d842853032cecbba2108c`.

**Validación:** pruebas añadidas, ejecución local no realizada en esta sesión; CI del commit exacto aún por comprobar. No se declara build, typecheck ni suite aprobados.

**Puertas sin cambio:** RUNTIME-30 0/30; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; corpus humano recibido 0; interpretación BLOQUEADA. Esto corrige preservación de spans en dos escrituras, no valida el idioma completo ni acredita corpus/gold.


**Corrección de CI DATA-37:** el primer typecheck remoto encontró una literal de algoritmo aún etiquetada como 2026-11 mientras el contrato ya declaraba 2026-12. Se corrigió en `src/source-text-units.ts`, commit `97bb0f705443e9c17f3cfed9b576dc8ea3d64b46`. El workflow nuevo de este HEAD debe confirmar el typecheck y la suite; hasta entonces permanece sin validar.


## DATA-37 — validación remota cerrada para Carpeta 2

En el snapshot `d4a99aa400d8609d8577915706bbdb499ed23db3`, GitHub Actions confirmó typecheck/build independiente de Carpeta 2 en success, suite **959/959, 0 fallidas** y auditoría QA sintética **30 idiomas / 97 variantes: success**. Las cuatro regresiones de japón/tailandés se ejecutaron dentro de esa suite y pasaron. El workflow completo queda en failure por typecheck de Carpeta 3 en `3/src/`; la integración 2→3 no se ejecutó. No se modificó Carpeta 3. Evidencia: [run 46798960228](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46798960228).

La auditoría técnica usa borradores y fixtures sintéticos. No es corpus humano, no es gold ni validación empírica de precisión lingüística. **RUNTIME-30 = 0/30; G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; interpretación BLOQUEADA.**


## DATA-38 — controles Unicode invisibles preservados (2026-12-01)

El extractor `source-text-units.ts` se actualiza a 0.3.0. La clasificación genérica de puntuación ya no toma controles de formato como separadores: ZWNJ/ZWJ, LRM/RLM, controles bidi, WORD JOINER, isolates y BOM. U+200B ZERO WIDTH SPACE se emite como separador literal. Se agregan tres regresiones para persa/urdu, marcas de dirección/unión en fa/ar/he y separación de ancho cero en tailandés. Paquete 0.12.89. Typecheck/build, suite y auditoría CI quedan pendientes del HEAD de cierre de esta tanda.

Los cambios no eliminan ni normalizan controles y mantienen los offsets UTF-16 del texto fuente. No suponen una palabra validada ni una evaluación lingüística. RUNTIME-30, G-DATA-30 y G-EXTRACT-30 no cambian por fixtures técnicos; la interpretación continúa bloqueada.


## DATA-38 — validación CI de Carpeta 2

En el HEAD `03d58ca1b59205966641515b9800e12b64e79ff2`, GitHub Actions confirmó typecheck/build independiente de Carpeta 2 **success**, suite **962/962 pruebas aprobadas, 0 fallidas**, y auditoría técnica sintética de **30 idiomas / 97 variantes: success**. Las tres nuevas regresiones de DATA-38 pasaron como tests 922–924. Evidencia: [workflow 46800881786](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46800881786).

El workflow total terminó en failure por errores de typecheck de Carpeta 3 en `3/src/`; no se modificó esa carpeta y la integración 2→3 no se ejecutó. La auditoría mantiene `humanAuthored: false`, `goldStatus: not-gold`, `empiricalStatus: non-human-empirical`, `gateEffect: none`. Por tanto, RUNTIME-30, G-DATA-30 y G-EXTRACT-30 no aumentan; la interpretación continúa BLOQUEADA.


## DATA-39 — marcas japonesas de repetición (2026-12-01)

El extractor `source-text-units.ts` pasa a 0.4.0. En idioma declarado `ja`, marcas de repetición ideográfica/vertical y kana (`々`, `〻`, `〱–〵`, `ゝ/ゞ`, `ヽ/ヾ`) se adhieren al tramo previo, no se clasifican como puntuación ni se expanden. Se añadieron dos pruebas (módulo directo y salida integrada). Paquete 0.12.90; CI del HEAD final pendiente. Los contadores RUNTIME-30, G-DATA-30 y G-EXTRACT-30 permanecen sin cambio; fixtures no son corpus humano/gold.


## DATA-39 — CI de Carpeta 2

En el snapshot `5ff3df57eaed50e66e69e1bc83ddce322503f912`, CI confirmó typecheck/build de Carpeta 2 **success**, suite **964/964 aprobadas, 0 fallidas**, las dos regresiones japonesas aprobadas y auditoría técnica sintética de **30 idiomas / 97 variantes: success**. Evidencia: [workflow 46801494731](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46801494731).

El workflow global falla en typecheck de Carpeta 3 (`3/src/`), por lo que se omitió su suite e integración. No se modificó Carpeta 3. La auditoría es sintética; no es corpus humano ni gold. **RUNTIME-30 0/30; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; interpretación BLOQUEADA.**

## DATA-42 — adquisición explícita de eojeol coreanos

Se corrigió una discrepancia funcional del perfil `ko`: la estrategia declaraba `space-delimited-orthographic-unit`, pero el extractor emitía el tipo genérico `orthographic-token-candidate`. Ahora la estrategia de perfil dirige el tipo y los tramos coreanos se publican como `eojeol-candidate`, también en `eojeolCandidates` y `counts.eojeolCandidates`.

La señal queda conectada de extremo a extremo: observador de unidades 0.6.0 y observador conjunto 0.7.0; familia separada `eojeol-candidate` en recibos batch 0.5.0; contador por documento/variante en ingesta JSONL 0.3.0; predicción y evaluación de spans exactos en gold 0.4.0.

Se añadieron pruebas directas, integradas, de lote, JSONL y comparación gold, incluidos offsets UTF-16 y propagación de parcialidad por presupuesto. No se han ejecutado localmente en esta sesión; la validación técnica depende de CI del commit final.

**Límites y puertas:** los eojeol son agrupaciones ortográficas candidatas por espacios, no palabras o morfemas confirmados. Las frases de las pruebas son fixtures de código propios, no corpus humano ni gold. No se reciben textos humanos nuevos. RUNTIME-30 0/30; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; corpus humano recibido 0; interpretación BLOQUEADA.

## DATA-42 — corrección tras primera CI

La primera ejecución del commit `0b2588a9d697a4eeba2c1a1184c576397493751e` detuvo typecheck de Carpeta 2 por dos literales de lista de familias sin comilla de cierre en los módulos batch y gold. Se conserva el fallo como resultado real: el typecheck no pasó y la suite no llegó a ejecutarse. Esta corrección cierra ambos literales; el nuevo HEAD debe repetir typecheck/build y suite antes de dar DATA-42 por validado.

## DATA-42 — actualización del auditor de probes coreanos

La suite ejecutada después de DATA-42 reportó dos fallos en pruebas que reutilizan `audit-assistant-generated-corpus.mjs`: el probe coreano aún exigía `orthographic-token-candidate`. Se actualiza el control para exigir simultáneamente los dos spans esperados y su clase específica `eojeol-candidate`, incluida la lista dedicada `eojeolCandidates`. No se rebaja la comprobación ni se convierte el paquete AI-assisted en corpus humano o gold.

## DATA-43 — evidencia CI e inventario real de recursos por idioma

**HEAD validado para Área 2:** `350911c3102df485eadb6c7085c57d3f0a695d2a` (código DATA-42 más corrección del auditor).

- Typecheck/build independiente de `2/`: aprobado.
- Suite de `2/`: 979 pruebas, 979 aprobadas, 0 fallidas.
- Auditor del paquete QA asistido por IA de 30 idiomas / 97 variantes: aprobado; se mantiene fuera del intake productivo y no se considera gold humano.
- Auditor de paquetes originales de idioma y verificación de muestras base: aprobados.
- Ingesta de recursos propios en Área 2: estado `partial`, no `complete`.

**Inventario de recursos observado por CI:** 30/30 idiomas con recursos base presentes; 60 recursos léxicos y 1.440 entradas; 30 recursos ortográficos y 180 muestras. Permanecen pendientes de revisión 60 recursos léxicos y 30 recursos ortográficos. Hay 960 entradas de borrador léxico sin registrar como recursos aprobados; el estado del borrador léxico regional sigue parcial (65 candidatas, 2 bloqueadas).

**Bloqueo de corpus narrativo:** `documentCount=0`, `corpusResourceCount=0`, `approvedCorpusResourceCount=0`. Por tanto, la presencia de paquetes léxicos/ortográficos no se debe presentar como corpus narrativo adquirido, y no abre G-DATA-30 ni G-EXTRACT-30. La interpretación continúa BLOQUEADA.

**Siguiente trabajo P0:** construir y validar la entrada de documentos originales del proyecto en las 30 lenguas, con procedencia, titular, consentimiento/derechos, privacidad, variante, género, partición y revisión nativa verificables. No fabricar autoría humana, aprobaciones, gold ni datos de producción. Primero adquisición y revisión; solo después evaluación lingüística y, al final, interpretación.

**Incidencia externa al alcance:** la integración 2–3 no pudo completar las fases posteriores porque el typecheck independiente de `3/` reportó errores de sintaxis en `3/src/narrative-event-entity-linking.ts:36`. No se modificó Carpeta 3.

## DATA-44 — verificación de eojeol por idioma y variante

El auditor reporta `eojeolCandidateCount` separado de `textUnitCandidates` por idioma, variante y total. La CI del HEAD `7dfc58f08912044059f4e536f9be4a37691f8bd2` aprobó la suite Carpeta 2 (979/979) y la auditoría 30/97; registró 138 candidatos eojeol en los 291 documentos AI-assisted y seis en las 97 sondas (dos para cada variante coreana). Las demás 94 variantes registraron cero.

**No equivale a adquisición humana:** el piloto sigue excluido del intake, no es gold ni empírico, y no incrementa ningún gate. La ingesta productiva sigue en 0 documentos narrativos. Interpretación BLOQUEADA.

## DATA-45 — staging y preflight autónomos en Carpeta 2

El generador del workspace y el auditor de originales usan por defecto `2/data/source-corpus-intake/target-registry.json`. El catálogo local contiene únicamente configuración de 30 idiomas y 97 tags, sin textos ni corpus. Así, `prepare:original-intake` y `audit:original-intake` preparan y miden los 194 slots privados sin leer ni necesitar Área 1.

Se mantienen controles de seguridad, procedencia, duplicados, estructura y extracción. Se añadió una prueba de preparación autónoma y preflight vacío que informa 194 slots no recibidos. Esto no crea datos narrativos ni autoriza corpus: la ingesta real continúa en 0 documentos y las puertas siguen cerradas.

## DATA-46 — entrada directa de adquisición de texto multilingüe (2026-12-02)

Se añadió `scripts/observe-source-text.mjs` como punto de entrada ejecutable del paquete Área 2. Recibe texto UTF-8 desde archivo local o `stdin`, valida el código base y el tag de variante contra el catálogo local de 30 idiomas / 97 variantes, consume el perfil ejecutable y llama al observador integrado de superficie. El informe agregado devuelve huella SHA-256, métricas de fuente, grafemas, estructura, unidades, citas, números y puntuación, además de warnings y rangos parciales.

El informe predeterminado no expone superficies del manuscrito; `--include-spans` habilita explícitamente su inclusión. La entrada UTF-8 es estricta y no se normaliza. Se añadió `npm run observe:source-text` y una suite específica para las 30 muestras base, los 97 tags, incompatibilidades de variante, privacidad, decodificación y CLI.

**Límites:** las variantes se validan, pero DATA-46 aplica todavía las reglas del perfil de idioma base, no reglas regionales distintas. Las pruebas usan fixtures sintéticos de QA. El CLI no crea corpus, no autentica autoría y no aprueba recursos. G-DATA-30 permanece 0/30; G-EXTRACT-30 integral permanece 0/30; interpretación BLOQUEADA. La CI del HEAD final debe confirmar typecheck/build y la suite antes de considerar validada esta entrega.

## DATA-47 — importación local de corpus original JSONL (2026-12-02)

Se añadió `scripts/ingest-source-corpus-jsonl.mjs` y el comando `npm run ingest:source-corpus-jsonl` (paquete 0.12.98). La ruta recibe un manifiesto JSON y un archivo JSONL original local o stdin. Calcula longitud y SHA-256 desde los bytes reales, exige que el idioma tenga exactamente el alcance 30/97 declarado en el catálogo local, valida la variante del recurso y las escrituras, y ejecuta el importador propio por documento.

El contrato valida textos originales monolingües del proyecto, titularidad propia, referencias de derechos y privacidad aprobados, fuente/titular, género, partición, Unicode válido y variante coincidente. Rechaza origen de terceros, traducciones/adaptaciones, duplicados, inconsistencias de bytes y fugas de partición. El informe devuelve recibos, hashes y conteos, no textos; no persiste ni altera el corpus. La revisión pending sigue pending; una declaración approved se etiqueta como caller-attested-not-authenticated y esta ruta no autentica firmas.

Se añadió suite que construye lotes sintéticos de QA para los 30 idiomas (3 documentos cada uno, con fuente, titular, género, variante y partición) y verifica la extracción, además de controles negativos, UTF-8, privacidad, CLI y no sobrescritura. Esos fixtures no son corpus humano ni elevan gates.

**Puertas sin cambio:** G-DATA-30 0/30; G-EXTRACT-30 0/30; los documentos originales humanos revisados y gold siguen pendientes. La interpretación permanece BLOQUEADA. DATA-47 mejora la ruta real de ingesta; no inventa ni genera los documentos humanos ausentes.

### Validación CI DATA-47 — ejecución confirmada

El workflow [Area 2-3 narrative integration, ejecución 46810475320](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46810475320), sobre el snapshot `9eceb498dec9ddc5f1725e9510cc21bd765e412e`, confirmó typecheck y build de Carpeta 2 correctos, suite completa **992/992 aprobada, 0 fallidas**, y auditoría QA asistida 30/97 correcta. La suite incluyó la nueva prueba de importación por lotes de los 30 idiomas.

El workflow global terminó `failure` porque el typecheck separado de Carpeta 3 falló en `3/src/narrative-event-entity-linking.ts:38` (`TS1127 Invalid character`, seguido de errores de parseo). Carpeta 3 permanece fuera del alcance y no se modificó. Este fallo no invalida el resultado independiente de Carpeta 2.

Los 992 tests incluyen fixtures sintéticos y validan el comportamiento del extractor; no demuestran existencia de documentos humanos originales ni revisión. G-DATA-30 0/30; G-EXTRACT-30 0/30; interpretación BLOQUEADA.

### DATA-47.1 — recepción persistente en staging privado (2026-12-02)

Se amplió DATA-47 con `--store-private-intake`. Tras validar el manifiesto y extraer las señales, el CLI puede guardar los bytes JSONL exactos en el slot vacío `2/.private-source-intake/targets/<tag>/<family>/`, escribir `resource.json` con hash/longitud calculados y ejecutar el preflight de todo el workspace. Requiere que `prepare:original-intake` se haya ejecutado antes; acepta exactamente una variante por recurso y rechaza sobrescrituras. Sin la opción sigue en modo de análisis sin persistencia. El informe nunca contiene texto fuente.

La suite verifica ahora las **30 lenguas y los 97 tags** (tres documentos estructurales por variante) y una recepción persistente real en un workspace temporal: 194 slots preparados, un slot recibido, preflight pending-human-review y rechazo de segunda escritura. Todas las muestras son sintéticas de QA.

GitHub Actions [46811599466](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46811599466), snapshot `f98180c56361efc4a8d442093a570cc169d723bd`: typecheck/build de Área 2 success, **993/993 pruebas pass**, auditoría QA 30/97 success. La integración completa falla solo en Carpeta 3 (`TS1127` en `3/src/narrative-event-entity-linking.ts:38`), fuera del alcance. Los datos de prueba fueron temporales: el intake productivo sigue sin documentos humanos acreditados; G-DATA-30 0/30 y G-EXTRACT-30 0/30.

### Revalidación de Área 2 en HEAD posterior — 2026-12-02

La ejecución [46811853566](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46811853566), sobre el HEAD `c89e4de91f329f5c1624a43b6fd80adfb8e6ba39`, volvió a confirmar:
- Typecheck/build independiente de `2/`: success.
- Suite de `2/`: **993 tests, 993 pass, 0 fail, 0 skipped**.
- Auditoría del piloto QA 30 idiomas/97 variantes: success.

La integración de `2/` con `3/` no terminó porque el typecheck de `3/` falló en módulos ajenos a esta entrega (`narrative-document-continuity.ts`, `narrative-pronoun-continuity-context.ts`, `narrative-pronoun-dialogue-bridge.ts` y `narrative-pronoun-event-context.ts`). No se modificó `3/`. Esta evidencia confirma el estado de Área 2 en un HEAD posterior; no acredita corpus humano productivo. G-DATA-30 y G-EXTRACT-30 permanecen 0/30.

### CI de DATA-48 — validación independiente de Área 2

GitHub Actions [46812872924](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46812872924), snapshot `21790bc647197312712e937a57f3470ce7d2ac1e`:
- Typecheck/build de `2/`: success.
- Suite completa de `2/`: success.
- Auditoría QA asistida de 30 idiomas / 97 variantes: success.

La ejecución global terminó failure porque las pruebas de `3/` y la integración 2–3 fallaron. Esa carpeta no fue modificada en esta tarea. El resultado confirma únicamente la aceptación independiente de Área 2. DATA-48 no recibe ni inventa corpus narrativo humano; G-DATA-30 y G-EXTRACT-30 continúan 0/30 y la interpretación sigue bloqueada.

### Revalidación final DATA-48 — paquete 0.13.0

Ejecución GitHub Actions [46813032989](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46813032989), snapshot `c5ac80f8b9a4bead15b5d44a1ed453ec7c66927c`:
- Carpeta 2 typecheck/build: success.
- Carpeta 2 suite completa: success.
- Auditoría QA 30 idiomas / 97 variantes: success.

La ejecución global terminó failure en la suite de Carpeta 3 y en la integración 2–3. La validación aquí reportada es independiente y corresponde a Carpeta 2; no se modificó Carpeta 3. No hay nuevo corpus humano productivo y las puertas G-DATA-30 / G-EXTRACT-30 permanecen 0/30.


## DATA-51 — reporte operativo de adquisición por variante/familia (2026-12-02)

Implementado `scripts/report-original-source-coverage.mjs` y el comando `report:original-coverage` en paquete 0.16.0. Produce informes Markdown/JSON/TSV a partir del preflight privado, reconstruye 30 idiomas, 97 tags y 194 slots (literary-corpus/dialogue-corpus) y detalla estado, cantidad de documentos, mínimos estructurales, requisitos faltantes y acción siguiente. El reporte no modifica staging ni incluye texto fuente, IDs ni hashes; crea los archivos de salida sin sobrescribir.

Pruebas nuevas: workspace temporal vacío 30/97/194, dos familias por variante, proyección de un recurso pendiente de revisión y otra familia ausente, rechazo de duplicados/cobertura incompleta, formatos Markdown/TSV, validación CLI y no sobrescritura. **CI verificada:** HEAD `b23e53a6f09327ed1151cd305cca671f197667a3`, ejecución [46816674139](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46816674139), workflow de integración Área 2–3 `success`. Typecheck/build de `2/` aprobados; suite de `2/`: **1.013/1.013 pass, 0 fail**; auditoría QA 30/97 success; suite de `3/`: 1.556/1.556 pass; integración real 2→3: 16/16 pass. La suite de `2/` incluye los cuatro tests DATA-51.

Límite y estado real: DATA-51 es observabilidad/planificación de recepción, no adquisición de documentos. No ha llegado corpus humano nuevo. G-DATA-30 y G-EXTRACT-30 continúan 0/30; interpretación BLOQUEADA. Próximo paso: recibir material original propio y diferenciado por variante/familia, sin usar traducciones, fixtures ni contenido de terceros como corpus.


## DATA-52 — adquisición de superficie conectada al DAG (2026-12-02)

Paquete Área 2 **0.17.0**. Nuevo handler `source-surface-acquisition` integrado en registry, planificador, dispatch de handlers, artefactos y adaptador público. Recibe snapshots de caller con idioma base, tag BCP 47, texto literal, proyecto/documento/revisión y formato. No se ensancha el `EngineLanguage` legacy ni se modifica un contrato compartido con otras áreas.

La ejecución aplica perfiles DATA-40 por los 30 códigos base y combina siete capas: señales de escritura/dirección; rangos; grafemas; estructura; unidades ortográficas/silábicas/eojeol/candidatos léxicos no gold; límites de cita; secuencias numéricas y puntuación. Devuelve señales por documento, spans UTF-16, evaluación de variante, warnings, omissions y rango pendiente si una capa agota su presupuesto. El texto de entrada se mantiene literal.

Prueba DAG con un snapshot por cada uno de los 30 idiomas base: verifica perfil/ID, escrituras realmente observadas permitidas, dirección, estrategia de unidades, reconstrucción de puntos de código/unidades y las capas emitidas. Pruebas complementarias validan zh-Hant-TW y es-MX sin inventar cobertura regional; además rechazan tag de idioma ajeno, revisión incorrecta y documentos duplicados, y verifican salida parcial con rango UTF-16.

**CI verificada:** HEAD de código `40ec48c16b009675a95efe5e849bf936deb0fabb`, [run Área 2–3 46819483897](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46819483897) success. Typecheck/build de `2/` y `3/` success; suite de `2/` **1.019/1.019 pass**; auditoría QA 30/97 success; suite de `3/` **1.559/1.559 pass**; integración real 2→3 **16/16 pass**. Los tests DATA-52 son los subtests 937–941 y pasaron en el mismo snapshot.

**Límites y puertas:** RUNTIME-30 se cuenta ahora como **30/30 para la ruta técnica de adquisición de superficie por perfiles base**; esto no significa cobertura de 97 tags regionales ni soporte lingüístico integral. Ocho tags chinos tienen señales de escritura regional limitadas; el resto de variantes regionales no especializadas permanece en fallback explícito de reglas base/not-profiled. Los fixtures son sintéticos. G-DATA-30 sigue 0/30, G-EXTRACT-30 integral 0/30, corpus humano/gold acreditado 0; interpretación BLOQUEADA. Próximo paso P0: incorporar documentos originales propios por idioma/variante/familia y evaluar las señales con revisión y gold auténticos.


## DATA-53 — entrega de escritos originales en 30 idiomas (2026-12-02)

Área 2 incorpora 60 escritos originales asistidos por IA, 30 narrativos y 30 diálogos, con dos documentos independientes por idioma base. Los textos se compusieron directamente en cada idioma y no derivan de una semilla compartida traducida. Hay validación de esquema/procedencia/unicidad y un comando que ejecuta los 60 documentos por `acquireSourceText`, generando métricas y hashes sin exportar texto fuente. Ejecutar `npm --prefix 2 run prepare:written-corpus-30`.

Los documentos son contenido original de proyecto, no escritura humana ni gold. No se espera una certificación humana para producir y procesar estos escritos. Los gates que exigen otras clases de evidencia conservan su significado y no bloquean esta línea de desarrollo. Siguiente prioridad: ampliar y diversificar el corpus propio en los 30 idiomas y medir la extracción por idioma; la interpretación permanece posterior a adquisición.


### DATA-53 — evidencia de ejecución y cobertura

CI [run 46822239354](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46822239354) procesó 30/30 idiomas y 60/60 textos originales únicos (30 narrativos, 30 dialogales). Resultado del observador: **60 completos, 0 parciales, 12.252 unidades de texto, 0 conflictos de escritura, 0 conflictos de dirección**. La suite de Área 2 quedó en **1.021/1.021 pass**, typecheck/build de Área 2 success y auditoría QA 30/97 success. El workflow global falló en el build independiente de Área 3; el resultado de Área 2 fue exitoso y la carpeta 3 no fue modificada.


## DATA-54 — lote de 120 escritos, cuatro géneros y 30 idiomas (2026-12-02)

Se añadieron 60 escritos originales independientes al lote DATA-53. El corpus tiene 120 documentos únicos: 30 prosa narrativa, 30 diálogos, 30 descripciones y 30 cartas, uno de cada género por idioma base. El ejecutor exige esa distribución por idioma y procesa cada documento con `acquireSourceText`, registrando métricas sin exponer el texto fuente. Versión del paquete: 0.19.0. Validación CI de esta ampliación pendiente; no se declaran 120 extracciones completas hasta comprobar el workflow.



### DATA-54 — CI medida

Run [46823591743](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46823591743): 30 idiomas, 120 textos únicos, cuatro géneros con 30 documentos cada uno, 120/120 extracciones completas, 0 parciales, 22.530 unidades procesadas, 0 conflictos de escritura/dirección y suite Área 2 1.021/1.021 pass. Typecheck/build Área 2 y auditoría QA 30/97 success. El fallo del workflow global está en el build independiente de Área 3, fuera del alcance de esta carpeta.



## DATA-55 — cobertura de escritos de 97 tags comprobada

El lote contiene 187 escritos únicos (120 de códigos base con cuatro géneros, 67 escenas específicas de variantes regionales). CI [46824257164](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46824257164): 97/97 tags con muestra presente; 187/187 extracciones completas; 0 parciales; 32.670 unidades; 0 mismatches de escritura/dirección; suite Área 2 1.021/1.021 pass; build/typecheck de Área 2 success y auditoría QA 30/97 success. No se modificó Área 3; el workflow global falla en su build independiente.

La presencia de muestra no se declara validación dialectal exhaustiva. Próxima prioridad: ampliar los 67 tags adicionales a varios géneros y longitudes, con más contraste por variante.



## DATA-57 — ampliación a 388 escritos (2026-12-02)

Cada uno de los 97 tags tiene cuatro escritos originales: prosa/escena, diálogo, descripción y carta. Se añadieron 134 documentos regionales (descripción + carta para 67 tags), con lo que el lote queda en 388 (120 base + 268 regionales). El validador y el test exigen esa distribución por tag y ejecutan todos los documentos por el observador integrado. Paquete 0.22.0; CI de DATA-57 pendiente de resultado.


### DATA-57 — resultados de adquisición

Run [46825550617](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46825550617) procesó 388/388 textos únicos: 30 idiomas, 97 tags, 120 base y 268 regionales; cuatro géneros por tag; 63.046 unidades; 0 parciales; 0 conflictos de escritura/dirección. Área 2 build/typecheck success; suite 1.021/1.021 pass; auditoría QA success. El workflow global falla por el build independiente de Área 3, que no se modificó.



### DATA-58 — adquisición de 418 textos y 30 narraciones extendidas

Run [46826376782](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46826376782): 30 idiomas, 97 tags, 418 documentos únicos (150 base + 268 regionales), 418 completos, 0 parciales, 87.128 unidades, 0 conflictos de escritura/dirección y suite Área 2 1.021/1.021 pass. Build/typecheck y auditoría QA Área 2 success. El workflow global falló en la compilación independiente de Área 3; no se modificó esa carpeta.



## DATA-59 — ampliación a 485 escritos (2026-12-02)

El lote contiene 485 escritos únicos, cinco por cada uno de los 97 tags. DATA-59 añadió 67 narraciones extendidas regionales, una por variante adicional, con varios párrafos y contenido compuesto directamente para el tag. El runner y el test exigen cinco géneros por cada tag y ejecutan los documentos por el observador integrado. Paquete 0.24.0; CI pendiente de resultado.


## DATA-60 — profundidad estructural de las 97 narraciones (2026-12-02)

La inspección del corpus DATA-59 detectó que los 67 textos regionales clasificados como long-form tenían un solo párrafo. Se añadieron dos párrafos originales a cada texto regional, sin traducir una semilla compartida ni alterar sus IDs; la revisión de los 67 documentos pasa a 1. Las 97 narraciones largas (30 base + 67 regionales) contienen ahora tres párrafos cada una. El corpus sigue teniendo 485 documentos únicos.

Se corrigieron dos defectos de aceptación observados en CI DATA-59: el ejecutor esperaba cuatro documentos por tag regional y la prueba agregada multiplicaba por cuatro, aunque las comprobaciones por género ya exigían cinco. Ambos ahora exigen cinco en los 97 tags. El informe incluye `paragraphCount` por documento y `longFormStructure` agregado. Paquete 0.25.0.

La comprobación del JSONL actualizado registra 97/97 narraciones con exactamente tres párrafos, 134 párrafos nuevos y 485 textos únicos. La ejecución integrada de adquisición y la suite completa deben confirmar 485/485 completos antes de anotar éxito CI.

Procedencia: contenido original asistido por IA, no humano/no gold y sin terceros. No incrementa gates humanos/gold ni certifica dialectos. `G-DATA-30` y `G-EXTRACT-30` no cambian; interpretación BLOQUEADA.


### DATA-60 — cierre de CI de adquisición 485 escritos

Run [46828799383](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46828799383), HEAD de Área 2 `366240bd787b972ac66dced69619b249e328f063): **30 idiomas, 97 variantes, 485 documentos únicos (150 base + 335 regionales), 485/485 completos, 0 parciales, 142.271 unidades procesadas, 0 conflictos de script y 0 de dirección**. La suite de Área 2 aprobó **1.021/1.021 pruebas (0 fallos)**; typecheck/build Área 2 y auditoría QA 30/97: success. La ejecución completa del workflow quedó failure por el build independiente de Área 3; por esa causa sus pruebas y el test de integración fueron omitidos. No se modificó Área 3. La evidencia de este run confirma la adquisición técnica de los 485 textos; no certifica autoría humana, dialecto, naturalidad ni calidad gold. DATA-60 mantiene gates G-DATA-30/G-EXTRACT-30 sin cambio e interpretación BLOQUEADA.


## DATA-61 — segunda muestra dialogal propia en los 97 tags (2026-12-02)

Se añadieron 97 diálogos nuevos e independientes (30 códigos base + 67 variantes) al corpus original de Área 2. No se compartió una conversación fuente ni se tradujo una semilla. Cada tag dispone ahora de seis escritos: cuatro géneros literarios y dos diálogos. Total: **582 documentos únicos** (180 base + 402 regionales); 388 literarios y 194 dialogales.

El ejecutor 0.26.0 reconoce `original-dialogue-2` y `original-variant-dialogue-2`, exige seis documentos por tag y expone `dialogueStructure` en el informe (total, mínimo/máximo/promedio por tag y tags con dos diálogos). La prueba exige 582 documentos, IDs/fuentes/textos únicos, 97/97 tags con segunda muestra dialogal y las 97 narraciones largas de tres párrafos.

CI de DATA-61: pendiente de resultado al registrar esta entrada. No se declararán 582 extracciones completas hasta verificar el workflow del HEAD que contiene datos, ejecutor y pruebas. Procedencia AI-assisted original/no humana/no gold; sin terceros. G-DATA-30 y G-EXTRACT-30 permanecen sin cambios; interpretación BLOQUEADA.


### DATA-61 — cierre CI del segundo diálogo en los 97 tags

Run [46830178224](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46830178224), sobre el snapshot de prueba que incluyó la corrección final de la aserción regional: **30 idiomas / 97 variantes, 582 escritos únicos (180 base + 402 regionales), 582/582 completos, 0 parciales, 159.899 unidades procesadas, 0 mismatches de escritura y 0 de dirección**. La familia dialogal suma 194 documentos; se verifican dos por tag. Suite Área 2: **1.021/1.021 pass, 0 fail**; typecheck/build Área 2 y auditoría QA 30/97 success. El workflow general queda failure por el build independiente de Área 3; las pruebas e integración de Área 3 fueron omitidas. No se editó Área 3. Los datos siguen siendo originales asistidos por IA, no humanos/no gold y sin terceros. G-DATA-30/G-EXTRACT-30 no cambian; interpretación BLOQUEADA.


## DATA-62 — regresión de presupuesto reducido en las 97 variantes (2026-12-02)

Se añadió un test integrado que toma la narración larga de cada uno de los 97 tags y ejecuta `acquireSourceText` con `maxCodePoints: 32`. Por cada entrada exige `status: partial`, `unprocessedRange` hasta el final del texto, `processedTextUnits === unprocessedRange.start`, máximo 32 puntos de código, no exposición de texto/superficies, hash presente, cola literal preservada y límite que no corte un par sustituto UTF-16. Reutiliza corpus propio ya existente y catálogo local.

Paquete 0.27.0. CI de DATA-62 pendiente; no se declara la regresión aprobada hasta ejecutar el workflow completo. Sin cambios al corpus, límites predeterminados ni gates; interpretación bloqueada.


### DATA-62 — cierre CI de presupuesto reducido por variante

Run [46830680276](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46830680276), HEAD de ejecución `77d6c5f2dba46f8d7e09f6cacffe0fabd33d43f8): Área 2 typecheck/build success; suite **1.022/1.022 pass, 0 fail**; auditoría QA 30/97 success. La regresión nueva recorrió las 97 narraciones largas con `maxCodePoints: 32` y aprobó estado parcial explícito, `unprocessedRange` hasta el final UTF-16, `processedTextUnits` igual al inicio de la cola, límite de 32 puntos de código, hash presente, reporte sin contenido fuente/superficies, cola literal intacta y frontera que no corta pares sustitutos.

El workflow global terminó failure por el build independiente de Área 3; las pruebas de Área 3 y la integración se omitieron. No se modificó ninguna ruta fuera de `2/`. No se modificó el corpus DATA-61 (582 documentos); G-DATA-30 y G-EXTRACT-30 conservan su estado, y la interpretación sigue BLOQUEADA.


## DATA-63 — límites independientes por capa en las 97 narraciones (2026-12-02)

Se añadió una regresión que toma la narración larga del JSONL para cada uno de los 97 tags y aplica seis límites independientes: grafemas (maxGraphemes: 3), unidades (maxUnits: 2), estructura (maxItems: 2), comillas (maxQuoteMarks: 2), candidatos numéricos (maxCandidates: 2) y signos (maxMarks: 1). La prueba espera 582 casos de capa (97 × 6), todos con estado partial, rango UTF-16 válido, inicio igual a processedTextUnits y cola literal exacta al final de la entrada.

Los fixtures técnicos de comillas/números/puntuación se usan solo para activar presupuestos de software y no se incorporan al corpus. Paquete 0.28.0. CI pendiente de medición; no declarar aprobados los 582 casos antes del resultado real. Sin cambios a corpus, gates ni fase de interpretación.


### DATA-63 — cierre CI de seis presupuestos independientes por tag

Run [46832128230](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46832128230), snapshot `6f86cdb4d75f97c8593b6c190dd9f1e86fa7e062): **582/582 comprobaciones de capa pass**; cada una de las 97 narraciones probó presupuestos para grafemas, unidades, estructura, comillas, números y puntuación. Typecheck/build de Área 2 success; suite Área 2 **1.023/1.023 pass, 0 fail**; auditoría QA 30/97 success. La adquisición general procesó 582/582 escritos, 0 parciales, 159.899 unidades y 0 mismatches de escritura/dirección.

El workflow general acabó failure por el build independiente de Área 3; sus pruebas y la integración se omitieron por esa dependencia. No se modificó Área 3. Este resultado prueba límites técnicos y colas, no calidad lingüística, gold, RUNTIME-30 ni puertas G-DATA/G-EXTRACT; interpretación BLOQUEADA.

## DATA-64 — segunda narración corta en cada uno de los 97 tags (2026-12-02)

Se añadieron 97 textos originales cortos, uno compuesto directamente para cada tag. El corpus pasa de 582 a **679 escritos únicos**: 210 para los 30 códigos base y 469 para las 67 variantes regionales; cada uno de los 97 tags tiene siete documentos, incluidos dos relatos cortos, dos diálogos, descripción, carta y narración larga de tres párrafos.

La nueva muestra se guarda como shard `data/original-written-corpus-30/written-corpus-30-data64.jsonl`; el corpus anterior permanece sin modificación. El ejecutor 0.29.0 carga ambos shards, reconoce `original-short-prose-2` y `original-variant-short-prose-2`, exige siete documentos por tag y añade `shortProseStructure` al informe. Las 679 entradas se procesan mediante `acquireSourceText`; el informe excluye texto y spans fuente. Tests ampliados para 97/97 relatos nuevos, IDs/source IDs/textos únicos y procedencia.

Procedencia: escritos originales asistidos por IA, no humanos/no gold, sin contenido de terceros. Las muestras específicas de tag no certifican dialectos ni calidad nativa. G-DATA-30/G-EXTRACT-30 permanecen sin cambios; interpretación BLOQUEADA.

**CI DATA-64:** pendiente; no declarar completitud de extracción ni número de pruebas aprobadas hasta ejecutar y revisar el workflow del HEAD que incluye todos los cambios.


### DATA-64 — métricas verificadas por CI

Run [46835260976](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46835260976): 30 idiomas, 97 tags, 679 documentos (210 base + 469 regionales), 679 completos, 0 parciales, 173.579 unidades procesadas, 0 discrepancias de escritura y 0 de dirección. Las dos narraciones cortas están presentes en 97/97 tags (194 documentos). Área 2: **1.024/1.024 pruebas pass**, typecheck/build success y auditoría original QA success. El workflow global falla por el build independiente de Área 3; no se modificó Área 3 y su integración quedó omitida. Interpretación sigue BLOQUEADA.

## DATA-65 — segunda descripción original en cada uno de los 97 tags (2026-12-02)

Se incorporaron 97 descripciones originales independientes, una por tag. El corpus asciende a **776 escritos únicos**: 240 para los 30 tags base y 536 para los 67 regionales; ocho documentos por tag. Cada tag dispone ahora de dos narraciones cortas, dos descripciones, dos diálogos, una carta y una narración extendida de tres párrafos.

El tercer shard es written-corpus-30-data65.jsonl. El preparador 0.30.0 carga los tres shards, exige ocho documentos por tag y agrega descriptionStructure con 194 descripciones, mínimo/máximo/promedio dos por tag y 97/97 tags cubiertos. La suite se amplió para verificar la unicidad de los 776 IDs, source IDs y cuerpos, además de la procedencia y la adquisición integrada.

Procedencia: creación original asistida por IA, no humana/no gold, sin terceros. Las nuevas descripciones regionales son borradores propios, no certificación dialectal ni gold. G-DATA-30/G-EXTRACT-30 no cambian; interpretación BLOQUEADA.

**CI DATA-65:** run [46836175508](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46836175508) confirmó 776/776 completos, 0 parciales, 188.640 unidades, 0 discrepancias de escritura/dirección, dos descripciones por tag en 97/97, suite Área 2 1.025/1.025 pass, typecheck/build y auditoría QA success. El workflow global falló por el build independiente de Área 3.

## DATA-66 — segunda carta original en cada uno de los 97 tags (2026-12-02)

Se incorporaron 97 cartas originales independientes, una por tag: 30 códigos base y 67 variantes regionales. El corpus asciende a **873 escritos únicos**, 270 base y 603 regionales, nueve por tag. Cada tag tiene dos narraciones cortas, dos descripciones, dos diálogos, dos cartas y una narración extendida de tres párrafos.

El cuarto shard `written-corpus-30-data66.jsonl` ya está publicado. El preparador 0.31.0 carga los cuatro shards, exige nueve documentos por tag y agrega `letterStructure` con 194 cartas, mínimo/máximo/promedio de dos por tag y 97/97 tags. Las pruebas verifican las 873 entradas, unicidad de IDs/source IDs/textos y procedencia, además de comprobar los 97 nuevos documentos epistolares.

Procedencia: creación original asistida por IA, no humana/no gold y sin terceros. Las cartas regionales son borradores propios; no certifican dialectos ni hablantes nativos. G-DATA-30/G-EXTRACT-30 sin cambios; interpretación BLOQUEADA.

**CI DATA-66:** run [46837540784](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46837540784) confirmó 873/873 escritos completos, 0 parciales, 201.338 unidades, 0 discrepancias de escritura/dirección, 1.026/1.026 pruebas Área 2, typecheck/build y auditoría QA 30/97 success. El workflow global falló por el build independiente de Área 3; sus pruebas e integración fueron omitidas. No se modificó esa carpeta.

## DATA-67 — tercer diálogo original en cada uno de los 97 tags (2026-12-02)

Se añadieron 97 escenas dialogales originales, una por tag, compuestas directamente en el idioma/variante declarada y con cuatro intervenciones. El corpus propuesto pasa a **970 escritos**, diez por tag: 300 base y 670 regionales. Cada tag tiene dos narraciones cortas, dos descripciones, tres diálogos, dos cartas y una narración extendida de tres párrafos.

El quinto shard es `written-corpus-30-data67.jsonl`. El preparador 0.32.0 debe leer los cinco shards, exigir diez documentos por tag y emitir `dialogueStructure` con 291 diálogos, tres por tag. Las pruebas cubren la tercera muestra en 97/97 tags y la ejecución integrada de las 970 entradas.

Procedencia: originales asistidos por IA, no humanos/no gold y sin terceros. Las escenas regionales son borradores de trabajo y no certifican naturalidad dialectal. G-DATA-30/G-EXTRACT-30 sin cambios; interpretación BLOQUEADA.

**CI DATA-67:** Run [46839462706](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46839462706), commit `7874f639cbb26a6f4b18bee65bdce54ac9badef4`: typecheck/build, suite de pruebas y auditoría QA 30/97 de Carpeta 2 en success. La suite integrada confirmó 970 documentos completos, cobertura 30/30 idiomas y 97/97 tags, 291 diálogos (tres por tag) y cero discrepancias de escritura o dirección. El workflow general quedó en failure por el build independiente de Carpeta 3; sus pruebas y la integración 2→3 se omitieron.

## DATA-68 — tercera narración corta en los 97 tags (2026-12-02)

Se añadieron 97 narraciones cortas originales de un párrafo, una por cada tag (30 base y 67 regionales), guardadas en el sexto shard `written-corpus-30-data68.jsonl`. Los textos tienen IDs propios, son únicos y se declararon como contenido original asistido por IA, no humano/no gold y sin terceros.

Total objetivo: **1.067 escritos**, 330 base + 737 regionales, once por tag. Distribución: tres narraciones cortas, dos descripciones, tres diálogos, dos cartas y una narración larga; 776 literarios y 291 dialogales. El preparador consume seis shards y la suite se amplió para verificar 97/97 nuevas muestras y su adquisición.

**CI DATA-68:** Run [46841690175](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46841690175), commit `e1f8b45707c40589e5571505892e3b9ab0a2eee0`: typecheck/build independiente de Carpeta 2, suite y auditoría QA 30/97 aprobados. La suite registró 1.028/1.028 pruebas correctas (0 fallos). El observador confirmó 30 idiomas, 97 tags, 330 documentos base, 737 regionales, 1.067/1.067 documentos completos, 0 parciales, 231.299 unidades procesadas, 1.067 textos únicos, 291 narraciones cortas (3/tag), 194 descripciones (2/tag), 194 cartas (2/tag), 291 diálogos (3/tag), 0 discrepancias de escritura y 0 de dirección. El workflow general terminó en failure por el build independiente de Carpeta 3; su suite y la integración real 2→3 se omitieron. Ese resultado no corresponde al build, suite ni auditoría de Carpeta 2. Los gates empíricos permanecen sin cambios; interpretación bloqueada.

## CI DATA-68 — resultado confirmado

Run [46841690175](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46841690175), commit `e1f8b45707c40589e5571505892e3b9ab0a2eee0`: typecheck/build independiente de Carpeta 2, suite y auditoría QA 30/97 aprobados. La suite registró 1.028/1.028 pruebas correctas (0 fallos). El observador confirmó 30 idiomas, 97 tags, 330 documentos base, 737 regionales, 1.067/1.067 documentos completos, 0 parciales, 231.299 unidades procesadas, 1.067 textos únicos, 291 narraciones cortas (3/tag), 194 descripciones (2/tag), 194 cartas (2/tag), 291 diálogos (3/tag), 0 discrepancias de escritura y 0 de dirección. El workflow general terminó en failure por el build independiente de Carpeta 3; su suite y la integración real 2→3 se omitieron. Ese resultado no corresponde al build, suite ni auditoría de Carpeta 2.

Carpeta 2: typecheck/build, suite y auditoría QA 30/97 aprobados en el commit de DATA-68. El flujo conjunto falló en el build independiente de Carpeta 3; por ello no se ejecutó la integración 2→3. Los contadores empíricos G-DATA-30/G-EXTRACT-30 no cambian y la fase de interpretación sigue bloqueada.

## DATA-69 — tercera descripción original en los 97 tags (2026-12-02)

Se añadieron 97 descripciones originales únicas de un párrafo, una por cada tag (30 base +67 regionales). Siete shards contienen ahora 1.164 escritos únicos, doce por tag: 360 base, 804 regionales, 873 literarios y 291 dialogales. La distribución incorpora tres narraciones cortas, tres descripciones, tres diálogos, dos cartas y una narración larga.

El preparador y las pruebas fueron ampliados para el séptimo shard, el tercer género descriptivo, la métrica de 291 descripciones y la adquisición completa del conjunto.

**CI DATA-69:** CI DATA-69 #46842821685 (commit `b499aa1bfab68cac4936ff9717db1fc7bf113789`) confirmó typecheck/build independiente de Carpeta 2, suite de Carpeta 2 y auditoría QA 30/97 en success. La suite registró 1.029/1.029 pruebas aprobadas, 0 fallos. El observador procesó 1.164/1.164 documentos completos, 0 parciales, 246.838 unidades de texto, 1.164 textos únicos y 0 discrepancias de escritura/dirección. La auditoría independiente del piloto QA informó 291/291 observaciones completas y 0 parciales. El workflow general terminó en failure por el build independiente de Carpeta 3; su suite y la integración real 2→3 se omitieron. Los gates empíricos no cambian; interpretación bloqueada.

## DATA-70 — tercera carta original en los 97 tags (2026-12-02)

Se incorporaron 97 cartas originales, una por tag, 30 base y 67 regionales. El corpus suma 1.261 escritos únicos, trece por tag: tres narraciones cortas, tres descripciones, tres diálogos, tres cartas y una narración larga de tres párrafos. Los ocho shards alimentan el preparador con una métrica de 291 cartas y tres por tag.

**CI DATA-70:** pendiente de typecheck/build, suite y auditoría QA sobre el HEAD exacto. No declarar los 1.261 procesados completos hasta confirmación. Interpretación bloqueada; gates empíricos sin cambios.


## 2026-12-02 — DATA-75: familia de partes de incidencia en los 97 tags

Se incorpora un lote de 97 partes de incidencia originales, uno por tag, en `written-corpus-30-data75.jsonl`. El preparador se amplía a 1.746 registros, dieciocho por tag, y reporta la familia independiente `structured-report-corpus`. Procedencia IA/no humana/no gold. La validación de CI queda pendiente de ejecución posterior a los cambios de código.


### Resultado de CI DATA-75 (2026-12-02)

Run [46863466377](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46863466377), commit probado `df28d86bcfc18dc44157260ec7a59746e7463677`: typecheck/build de Áreas 2 y 3, suite de Área 2, auditoría QA 30/97, suite Área 3 e integración real 2→3 en success. La prueba integrada recorrió 1.746/1.746 escritos y exigió estado completo en todos, 0 parciales y 0 discrepancias de escritura/dirección. Procedencia sigue siendo sintética asistida por IA/no gold.


## Resultado DATA-76 (2026-12-02)

DATA-76 incorpora 97 actas de reunión en los 97 tags y amplía el corpus a 1.843 escritos, diecinueve por tag. CI: runs [46864626341](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46864626341) y [46864626417](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46864626417), ambos success. Typecheck/build de Áreas 2 y 3, suite Área 2, auditoría QA 30/97, suite Área 3 e integración real 2→3: success. La prueba integrada comprueba 1.843 documentos completos, 0 parciales y 0 discrepancias de escritura/dirección. Los datos permanecen sintéticos asistidos por IA, no humanos/no gold.

---

## Corte operativo — hard-stops de corpus externo y cola de revisión humana (2026-12-04)

### Bloqueo a nivel de función

- `2/scripts/prepare-external-training-corpus.mjs` aplica `assertExternalCorpusOperationDisabled` antes de normalizar, parsear, validar, preparar, entrenar, puntuar o evaluar datos procedentes de Common Corpus, Common Voice o Tatoeba. La función exportada `main` también queda bloqueada aunque se invoque con `--help`.
- `2/scripts/audit-common-voice-locale-intake.mjs` bloquea tanto `auditCommonVoiceLocaleIntake` como `runCommonVoiceLocaleIntakeCli` antes de leer archivos.
- `2/tests/own-development-policy.test.mjs` invoca directamente los puntos de entrada síncronos y asíncronos y comprueba el código `EXTERNAL_CORPUS_OPERATION_DISABLED` y el identificador de la política vigente.
- Los comandos de paquete y workflows históricos siguen bloqueados; la adquisición/importación/entrenamiento externo permanece `skipped`. No se habilitó ningún bypass.

### Validación de la corrección

- [Área 2→3 #47279963026](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47279963026), commit `e6d2f6c98665eaa1a1910a2299461e68ec2e84a4`: `success`; build de Áreas 2/3, DATA-101 CJK con holdout por documento, workspace de intake, auditoría de disponibilidad/estado pendiente, exportación/publicación de cola, control de duplicados, suite Área 2 **1.205/1.205**, auditoría QA 30/97, suite Área 3 **2.583/2.583** e integración real 2→3 **16/16**. La auditoría de solapamiento con corpus externos quedó `skipped`.
- [Área 1 #47280335034](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47280335034), commit `3bda5a07de43d73f31c85a5ec7437a009bd3f435`: `success`; type-check/build, suite completa, benchmark y matriz Node.js 26 Ubuntu/Windows/macOS.
- [Integración transversal #47280335187](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47280335187), mismo commit: `success`; builds 1/2/3, suites de las tres áreas, auditorías de paquetes/muestras originales y pruebas reales de integración entre áreas.
- [Regresión sintética y hard-stop #47280335240](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47280335240): adquisición/entrenamiento externo `skipped`, conforme a la política vigente.

### Cola de revisión humana

El workflow [Área 2→3 #47279963026](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47279963026) publicó el artefacto `area2-human-acquisition-queue` (1.175 bytes, metadatos/cola sin textos fuente). El workspace distingue 30 idiomas base, 97 tags y 194 espacios de revisión. **Un espacio de revisión no es una respuesta humana ni una aprobación**: las revisiones competentes, los derechos/consentimientos y la adjudicación siguen pendientes.

### Gates que no cambian

- `G-DATA-30 = 0/30` y `G-EXTRACT-30 = 0/30`; aceptación humana/gold permanece en cero.
- Los escritos asistidos por IA siguen clasificados como borradores originales, no como corpus humano certificado ni gold.
- Los candidatos de segmentación CJK no se insertan automáticamente en producción; requieren revisión por variante y evidencia aprobada.
- No se incorpora, descarga para reutilización, importa, prueba, evalúa ni entrena con material externo bajo la autorización general de referencia-only.

**Conclusión:** los bypass de función heredados están bloqueados y las regresiones directas pasan. Esto mejora seguridad y validación de Área 2; no cierra DATA-30, G-EXTRACT-30 ni la aceptación lingüística humana.


## 2026-12-05 — LitBank centralizado y nuevas ejecuciones privadas PD/CC0

- Se centralizó en `2/data/external-litbank/` la muestra LitBank CC BY 4.0 que consume Área 3. El manifiesto fija revisión de origen, licencia, obra, jurisdicciones, archivos, tamaños UTF-8, Git blob SHA y conteos.
- Se implementó `2/scripts/audit-litbank-source.mjs`, que verifica la licencia/procedencia, las cinco rutas permitidas, tamaño exacto y Git blob SHA de cada archivo, y genera SHA-256 agregados sin imprimir texto fuente. Test y workflow propios añadidos.
- CI Área 2 LitBank source audit #47452257085 SUCCESS: auditoría de licencia y bytes y pruebas aprobadas.
- DATA-163 #47452206297 SUCCESS: adquisición privada de una obra humana PD/CC0 para Tamil, español, inglés, francés, portugués e italiano; staging efímero, salida agregada y limpieza de textos del runner.
- DATA-176 #47452206383 SUCCESS: adquisición privada y auditoría de una edición sueca CC0; staging efímero y sin publicar el texto.
- Estos resultados añaden material de prueba en siete idiomas (seis en DATA-163 y sueco en DATA-176), no cobertura de 30 idiomas. El informe de derechos de DATA-163 indica `per-resource-review-declared-not-cryptographically-authenticated`; mantener esa limitación y no tratar el registro declarado como verificación jurídica independiente.
- Próximo paso: usar los registros y manifiestos privados para ampliar evaluación narrativa por idioma solo cuando el formato/etiquetas estén adaptados; no convertir el simple número de idiomas con texto en comprensión validada.


## 2026-12-05 — StorySparkQA: benchmark narrativo contextual incorporado

- Se incorporó `2/data/external-storysparkqa/peter-rabbit.csv` con el aviso MIT original y manifiesto. Fuente fijada a `ad161e9cd2ecc1a926adc144ce39a5416996aea9`; licencia del dataset/anotaciones MIT, copyright 2024 Jiaju Chen.
- Obra subyacente: *The Tale of Peter Rabbit*, Beatrix Potter (1866–1943), primera publicación 1902, Project Gutenberg #14304. Revisión de Brasil: art. 41 de Lei 9.610/1998; dominio público desde 2014-01-01 para la obra original en inglés. No cubre ilustraciones, traducciones ni otras ediciones.
- La muestra contiene 19 pares QA en 9 secciones, 19 conceptos y 5 tipos de relación; conecta conceptos narrativos con triples de conocimiento cotidiano externo. 18 conceptos coinciden literalmente con la sección y uno está en forma canónica/lematizada; el auditor registra la discrepancia sin descartarla.
- Auditor `2/scripts/audit-storysparkqa-sample.mjs` verifica licencia, aviso MIT, procedencia, revisión de derechos, CSV, conteos y Git blob SHA; workflow Área 2 #47454435655 SUCCESS.
- Área 3 ya consume los 19 casos como contexto de historia completa y dispone de scorer EM/token-F1/evidencia/triple. No hay predicciones del motor todavía; no se declara precisión ni gold interno adjudicado.
- El README del repositorio fuente declara 5.868 pares QA y 278 cuentos, pero solo se incorporó esta obra. No importar otros cuentos sin revisión de derechos por obra/edición y jurisdicción.


## Validación posterior a límites Unicode y diagnósticos narrativos — 2026-12-05

- La suite DATA-30 terminó en `success`; también terminaron en `success` la suite COMPRENSIÓN-30 y la integración real Área 2 → Área 3: [run 47476702538](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47476702538).
- Build/typecheck independientes de carpetas 2 y 3, auditoría del QA original y revisión de corpus propio: `success`.
- Próximos pasos: ampliar pruebas de espacios Unicode y de líneas alternativas; integrar los diagnósticos de alineación sin convertir discrepancias de fuente/cronología en ambigüedad semántica; comprobar el contrato transversal en [run 47476781145](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47476781145).


## 2026-12-05 — búsqueda acotada de antecedentes pronominales

- `closestMentionsByEntity` ahora localiza por búsqueda binaria el primer span de mención dentro de la ventana `maxLookback`, y recorre solo las menciones hasta el pronombre. Antes recorría las menciones previas del documento para cada referencia.
- Se conserva la selección de la mención más cercana por entidad, los límites de párrafo y la abstención: no se confirma correferencia ni compatibilidad gramatical.
- Build/typecheck e integración Área 2 → Área 3 pasaron en [run 47477349863](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47477349863), sobre la revisión anterior a los últimos cambios de Área 3.
- Próximo paso: añadir una regresión de densidad alta para verificar estabilidad de offsets y resultados con muchos spans; medir rendimiento sin convertir el benchmark en criterio semántico.

- Se añadió regresión de párrafo de alta densidad (1.500 menciones previas del mismo personaje) con ventana de 64 unidades UTF-16; verifica que la búsqueda acotada devuelve la mención más cercana y mantiene la distancia exacta. CI pendiente.

## 2026-12-06 — reactivación controlada del intake externo DATA-30

- Se resolvió la contradicción entre el README antiguo y la autorización vigente DATA-159 `OWNER-LICENSED-EXTERNAL-DATA-2026-12-04`: nuevas fuentes externas pueden adquirirse y utilizarse en desarrollo, entrenamiento y evaluación cuando sus derechos y términos cubran el uso exacto. El lote histórico en cuarentena no se libera por esta autorización.
- Añadido `scripts/external-training-source-policy.mjs`, que lee el registro source-specific y admite Common Voice v27.0 solo como texto CC0 de `sentence` con manifiesto por locale; admite Wikisource solo con revisión por obra/jurisdicción. PleIAs full-text sigue bloqueado por límite técnico de row-group; los imports Tatoeba históricos no se reactivan.
- Se retiró el hard-stop global de los entrypoints específicos de Common Voice/Wikisource y se conectaron a la política nueva. Los comandos genéricos siguen rechazando fuentes no aprobadas; el trainer de Área 2 exige que todos los registros sean Common Voice v27.0 CC0 antes de entrenar.
- Añadida `tests/external-training-source-policy.test.mjs` para probar permiso Common Voice/Wikisource, rechazo de PleIAs/Tatoeba y validación de licencia/URL por locale.
- Actualizados `2/README.md`, `PROJECT_PERMISSIONS.md` y `AGENTS.md` para separar el permiso de DATA-30 de la allowlist cerrada de RUNTIME-30 y de la política de COMPRENSIÓN-30.
- **No se declara adquisición ni entrenamiento nuevo de Common Voice completado todavía:** esta entrega implementa el guard y el intake ejecutable; se requiere un release descargado y un manifiesto exacto por locale. Los corpus externos permanecen fuera del inventario de originales propios y no cuentan como gold ni cobertura de los 194 slots.
- **CI pendiente** en el commit que contiene todos los cambios; no se afirma build o suite aprobados hasta revisar la ejecución completa.

## 2026-12-06 — CI paralelo y autorización de corpus externos DATA-30

- Workflow Área 2→3 `47617154261`: **1.314 pruebas de Área 2, 2.874 de Área 3 y 19 pruebas de integración** aprobadas, sin fallos. Auditoría de originales propios 30 idiomas/97 variantes aprobada.
- Workflow transversal `47617243826`: build independiente de Áreas 1, 2 y 3; suites **2.344 + 9 guardas + 1.314 + 2.874 + 34 integraciones**, todas aprobadas, sin fallos.
- El intake externo ahora distingue las autorizaciones: Common Voice v27.0 solo texto CC0 por locale; Wikisource con revisión por obra/jurisdicción y pin exacto. PleIAs full-text sigue bloqueado por límite técnico y Tatoeba histórico no se reutiliza.
- La suite no acredita que se haya descargado Common Voice en esta tanda. El código de adquisición está habilitado bajo sus guards source-specific, pero aún requiere el release local y el manifiesto CC0 exacto por locale. Los corpus externos no cuentan como originales propios ni cobertura de los 194 slots.


## Actualización de estado — 2026-12-08

- Unión de corpus externos: presencia de datos validada en 30/30 idiomas base al combinar MASSIVE 1.1 y Tatoeba CC0. No se declara cobertura demostrada de 97 variantes.
- MASSIVE: 479.109 ejemplos, 29 locales, 28 idiomas base; clasificador auxiliar de intención con 43,44% accuracy y 39,30% macro-F1 en test.
- Tatoeba: 86.954 oraciones CC0, 20 idiomas; 5 con volumen de entrenamiento suficiente, 15 bajos y 10 ausentes.
- RNN v0.5.0: el recibo adicional del workflow 48057049091 registra ocho cabezas, 3.954 ejemplos de entrenamiento, 1.496 de calibración y 10.368 de evaluación. Sus métricas (80,72% accuracy weak-label, 46,82% macro-F1 y 50,04% balanced accuracy) describen ese baseline concreto, no sustituyen otros entrenamientos narrativos documentados en la bitácora. No hay evaluación gold ni aptitud de producción.
- Brecha prioritaria en ese baseline: positivos de memoria (16) y causalidad (5). Ampliar supervisión positiva y no confundir accuracy mayoritaria con capacidad.
- Wikisource: 30 candidatos metadata-only/28 idiomas con pins exactos; manifiesto de entrenamiento separado de 29 páginas/27 idiomas. Se corrigió el manejo de CC BY-SA 3.0/4.0 y se añadió redacción privada de datos de contacto.
- Validación: auditor de unión externa integrado en CI; calidad del área 3 pasó en workflow 48059903799. El entrenamiento integrado Wikisource está en curso en workflow 48059903802; aún no se contabiliza como corpus entrenado.


### Corrección de estado — 2026-12-08

La ejecución Wikisource 48059903802 no terminó entrenamiento: sí adquirió 29 páginas y construyó 41.080 ejemplos, pero el presupuesto de cómputo no admitió el corpus combinado. Se incorporó muestreo estratificado determinista de 24 ejemplos por obra/tarea (máximo 5.184 externos), pruebas y validación CI. El nuevo workflow 48060966042 está repitiendo la adquisición; no se atribuyen aún mejoras de modelo a este paquete.


## 2026-12-15 — inventario Wikisource actualizado y puente a COMPRENSIÓN-30 cerrado

- El manifiesto actual de Wikisource contiene 50 páginas, 39 obras y 30 idiomas. La distribución de licencia de transcripción del manifiesto es 48 páginas CC BY-SA 4.0 y 2 CC BY-SA 3.0. Se actualizaron las aserciones que aún esperaban 47 páginas.
- El adaptador `scripts/build-wikisource-neural-training-package.mjs` quedó fail-closed: Área 2 puede mantener sus propios registros, pero no leer ni transformar texto externo en un paquete de entrenamiento para Área 3 mientras la adenda operativa de COMPRENSIÓN-30 siga vigente.
- El test del puente ahora comprueba que la ruta bloquea antes de leer o escribir. Los flujos externos de entrenamiento permanecen deshabilitados.
- Área 2→3 #49536902756: success; 1.598 pruebas de Área 2, 3.054 de Área 3 y 19 contratos de integración.
- Integración transversal #49536902853: success; 2.445 pruebas de Área 1, 9 gates de política, 1.598 pruebas de Área 2, 3.054 de Área 3 y 34 contratos.
- El inventario es metadato de Área 2; sus textos no se transfirieron ni utilizaron para entrenar COMPRENSIÓN-30.


## CORTE OPERATIVO DATA-30 — 2026-12-17 (CI, adquisición y recibo neuronal)

**Código y trazabilidad integrados en `main` (HEAD documentado: `b092acba8e1d9d70e909b59e37539313f6ff218c`):**

- El codificador BPE conserva la equivalencia con la referencia secuencial; la caché de IDs se valida contra la reconstrucción exacta del texto, identidad del documento/registro, tokenizer y recibos UTF-8. Se evita aceptar un caché que tenga longitudes correctas pero contenido distinto.
- MLP y Transformer comparten la codificación de la partición de entrenamiento; el comparador ofrece deltas pareados separados para ambos modelos, cada uno con evaluación global, por 30 idiomas y por 97 variantes, manteniendo compatibilidad con los campos históricos de Transformer.
- El entrenador multifuente ahora añade `data30NativeSubwordPairedRun` al informe privado existente. El recibo separa documentos del feed y muestras consumidas por cada optimizador, calcula una huella del test propio y conserva versión/licencia por fuente. Una fuente externa consumida por un solo optimizador bloquea el recibo; una fuente no consumida por ninguno se informa sin contarla como aprendizaje. Las licencias mixtas por obra de Wikisource se conservan como conjunto, no se reducen a una etiqueta inventada.
- Los informes no publican texto fuente ni afirman comprensión, calidad humana o elegibilidad de producción.

**Validación CI confirmada:**

- Área 2→3, [run 50041685593](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50041685593), commit probado `f0712b4f34c000d9b0628a96487d53b3c09a0d36`: **SUCCESS**. Build de Áreas 2/3, auditoría de unión externa, auditoría de corpus original y 30/97, suite Área 2 **1.689/1.689**, suite Área 3 **3.078/3.078** e integración real **19/19**, sin fallos.
- Integración transversal, [run 50041685442](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50041685442), commit probado `f0712b4`: builds de Áreas 1/2/3, auditoría de paquetes y muestras originales 30/30, ingestión original y suites de Áreas 1/2 **SUCCESS**. Al corte, la suite de Área 3 seguía en ejecución; no se marca el workflow completo como SUCCESS.
- En el HEAD actual `b092acb`, [run Área 2→3 50042108712](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50042108712) ya pasó builds de Áreas 2/3, auditoría de unión externa, preparación/auditoría de intake y calidad/deduplicación; la suite de Área 2 estaba todavía en ejecución al último sondeo. La nueva regresión de licencias mixtas aún espera esta CI.

**Adquisición y entrenamiento real — contabilidad separada:**

- [DATA-30 fresh Tatoeba CC0, run 50041224064](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50041224064): instalación y pruebas de política/importación **SUCCESS**; descarga oficial CC0 y preparación train-only **SUCCESS**. La adquisición de Wikisource fijada por versión estaba todavía en curso; conversión al contrato nativo, entrenamiento real, verificación de muestras consumidas y publicación de checkpoints aún no habían comenzado.
- [Smoke neuronal DATA-77, run 50041224051](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50041224051): entrenamiento de los dos candidatos autoregresivos en curso; evaluación y publicación de métricas pendientes.
- El código posterior en `fd3071b` normaliza metadatos de Tatoeba/MOT/IndicCorp y conserva licencias mixtas de Wikisource; el workflow externo activado para esa versión estaba en cola al último sondeo. No se atribuyen a DATA-30 muestras entrenadas, mejoras de pérdida, checkpoints externos ni comparación antes/después hasta verificar el informe real.

**Estado de aceptación que no cambia:** los corpus externos no cuentan como escritos humanos propios ni como cobertura de los 194 slots de intake. No se elevan `G-DATA-30` ni `G-EXTRACT-30`; no hay gold humano ni comprensión semántica demostrada. Próximos gates verificables: completar adquisición Wikisource; convertirla a train-only nativo; comprobar consumo Tatoeba/Wikisource/IndicCorp en MLP y Transformer; publicar el recibo y checkpoints; comparar dos ejecuciones con el mismo fingerprint de test.
