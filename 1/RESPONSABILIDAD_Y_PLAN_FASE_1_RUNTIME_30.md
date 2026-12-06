> **DIRECTIVA VIGENTE — 2026-12-06:** no se requiere validación humana externa para RUNTIME-30. El asistente se responsabiliza de la evaluación lingüística interna por IA, detección/corrección de errores, pruebas adversariales y regresiones. Las menciones históricas a revisión nativa, dos revisores, adjudicación o autenticación humana no son bloqueos. Véase [RUNTIME30_AI_EVALUATION_POLICY.md](docs/RUNTIME30_AI_EVALUATION_POLICY.md).

> **REGLA MAESTRA VIGENTE — 2026-12-04:** las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) se desarrollan simultáneamente. Ninguna espera el cierre/gate de otra para desarrollar tareas independientes. El orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 rige integración y aceptación dependiente, nunca el inicio del trabajo. Los gates solo limitan aceptación e integración que requiera esa entrada. Las instrucciones históricas incompatibles quedan sustituidas. Política completa: [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md).

---

# Carpeta 1 — Runtime funcional de los 30 idiomas

**RUNTIME-30 · Desarrollo simultáneo con DATA-30 y COMPRENSIÓN-30.** La especificación vinculante está en [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).

## Responsabilidad

Hacer que el programa procese realmente los 30 idiomas: Unicode, preservación de texto, escrituras complejas, offsets UTF-16, segmentación/tokenización específica, reglas propias de puntuación y límites, señales lingüísticas, salida estructurada, APIs y pruebas individuales. La salida debe informar capacidades soportadas, omisiones y límites.

## Criterio de aceptación por idioma

1. Entrada textual real en ese idioma.
2. Procesamiento ejecutado en el runtime principal, no solo función aislada.
3. Salida estructurada, no vacía y trazable.
4. Spans/offsets UTF-16 comprobados.
5. Pruebas específicas de escritura y reglas.
6. Casos de ambigüedad/abstención y límites.
7. Integración, build/typecheck y CI aprobados.
8. Matriz de capacidades que no exagere la cobertura.

No suma: código en catálogo, manifest, perfil, fixture JSON, tokenizador aislado, recuento de palabras ni métrica superficial.

## Límites

No adquirir corpus ni ejecutar comprensión literaria profunda. Entrega a Área 2 capacidades, segmentación, idioma/escritura, offsets y versión de reglas. El listado fijo de 30 idiomas y los contadores están en la arquitectura maestra.

## Estado conocido

Hay recursos léxicos y ortográficos propios declarados para 30/30 y 90 muestras originales sintéticas almacenadas (3 por idioma), pendientes de revisión; su presencia no acredita RUNTIME-30. Además, la suite técnica integrada `tests/runtime-30-integration.test.mjs` ejecuta dos muestras originales de QA por cada idioma base (60 en total) en grafema, palabra y oración (180 recorridos), con reconstrucción exacta y offsets UTF-16. CI #4306 aprobó Área 1 1112/1112 y la integración cruzada completa. Estas muestras de QA también son sintéticas: no son corpus empírico ni evaluación gold, y no bastan para marcar un idioma aceptado. La aceptación por idioma sigue pendiente de entradas reales, reglas, ambigüedad, variantes y pruebas específicas conforme a los criterios anteriores.

## Evidencia técnica adicional — 2026-12-01

La prueba integrada de dos cohortes por idioma y su CI están documentadas en [RUNTIME30_INTEGRATION_TESTS.md](docs/RUNTIME30_INTEGRATION_TESTS.md) y [ESTADO_FASE_1_30_IDIOMAS.md](ESTADO_FASE_1_30_IDIOMAS.md). Mantener separados recursos declarados, muestras de QA, procesamiento técnico y aceptación lingüística completa.

## Avance de variantes — LNG-003F.1

Se incorporó evidencia candidata de escritura para `zh-Hans` y `zh-Hant`, elevando el alcance técnico de este recolector de seis a ocho tags de las 67 variantes registradas. La búsqueda recorre caracteres Han dentro de secuencias continuas y preserva rangos UTF-16. No atribuye variante territorial ni asigna idioma; `zh-Hans-CN`, `zh-Hant-TW`, `zh-Hant-HK` y las etiquetas `zh-CN/TW/HK` siguen no evaluadas. Las pruebas de simplificado, tradicional, mezcla y ausencia de señal están añadidas; CI pendiente.


## Nuevo punto de entrada funcional — RUNTIME-30 (2026-12-03)

Se añadió `src/language-document-runtime.ts` y se exporta desde `src/index.ts` como `processLanguageDocument(input)`. La operación encadena el lector real de TXT/Markdown, segmentación estructural, modelo canónico, perfil de escritura/dirección por bloque y segmentación de grafema/palabra/oración. Los resultados son trazables por proyecto/documento/revisión y mantienen los rangos UTF-16 respecto a la fuente.

La aceptación se medirá por ejecución en cada idioma, no por la mera existencia del módulo. La nueva suite `tests/language-document-runtime.test.mjs` ejecuta un documento UTF-8 de cada idioma base (30/30), comprueba los tres recorridos, script observado, locale exacto, reconstrucción y spans. Incluye rechazo de tags no catalogados, errores de codificación, mezcla de scripts, Markdown y secuencias Unicode con emoji/diacríticos. CI pendiente de confirmación.

**Capacidad actual (estado actualizado al 2026-12-03):** lectura, estructura y modelo canónico son propios; los grafemas usan UAX #29 propio con datos Unicode 18.0.0; las palabras usan límites ortográficos propios y aceptan léxico propio revisado por locale exacto en las 30 bases (con fallback ICU/CLDR limitado a zh/ja/th cuando no se proporciona léxico); las oraciones usan límites propios como candidatos basados en las 30 políticas de puntuación. Los candidatos de oración aún no son reglas lingüísticas gold. No se marca RUNTIME-30 completo: siguen pendientes revisión nativa/gold, reglas independientes por variante, detección automática calibrada, morfología/sintaxis profundas, UBA visual y paridad verificada en Android WebView/Electron/Windows/macOS.


## Resultado de API pública y reglas candidatas de puntuación — 2026-12-03

CI Área 1 [#47039021382](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47039021382): typecheck/build PASS y suite **1.852/1.852 PASS**. La API `processLanguageDocument(input)` ejecuta un documento sintético por cada idioma base (30/30), con tres recorridos por documento (grafema, palabra, oración), perfiles de escritura, offsets UTF-16 y reconstrucción exacta. Se integró además un clasificador candidato de puntuación por bloque con 30 políticas base y 10 pruebas específicas.

La integración de las tres áreas [#47039021369](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47039021369) aún está ejecutándose al momento de esta actualización; los builds de las tres carpetas y las suites 1/2 ya pasaron.

**No declarar RUNTIME-30 cerrado:** las fixtures son sintéticas; el segmentador de grafemas ya es propio UAX #29/Unicode 18.0.0 (853 casos oficiales); la segmentación ortográfica de palabras es propia y dispone de ruta opcional para léxicos revisados por locale exacto, pero zh/ja/th conservan fallback ICU/CLDR sin léxico; los límites de oración son candidatos propios todavía no adjudicados. Siguen pendientes aceptación humana/gold por idioma y variante, reglas regionales independientes, detección automática calibrada, morfología/sintaxis, UBA visual completo y paridad entre hosts. Ver [LANGUAGE_DOCUMENT_RUNTIME.md](docs/LANGUAGE_DOCUMENT_RUNTIME.md).


## Validación Área 1 actualizada — CI #47042538608 (2026-12-03)

Tras hacer obligatorio el ID oficial para las importaciones Common Voice individuales y adaptar las pruebas de entrenamiento, el commit `2299cd4dc11a147a94dcc0c392e10eb2f02b50b4` pasó [Área 1 runtime and corpus preparation #47042538608](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47042538608): type-check/build PASS, suite **1.876/1.876 PASS**, benchmarks, auditoría de datos propios 30/30, verificación de muestras y preflight Tatoeba en success. La adquisición externa real permanece separada: este CI no descargó Common Voice autenticado ni persistió corpus en el PC del propietario.

## Validación Área 1 posterior — CI #47042102847 (2026-12-03)

El commit `e5e3d4874083e05d7b008b5fc97b7aaf5b954842` pasó [Área 1 runtime and corpus preparation #47042102847](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47042102847): type-check/build, suite **1.874/1.874**, benchmarks, auditoría de datos propios 30/30, verificación de muestras originales y preflight Tatoeba. No se ejecutaron descargas Common Voice reales. El flujo cruzado con Áreas 2/3 estaba aún en ejecución al documentar este resultado.

## Actualización runtime — puntuación numérica por locale (2026-12-03)

La política de puntuación propia se versionó en **0.2.0** e incorpora separadores decimales y de agrupación base para 30/30 idiomas. La prueba unitaria construye una notación numérica a partir de cada política, comprueba clasificación separada de decimal/agrupación/terminador y valida offsets UTF-16. También se integra en la API pública `processLanguageDocument` con documentos de siete locales representativos.

CI Área 1 [#47041788208](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47041788208), commit probado `c2b8fb459b61a1bde8c293bf2d086d703da9d2bc`: type-check/build PASS; suite **1.872/1.872 PASS**; benchmarks, auditoría de paquetes propios, verificación de muestras originales y preflight Tatoeba PASS.

Estas reglas siguen siendo candidatas, basadas en el contexto inmediato de dígitos. No interpretan magnitud o semántica, no cubren toda la regionalización y no tienen adjudicación humana. **RUNTIME-30 permanece en progreso**: las palabras usan segmentación ortográfica propia con fallback ICU/CLDR para zh/ja/th sin léxico revisado; las oraciones son límites candidatos propios, no una evaluación gold. Quedan por verificar variantes, morfología, sintaxis, bidi visual y paridad de los hosts Android/Electron/Windows/macOS.

## Integración cruzada confirmada — 2026-12-03

El commit `0a0298b3a63ee93c3391644cd096205fccea5adb` pasó el workflow [Cross-area contract integration #47039021369](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47039021369): build/typecheck de las tres áreas, Área 1 **1.852/1.852**, Área 2 **1.090/1.090**, Área 3 **2.303/2.303** e integración real **23/23**, todo en success.

El resultado acredita el contrato técnico integrado del nuevo punto de entrada y señales de puntuación candidatas; no acredita RUNTIME-30 completo ni calidad lingüística humana. El estado actualizado separa el UAX #29 propio, la segmentación ortográfica propia con fallback acotado, y los límites candidatos de oración. Se mantienen las brechas de revisión humana/gold, reglas morfológicas/sintácticas, variantes regionales independientes, bidi visual y evaluación multiplataforma.


## LNG-004B — Unicode Full Case Folding 18.0.0 (2026-12-03)

Se incorporó plegado Unicode completo, propio y determinista para claves léxicas:

- `src/unicode-case-fold.ts` aplica los mapeos completos C/F del UCD 18.0.0 y los dos overrides T para turco. Las 1.606 correspondencias y ambos overrides se generan desde `data/reference/ucd/18.0.0/CaseFolding.txt` ya versionado, mediante `scripts/generate-unicode-case-fold-data.mjs`. Las tablas y cada fila están congeladas en runtime; `npm run verify:unicode-case-fold` verifica generación reproducible, build y pruebas.
- `src/language-segmenter.ts` usa las claves plegadas al crear y recorrer el trie de lemas aprobados. Expansiones como `ß → ss` y `ﬃ → ffi` se recorren por unidades internas, pero los terminales solo se aceptan al final del grafema fuente. Texto, grafía y offsets UTF-16 permanecen literales.
- Regresiones: 1.606 mapeos C/F, dos overrides T, Straße/STRASSE, ẞ, ligaduras, equivalencia NFC, sigma griega, I/ı e İ/i turcas, duplicados plegados y bloques de documentos con locales alemán/turco.
- Se probaron los 30 idiomas base con `Intl.Segmenter` desactivado: primero en el segmentador y después en la API pública `processLanguageDocument`, utilizando un léxico aprobado de prueba por locale.

**CI Área 1:** [workflow #47205257401](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47205257401), commit `a1a918b5b583396f7e18db50bd258a3069651b11`: type-check/build success, **2.111/2.111 pruebas**, benchmarks y auditoría/preflight de Área 1 success. La integración cruzada de este mismo commit se valida por separado.

**Alcance:** esto cierra una brecha de comparación/case folding, no RUNTIME-30. Los 30 casos de esta regresión son fixtures de prueba con lexicón explícito; no demuestran adquisición de textos reales, revisión nativa/gold, cobertura de 97 variantes, morfología/sintaxis, detección automática calibrada, bidi visual ni paridad Android WebView/Electron/Windows/macOS.


## Validación 30 bases + 67 variantes — CI cruzada, 2026-12-03

La revisión `236d54bb3d2341d229c073596f135808999c4cf0` pasó [Área 1 #47205691979](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47205691979) y [Cross-area #47205691789](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47205691789), ambas en **success**. Área 1: type-check/build y **2.112/2.112 PASS**; Área 2: **1.167/1.167 PASS**; Área 3: **2.487/2.487 PASS**; integración real entre las tres áreas: **23/23 PASS**. Se ejecutó el test `RUNTIME-30 no mezcla las 67 variantes BCP 47 declaradas al usar léxicos exactos sin ICU`: cada tag regional aceptado atraviesa `processLanguageDocument` con su léxico asociado a la variante exacta e `Intl.Segmenter` desactivado.

Esta evidencia comprueba el enrutamiento de locale, el recorrido del runtime propio y la preservación de texto/offsets para los 67 tags catalogados. No valida que esas variantes sean dialectos equivalentes ni constituye revisión nativa/gold, corpus real, ni aprobación lingüística de las muestras. Los paquetes léxicos AI-assisted mantienen su estado `pending-native-speaker-review` y no se promovieron al runtime.


## Cierre técnico de offsets y auditoría bidi — 2026-12-03

Se consolidó en `main` la protección de offsets absolutos seguros y la visibilidad de controles direccionales explícitos:

- `src/language-punctuation-policy.ts` rechaza la suma `startUtf16 + text.length` cuando excede `Number.MAX_SAFE_INTEGER` antes de generar cualquier span; la política de puntuación queda en **0.2.5**.
- `src/unicode-script-profile.ts` queda en motor **0.2.1**: distingue LRO/RLO, conserva hasta 256 ubicaciones de sobreescritura y limita la lista de incidencias estructurales a 1.024; `issueCount`/`omittedIssueCount` conservan el total y `balanced` se calcula sin truncar.
- `processLanguageDocument` emite la advertencia `bidi-directional-overrides:<nodeId>` cuando un bloque contiene LRO/RLO; el texto fuente no se modifica y `balanced` sigue significando solo balance estructural, no seguridad visual.
- Los adaptadores `collectLanguageEvidenceCandidates` y `collectLanguageEvidenceBySentence` heredan `source-offset-overflow` del perfil base y ahora lo tienen probado antes de emitir candidatos, spans u oraciones.
- Cobertura nueva: overflow en puntuación, perfil Unicode, candidatos y evidencia por oración; LRO y RLO, offsets absolutos, presupuesto de 256 ubicaciones y prueba por la API pública y por integración.

**Validación:** [Área 1 #47207828215](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47207828215) y [Cross-area #47207828220](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47207828220), revisión `af1e0f65dabc5beee87cec9e3923051a6ef97331`, ambas en **success**. Type-check/build y benchmarks aprobados; Área 1 **2.119/2.119**, Área 2 **1.167/1.167**, Área 3 **2.498/2.498**, integración real **23/23**, cero fallos.

**Límites:** la auditoría bidi no implementa UAX #9 ni decide la disposición visual; un control LRO/RLO se reporta, no se elimina ni se reinterpreta. Las pruebas usan fixtures propias, no son evaluación gold ni aprobación lingüística. RUNTIME-30 sigue abierto para revisión nativa por idioma/variante, detección calibrada, morfología/sintaxis y paridad de los hosts objetivo.


## Validación final de hardening — runtime 0.6.4 / perfil bidi 0.2.1

- **Runtime público:** 0.6.4; perfil Unicode/dirección: 0.2.1; política de puntuación: 0.2.5; segmentador: 0.4.5; adaptador canónico: 0.2.6.
- **Seguridad de offsets:** puntuación, perfil Unicode, evidencia léxica y evidencia por oración rechazan offsets absolutos superiores a `Number.MAX_SAFE_INTEGER` antes de emitir spans.
- **Bidi:** LRO/RLO se reportan y generan una advertencia pública por bloque. Se limitan las ubicaciones de overrides a 256 y las incidencias estructurales a 1.024; los contadores y la señal de balance siguen exactos.
- **CI Área 1:** [#47208706712](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47208706712), **2.120/2.120**, type-check/build, benchmarks, auditoría y preflight aprobados.
- **CI cruzada:** [#47208706693](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47208706693), Área 1 **2.120/2.120**, Área 2 **1.172/1.172**, Área 3 **2.499/2.499**, integración real **23/23**, todo success.

Este cierre corresponde a validación técnica. RUNTIME-30 no se declara lingüísticamente completo: siguen pendientes revisión nativa/gold por idioma y variante, detección calibrada, morfología/sintaxis profundas, UBA visual y paridad de hosts Android/Electron/Windows/macOS.


## Ampliación explícita de alcance — cinco frentes lingüísticos RUNTIME-30 (2026-12-04)

Por directiva del propietario, el trabajo práctico de RUNTIME-30 incluye expresamente cinco frentes: (1) comprensión morfológica y sintáctica completa; (2) interpretación de significados según el contexto; (3) relaciones gramaticales y semánticas; (4) ambigüedad, expresiones idiomáticas, pragmática y matices culturales; y (5) validación lingüística independiente por hablantes competentes.

La especificación de ejecución, estado real, contratos de salida, pruebas y criterios de aceptación se concentra en [RUNTIME30_CINCO_CAPAS_LINGUISTICAS.md](docs/RUNTIME30_CINCO_CAPAS_LINGUISTICAS.md). El alcance añadido es análisis lingüístico de lengua y contexto; no traslada a Área 1 la comprensión narrativa profunda de personajes, acontecimientos, causalidad, cronologías o continuidad, que sigue en COMPRENSIÓN-30.

**Estado honesto al abrir este frente:** existen borradores originales y herramientas de revisión para parte de la morfología/sintaxis, léxico contextual y pragmática; no demuestran por sí solos analizadores integrados. Las cinco capacidades deben ejecutarse desde `processLanguageDocument(input)`, conservar evidencia/offsets UTF-16, incluir abstención y tener regresiones específicas. La aceptación lingüística gold continúa en 0/30 idiomas y 0/97 variantes en el último corte verificado. No declarar ningún frente completo por fixtures sintéticas, catálogo, staging, build o CI estructural.
