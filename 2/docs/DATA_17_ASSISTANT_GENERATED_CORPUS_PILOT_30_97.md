> **ACLARACIÓN NORMATIVA DATA-189 — 2026-12-06:** el piloto de escritos asistidos por IA sigue siendo una clase de datos separada y no debe etiquetarse como autoría humana. La evaluación lingüística de estos escritos y de los demás materiales la realiza el asistente de IA conforme a DATA-189; no se requiere revisión nativa/humana. El estado `pending-native-speaker-review` citado en snapshots de este piloto es un campo legado y debe sustituirse por evidencia de evaluación IA (idioma/tag, versión del evaluador, rúbrica, puntuación, confianza, errores y abstención). Las declaraciones de autoría humana solo aplican a la clase human-authored.

# DATA-17 — Paquete piloto de contenido original asistido por IA para QA multilingüe

**Versión:** 0.1.0  
**Fecha de creación:** 2026-12-01  
**Área:** 2 — Inteligencia narrativa  
**Paquete Área 2:** 0.12.64  
**Estado:** DATOS CREADOS; AUDITOR PROPIO IMPLEMENTADO; CI PENDIENTE  
**Titularidad/procedencia declarada:** material original generado dentro del proyecto con asistencia de IA.  
**Política:** cero contenido de terceros.

## 1. Instrucción de continuidad del propietario

El propietario indicó que cualquier material o herramienta que haga falta para continuar debe crearse dentro del propio proyecto y documentarse. En respuesta, Área 2 crea un paquete de QA multilingüe propio. Esta decisión no modifica la política de contenido 100 % original ni permite atribuir autoría humana a textos generados por IA.

Cuando una dependencia sea realmente humana —por ejemplo, revisión nativa competente o una autoría humana empírica requerida por las puertas oficiales— no se inventarán personas, firmas, contratos, derechos ni validaciones. El sistema seguirá desarrollándose con material original asistido por IA, claramente separado, mientras las dependencias humanas permanecen identificadas como pendientes.

## 2. Archivos creados

- `data/assistant-generated-corpus-pilot/corpus-pilot-30-97.jsonl`: 291 documentos originales breves.
- `data/assistant-generated-corpus-pilot/registry.json`: registro versionado de idioma, tags, escrituras, dirección, procedencia, bytes y SHA-256.
- `scripts/audit-assistant-generated-corpus.mjs`: auditor ejecutable que valida el registro, los 291 JSONL, la cobertura por tag y ejecuta el observador propio de superficie.
- `tests/assistant-generated-corpus-pilot.test.mjs`: pruebas de integridad, procedencia, exclusión de datos humanos/gold y ausencia de variantes.

## 3. Cobertura declarada del paquete

| Elemento | Cantidad |
|---|---:|
| Idiomas base | 30 |
| Variantes BCP 47 del manifiesto auditado | 97 |
| Documentos AI-assisted | 291 |
| Documentos por variante | 3 |
| Géneros de QA | fiction, memoir, dialogue |
| Particiones técnicas | development, validation, test |
| Archivos de corpus | 1 JSONL |

El inventario de tags se tomó de los 30 manifiestos de Área 1 inspeccionados y se fija en el registro del paquete para que el test sea reproducible. Incluye tags base, regionales y los seis tags noruegos declarados (no/nb/nn y sus regiones).

## 4. Procedencia y clasificación obligatorias

Cada fila incluye:

- `authorshipClass: assistant-generated-original-draft`
- `creatorReference: assistant:openai-gpt-6`
- `origin: project-created-ai-assisted`
- `humanAuthored: false`
- `humanReviewStatus: pending-native-speaker-review`
- `goldStatus: not-gold`
- `empiricalStatus: non-human-empirical`
- `thirdPartyContentUsed: false`
- `productIntakeEligible: false`

No se usó scraping, corpus público/privado, obra de dominio público, traducción de terceros, biblioteca de corpus ni API de terceros. Los textos breves fueron redactados originalmente para el propio paquete por el asistente y quedaron registrados como borradores asistidos por IA.

## 5. Límite regional deliberado

Los tres textos de cada idioma base se reutilizan para los tags de variante de ese idioma. El texto es neutral y **no está dialectalizado ni revisado por hablantes regionales**. Para chino se preparan formas de escritura simplificada/tradicional coherentes con los tags Hans/Hant y zh-CN/TW/HK, pero esto tampoco equivale a evaluación nativa.

Por tanto, el paquete sirve para comprobar:
- routing de los 97 tags;
- preservación de los metadatos de variante;
- observación de escrituras y direcciones;
- procesamiento de textos originales en las 30 escrituras/idiomas previstos;
- spans, offsets UTF-16, estructura, unidades textuales y regresiones mecánicas.

No sirve para demostrar dialecto, naturalidad regional, competencia nativa, precisión lingüística, representatividad, corpus empírico ni gold.

## 6. Integridad del archivo

- Ruta: `2/data/assistant-generated-corpus-pilot/corpus-pilot-30-97.jsonl`
- Filas: 291
- UTF-8: 254.792 bytes
- SHA-256: `053dc10ec22098c97faa6d9e97d7ad4e2a5c467f5cfec8c9a57fe9b73a31de9`

El auditor recalcula el tamaño UTF-8 y SHA-256 con la implementación propia del proyecto antes de procesar documentos.

## 7. Auditoría ejecutable

Comando:

```sh
npm --prefix 2 run audit:assistant-corpus
```

El comando construye el paquete y ejecuta `scripts/audit-assistant-generated-corpus.mjs`. La auditoría verifica 30 idiomas, 97 variantes, 291 IDs, particiones/géneros, procedencia exacta, escrituras/dirección y checksums; después ejecuta `observeNarrativeSourceSurface` de Área 2 sobre cada fila.

Por documento, registra estado complete/partial del observador, puntos de código procesados, spans UTF-16 comprobados, candidatos de oración/unidad y unidades no procesadas. Nunca imprime el texto fuente. El reporte separa métricas por idioma y por variante.

Un estado técnico de auditoría completa solo indica que el propio paquete QA tiene estructura, procedencia, integridad y ejecución reproducible. Los resultados parciales del extractor se conservan como parciales y no se ocultan.

## 8. Exclusión de las puertas oficiales

Este paquete permanece fuera de los manifiestos de Área 1 y del intake productivo. No debe copiarse a `manifest.resources`, a `literary-corpus`, `dialogue-corpus` o `gold-evaluation`. Tampoco debe convertirse en entradas humanas o gold.

- G-DATA-30: **sin cambio, 0/30**.
- G-EXTRACT-30 integral: **sin cambio, 0/30**.
- Corpus literario/dialogal humano recibido: **0 documentos**.
- Interpretación: **BLOQUEADA**.
- Efecto del auditor: `gateEffect: none`.

El paquete solo habilita QA del software con material original asistido por IA. Para cambiar el estado empírico hacen falta originales humanos internos del proyecto, revisión competente y evidence real por idioma/variante, conforme a la política rectora.

## 9. Continuidad obligatoria

1. Ejecutar la CLI y revisar sus métricas complete/partial por las 97 variantes.
2. Corregir bugs de observación, spans, Unicode, estructura y reportes que sean reproducibles.
3. Añadir nuevos documentos sintéticos propios cuando hagan falta casos de prueba, marcándolos de la misma forma.
4. No reutilizar el paquete para aprobar interpretación ni para inflar G-DATA-30/G-EXTRACT-30.
5. Mantener la búsqueda/recepción de corpus humano original como bloqueo separado; nunca simular las firmas o revisiones requeridas.


## DATA-17.1 — corrección de identidad del dataset (2026-12-01)

La primera auditoría automática encontró que `datasetId` de las filas JSONL no coincidía con el `registryId` del registro. Se alinearon los 291 documentos con `AREA2-ASSISTANT-GENERATED-CORPUS-PILOT-30-97` y se recalcularon tamaño y digest del recurso.

- Filas modificadas: 291.
- Longitud UTF-8 actual: 254.792 bytes.
- SHA-256 actual: `053dc10ec22098c97faa6d9e97d7ad4e2a5c467f5cfec8c9a57fe9b73a31de9`.

No se cambió la autoría declarada, no se promovieron datos a humanos/gold y no se modificaron G-DATA-30/G-EXTRACT-30. La CI del commit de corrección queda pendiente.


## DATA-17.2 — verificación CI del paquete QA (2026-12-01)

Sobre el código y el conjunto de datos con identidad/digest ya corregidos:

- Build/typecheck de Áreas 2 y 3: **success**.
- Suite de Área 2: **889/889 aprobadas**.
- Integración real Área 2 → Área 3: **15/15 aprobadas**.
- Integración cruzada 1 → 2 → 3: **21/21 aprobadas**.
- Workflow global: **failure** por tres pruebas de Área 1 (tests 320, 970 y 972: verificaciones de recursos XML/UCD) y cuatro pruebas de Área 3 (tests 557, 562, 581 y 616: recepción/umbrales por variante y código de idioma). Esos archivos y carpetas no forman parte de DATA-17 y no se modificaron.

Ejecuciones: [Área 2 → 3 #46697013265](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46697013265) y [integración cruzada #46697029824](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46697029824).

La CI acredita el procesamiento técnico del material QA asistido por IA y la integración de software. No acredita naturalidad regional, revisión humana, gold ni adquisición empírica. G-DATA-30 permanece 0/30; G-EXTRACT-30 integral permanece 0/30; corpus literario/dialogal humano recibido = 0; interpretación BLOQUEADA.


## DATA-18 — ampliación de señales numéricas y spans (2026-12-01)

Se amplía el paquete DATA-17 con ocho sistemas de dígitos: ASCII, ancho completo, arábigo-índico, arábigo-índico extendido, devanagari, bengalí, tamil y tailandés. Las 291 filas llevan `expectedDigitSystem` y una muestra numérica de QA. Longitud actual: 265.421 bytes; SHA-256: `5860111f524a04e55a6df723b496b8fd83f75f29d80c3273225e91676490c7c9`.

El auditor exige el sistema esperado por idioma, comprueba sus candidatos numéricos y amplía las validaciones de offsets a grafemas, citas, delimitadores y números. El reporte CI #46698780001 registra 291/291 observaciones completas, cero parciales, 28.693 puntos de código, 80.472 spans UTF-16, 869 candidatos de oración, 4.749 unidades textuales, 27.342 grafemas, 144 spans de cita y 291 candidatos numéricos con sistema esperado.

Build/typecheck correcto; Área 2 891/891; auditor QA success; integración 2→3 15/15. Integración cruzada #46698770831: 21/21. Los workflows globales siguen en failure por pruebas externas: Área 1 tests 320, 819, 974, 976 y Área 3 tests 564, 568, 583, 592, 622. No se modificaron 1/ o 3/. Reporte completo: `2/reports/assistant-generated-corpus-pilot-30-97-2026-12-01.json`; ficha DATA-18: `docs/DATA_18_DIGIT_SYSTEMS_AND_SPAN_AUDIT_30_97.md`.

**Límite:** los textos son AI-assisted, neutrales por variante, no humanos ni gold. G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; corpus humano recibido = 0; interpretación BLOQUEADA.


## DATA-19 — batería adversarial de Unicode y spans por variante (2026-12-01)

Se corrige una brecha del segmentador propio: U+3099/U+309A (dakuten/handakuten combinantes) y U+FF9E/U+FF9F (equivalentes halfwidth) no estaban en la tabla de extensores. `grapheme-segmentation.ts` los agrega a `EXTEND_RANGES` y `source-surface-observations.ts` los clasifica como marcas combinantes.

El auditor crea sondas QA en memoria para los 97 tags declarados. Los casos cubren combinantes de las escrituras objetivo, Hangul Jamo, conjunciones índicas, dakuten japoneses, emoji modificados/ZWJ, familia emoji, banderas RI, keycap, comillas y comillas abiertas, CRLF/U+2028/U+2029, controles LRM/RLM/aislantes, números mixtos y un surrogate aislado. Exige particiones completas y contiguas de los spans de puntos de código, grafemas y tramos de escritura, además de integridad de todos los spans auxiliares.

CI observada en el workflow [#46702184915](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46702184915): build Área 2 success; suite Área 2 **893/893**; auditor success; sondas **97/97 completas**, cero parciales; 13.907 puntos de código, 31.767 spans comprobados, 12.431 grafemas, 291 spans de cita y 291 candidatos numéricos. El build de Área 3 falla en `src/multilingual-corpus-readiness.ts` (TS2345/TS18048/TS2532, líneas 176/180/182), por lo que su suite y la integración 2→3 se saltan. Área 1 presenta tres fallos externos (320, 978, 980). No se modificaron las carpetas 1/ ni 3/.

Reporte íntegro por variante: `2/reports/DATA-19-adversarial-unicode-stress-97-2026-12-01.json`; ficha: `docs/DATA_19_ADVERSARIAL_UNICODE_STRESS_30_97.md`.

Los datos continúan siendo fixtures de QA asistidos por IA, no humanos, no gold y excluidos del intake productivo. G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; corpus humano recibido = 0; interpretación BLOQUEADA.


## DATA-20 — auditoría de unidades textuales por las 97 variantes (2026-12-01)

Se agrega al auditor una sonda de unidades textuales por cada tag BCP 47. Valida estado complete, reconstrucción literal, partición de spans UTF-16 sin huecos ni solapamientos, estrategia declarada y preservación de tramos no resueltos.

- Chino (9 variantes): verifica coincidencias propias 我, 爱, 猫, 他, 在 y conserva 山中 sin dividir.
- Japonés (2): verifica 私, は, 猫, です, の, 物語 y conserva 山中 sin dividir.
- Tailandés (2): verifica ฉัน, รัก, แมว.
- Coreano (3): conserva unidades ortográficas/eojeol candidatas.
- Vietnamita (2): mantiene sílabas candidatas, no palabras confirmadas.
- Otros idiomas (79 variantes): candidatos ortográficos delimitados por espacios.

CI [#46703475239](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46703475239): build Área 2 success; suite 893/893; auditor success; probes 97/97 complete, 0 partial; 1.709 candidatos; 11 tramos unresolved; 3.607 spans comprobados.

El workflow global sigue rojo por errores externos de Área 3 (TS2345/TS18048/TS2532 en src/multilingual-corpus-readiness.ts, líneas 176/180/182) y tres tests de Área 1 (320, 978, 980). No se modificaron esas carpetas. Reporte completo: 2/reports/DATA-20-text-unit-probes-97-2026-12-01.json; ficha: docs/DATA_20_TEXT_UNIT_ACQUISITION_PROBES_97_VARIANTS.md.

El léxico zh/ja/th sigue siendo una semilla provisional y las sondas son QA asistido por IA; no validan dialecto, palabras ni calidad lingüística. G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; corpus humano recibido = 0; interpretación BLOQUEADA.


## DATA-21 — presupuesto parcial y conservación exacta de cola por variante (2026-12-01)

Se amplía DATA-20 con una segunda pasada de \`observeNarrativeTextUnits\` por cada tag, esta vez con \`maxUnits: 1\`. La prueba exige estado \`partial\`, una sola unidad, \`processedTextUnits === firstUnit.end\`, \`unprocessedRange.start === firstUnit.end\`, final igual a la longitud UTF-16 del texto, cola no vacía y equivalencia literal de la cola con el texto fuente. También verifica que los spans del prefijo forman una partición exacta.

CI [Área 2 → 3 #46704554145](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46704554145), paquete 0.12.69:
- Build/typecheck Área 2: success.
- Suite Área 2: 893/893.
- Auditor: success.
- Pasada completa de unidades: 97/97 complete, 0 partial.
- Pasada limitada: 97/97 partial esperados.
- Cola pendiente total: 9.672 unidades UTF-16.
- Spans de prefijo comprobados: 97.
- Candidatos completos: 1.709.
- Tramos no resueltos preservados: 11.

La compilación de Área 3 sigue fallando fuera de esta carpeta (TS2345/TS18048/TS2532 en \`src/multilingual-corpus-readiness.ts\`, líneas 176/180/182); sus tests e integración se saltan en este workflow. No se modifica Área 3.

Reporte por variante: \`2/reports/DATA-21-text-unit-budget-97-2026-12-01.json\`. Ficha: \`docs/DATA_21_TEXT_UNIT_BUDGET_97_VARIANTS.md\`.

Los resultados partial son intencionales para probar el presupuesto, no indican que la pasada completa esté incompleta. La cola se conserva y no se cuenta como procesada. Los materiales siguen siendo QA AI-assisted, no humanos ni gold; G-DATA-30 0/30, G-EXTRACT-30 integral 0/30, interpretación BLOQUEADA.


## DATA-22 — presupuestos parciales de grafemas, citas y números por las 97 variantes (2026-12-01)

DATA-22 añade sondas de presupuesto agotado para tres capas del observador: grafemas con \`maxGraphemes:1\`, citas con \`maxQuoteMarks:1\` y números con \`maxCandidates:1\`. Por cada tag se exige estado \`partial\`, \`processedTextUnits\` igual al inicio de \`unprocessedRange\`, final exacto en \`text.length\` y preservación literal de la cola. Las citas deben conservar una apertura \`open-at-budget\`; el extractor numérico debe preservar el primer candidato \`12/٣٤\` y dejar \`５６\` pendiente.

CI [Área 2→3 #46705341634](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46705341634), paquete 0.12.70:
- Build Área 2: success.
- Suite Área 2: 893/893.
- Auditor: success.
- Grafemas: 97/97 cortes parciales intencionales; cola agregada 14.578 unidades UTF-16.
- Citas: 97/97 cortes parciales intencionales; cola agregada 9.215 unidades UTF-16.
- Números: 97/97 cortes parciales intencionales; cola agregada 194 unidades UTF-16.
- Unidades textuales DATA-21: 97/97 partial en prueba de límite; cola 9.672 unidades UTF-16.
- Procesamiento completo de unidades DATA-20: 97/97 complete.

El build de Área 3 falla fuera de Área 2 (TS2345/TS18048/TS2532 en \`src/multilingual-corpus-readiness.ts\`, líneas 176/180/182); sus pruebas e integración downstream se saltan. No se modificó Área 3.

Informe por variante: \`2/reports/DATA-22-layer-budgets-97-2026-12-01.json\`; ficha: \`docs/DATA_22_LAYER_BUDGETS_97_VARIANTS.md\`.

Los resultados parciales son cortes intencionales de QA; las colas siguen fuera de la cuenta procesada y no se pierden. No son datos empíricos. G-DATA-30 = 0/30; G-EXTRACT-30 integral = 0/30; corpus humano recibido = 0; interpretación BLOQUEADA.
