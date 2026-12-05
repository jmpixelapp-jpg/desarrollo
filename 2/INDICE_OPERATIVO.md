## DATA-195 — comparación privada de escritos contra perfiles externos autorizados (2026-12-05)

- Módulos: `scripts/score-authorized-development-profile.mjs` y `scripts/compare-authorized-development-text.mjs`.
- Comando: `npm --prefix 2 run compare:authorized-development-text -- --text-file=RUTA/ESCRITO.txt`.
- Exige auditoría DATA-185/DATA-194 antes de comparar; no guarda el input; solo produce puntuaciones relativas de perfil ortográfico, sin asignación de idioma/variante ni probabilidad calibrada.
- Tests integrados en `tests/authorized-development-corpus.test.mjs`; fixtures sintéticos; CI pendiente.
- Rama `data30/data195-profile-scoring-diagnostics-20261205`. Véase [DATA-195](docs/DATA_195_PRIVATE_PROFILE_COMPARISON_DIAGNOSTICS.md).

---

## DATA-194 — entrenamiento estadístico privado con corpus externo autorizado (2026-12-05)

- Entrenador: `scripts/train-authorized-development-profile.mjs`; ejecutado automáticamente por `scripts/acquire-authorized-development-corpus.mjs` después de la auditoría DATA-185.
- Salida: `.private-development-corpus/derived/character-ngram-profile.json`; solo hashes SHA-256 de n-gramas Unicode 1/2/3 y frecuencias. Nunca se guardan frases, extractos ni n-gramas literales en el modelo.
- Filtro: observación completa, cero omisiones y `languageFit/scriptFit/directionFit=consistent`; los recursos excluidos permanecen auditados, no entrenados.
- Fuentes: catálogo DATA-185 cerrado, cinco PD/PD/CC0 revisadas. Máximo 5/30 idiomas base y 5/97 tags; no se infiere regionalidad ni se cambia el inventario propio.
- Estado: workflow push #47501157455 y workflow PR #47501182636 aprobaron build, regresiones DATA-185/DATA-194 y suite completa Área 2; el push además completó adquisición/auditoría/entrenamiento reales y limpieza del runner. El número exacto de fuentes entrenadas/excluidas debe registrarse desde el resumen agregado. El workspace fue efímero, sin persistencia en Git. Véase [DATA-194](docs/DATA_194_AUTHORIZED_PRIVATE_EXTERNAL_CORPUS_TRAINING.md) y [bitácora](BITACORA_DE_DESARROLLO.md).

---

## Incremento DATA-30 — resultados parciales de antecedentes pronominales (2026-12-04)

- Los resultados agregan causas simultáneas de truncamiento en referencias y menciones nominales: `src/pronoun-antecedents.ts`.
- Regresión de ambos límites agotados en una misma ejecución.
- Commits: `8de3769c12c6ef8b14a56c9694a51d5d93678bf3`, `f4d82013ece9fcebd07ac721f15b364e1127f772`.
- CI pendiente. Véase [bitácora](BITACORA_DE_DESARROLLO.md).

> **REGLA MAESTRA VIGENTE — 2026-12-04:** las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) se desarrollan simultáneamente. Esta área no espera el cierre de RUNTIME-30 para iniciar/continuar DATA-30, y el gate DATA-30 no puede ordenar a Área 3 que detenga su desarrollo independiente. El orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 rige integración y aceptación dependiente, no el inicio del trabajo. Los gates solo limitan aceptación e integración que requiera esa entrada. Cualquier mandato histórico que diga “solo después de la puerta RUNTIME-30” o “primero DATA-30 y después comprensión” queda sustituido como regla de inicio. Política completa: [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md).

---

> **REGLA OPERATIVA VIGENTE — 2026-12-04:** RUNTIME-30 (Carpeta 1), DATA-30 (Carpeta 2) y COMPRENSIÓN-30 (Carpeta 3) se desarrollan simultáneamente. Ninguna área espera el cierre de otra para implementar, probar, documentar, preparar datos o evaluar tareas independientes. Los gates son criterios separados de aceptación, no fases de autorización. Las dependencias técnicas reales condicionan únicamente la integración que las necesita; mientras tanto se continúa el resto del trabajo. Autoridad: [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).

- **DATA-30 — calendario gregoriano:** las pruebas de `source-acquisition-batch` rechazan fechas normalizables imposibles e incluyen los límites seculares: 1900 no es bisiesto y 2000 sí. La validación no autentica revisores ni declaraciones.

> **Corte vigente — 2026-12-04:** los módulos heredados de importación/entrenamiento externo en Área 2 están bloqueados también a nivel de función. Integración transversal [#47280335187](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47280335187) y Área 1 [#47280335034](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47280335034): success. Cola de revisión humana publicada sin textos fuente; 194 slots no equivalen a revisiones/aprobaciones. Gates G-DATA-30/G-EXTRACT-30: 0/30. Detalle: [ESTADO_FASE_2_DATOS_30_IDIOMAS.md](ESTADO_FASE_2_DATOS_30_IDIOMAS.md).

- **DATA-30 — fechas de revisión:** `src/source-acquisition-batch.ts` exige una fecha UTC real cuya forma canónica coincide con año/mes/día/hora declarados; admite precisión fraccionaria de 0–3 dígitos y rechaza días/meses imposibles que `Date.parse` normalizaría. Regresiones en `tests/source-acquisition-batch.test.mjs`. Es validación estructural, no autenticación de revisores. Especificación: [SOURCE_ACQUISITION_BATCH_0.5.0](docs/SOURCE_ACQUISITION_BATCH_0.5.0.md).

## Permiso vigente para materiales externos y entrenamiento

La autorización vigente es la establecida en [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md), [AGENTS.md](../AGENTS.md) y DATA-159. El propietario permite adquisición, preparación y uso externo en desarrollo, entrenamiento y evaluación cuando cada recurso tenga derechos compatibles, finalidad concreta y trazabilidad por capas. No eludir términos del proveedor ni extender una licencia de colección a las obras subyacentes.

**DATA-185/DATA-194:** las cinco fuentes PD/PD/CC0 revisadas individualmente están habilitadas para desarrollo y entrenamiento estadístico privado DATA-194, con perfiles Unicode 1/2/3-gramas hasheados. La autorización no se extiende automáticamente a otros corpus. El entrenamiento no habilita runtime, producto, gold ni redistribución; DATA-163 sigue siendo exclusivamente test-only.

**Separación de corpus:** originales humanos propios, externos licenciados, corpus privado test-only y fixtures sintéticos/IA permanecen en circuitos diferentes. Ningún texto externo suma a la cobertura de originales propios ni valida variantes regionales. Las afirmaciones antiguas de consulta-only y los hard-stops históricos son antecedentes superados en el alcance autorizado de DATA-159/DATA-185/DATA-194; los importadores heredados siguen protegidos por sus guards hasta una migración fuente-específica.

Documentación: [DATA-159](docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md), [DATA-185](docs/DATA_185_AUTHORIZED_DEVELOPMENT_CORPUS_ACQUISITION.md), [DATA-194](docs/DATA_194_AUTHORIZED_PRIVATE_EXTERNAL_CORPUS_TRAINING.md), [DATA-195](docs/DATA_195_PRIVATE_PROFILE_COMPARISON_DIAGNOSTICS.md).

La priorización CJK y la conservación train/holdout por idioma/tag siguen documentadas en [DATA-160](docs/DATA_160_CJK_REVIEW_QUEUE_EVIDENCE_PRIORITY.md) y [DATA-161](docs/DATA_161_CJK_TAG_PARTITION_CONSERVATION.md).

## Entrega verificada DATA-105 — 3 de diciembre de 2026

- 97/97 escritos procesados por `acquireSourceText`; 0 parciales y 0 discrepancias de script/dirección.
- 30 idiomas base + 67 variantes regionales; 97 IDs/fuentes/textos únicos y deduplicación frente a 2.862 documentos anteriores.
- 55.740 puntos de código, 53.271 grafemas, 18.228 unidades; 2.274 grafemas no resueltos (zh 1.366, ja 340, th 568).
- Minería CJK: 412 documentos (zh 282, ja 65, th 65), holdout documental, sin auto-inserción léxica.
- Run inicial #47051966096 terminó **failure** en la suite general de Área 2. El rerun #47052287520, la integración transversal #47052287547 y la confirmación #47052547768/#47052547685 terminaron **success**.
- Integración de main comprobada: #47057301468 success sobre `7366e12e0cae8458fc7c47c9c2398c330aae7094`. Consultar el run del HEAD actual antes de afirmar que commits posteriores siguen verdes.
- Datos y ejecución: `data/original-written-oral-history-supplement-30/`, `scripts/prepare-original-oral-history-supplement-97.mjs`, `tests/original-oral-history-supplement-97.test.mjs`.
- **Common Voice no está importado:** el catálogo de la PR #97 indica 27/30 idiomas y 29 locales, pero aún declara 0 paquetes, 0 archivos, 0 frases y 0 modelos. Tatoeba CC0 queda como fuente auxiliar privada, no como corpus propio.
- Procedencia: asistida por IA; no humana certificada, no gold, no revisión dialectal nativa; DATA-105 sigue fuera de DATA-30 y no cambia gates.

---

## DATA-106 — lote real en PR #97, todavía no integrado (3 de diciembre de 2026)

En la rama `area2/data106-cjk-and-commonvoice-intake` hay 97 registros originales de paisaje sonoro comunitario: 30 tags base + 67 regionales, tres párrafos cada uno. Inspección directa del JSONL: 97 filas, 97 tags/IDs de documento/IDs fuente/textos únicos y 46.337 puntos de código.

- **Adquisición:** #47055885876 success sobre `daac5b54ccce7ed3b0751f3cfcab4cd4f21eef95`: 97/97 completos, 0 parciales, 0 discrepancias de escritura/dirección, deduplicación frente a 2.959 documentos; Área 2 1.117/1.117, Área 3 2.303/2.303 e integración 2→3 16/16. Integración transversal #47055885927 success en el mismo SHA.
- **Revisión posterior de PR #97:** Área 2→3 #47056386936 success; transversal #47056386920 failure únicamente en el paso de suite independiente de Área 1. En el mismo job, build de Áreas 1/2/3, suite Área 2, auditoría QA, suite Área 3 e integración 2→3 pasaron. PR #97 sigue abierta y no fusionada.
- **Señales DATA-106:** 46.337 puntos de código, 44.254 grafemas, 14.854 unidades y 2.011 grafemas no resueltos (zh 1.214, ja 244, th 553). Son métricas de adquisición/segmentación, no comprensión semántica ni naturalidad dialectal.
- **Common Voice v27:** el catálogo confirma 27/30 idiomas base y 29 tags objetivo; faltan por confirmar `ko`, `no` y `th`. Estado: 0 paquetes descargados, 0 archivos locales, 0 frases importadas y 0 modelos. Los conjuntos oficiales se descargan exclusivamente desde Mozilla Data Collective; verificar CC0-1.0 para cada locale. Importar solo `validated_sentences.tsv`, columna `sentence`, de filas `is_used=true` con `clips_count>=1`; excluir audio y metadatos de participantes. Mozilla prohíbe intentar identificar hablantes o re-alojar los datos. Fuentes: https://commonvoice.mozilla.org/en/datasets y https://common-voice.github.io/common-voice-docs/en/datasets/.
- **CJK v3:** la PR propone ampliar la minería con partición documental y sin auto-inserción léxica. No reemplazar el estado de DATA-105 integrado en `main` hasta fusionar la PR #97 y validar su HEAD completo.

DATA-106 es trabajo real medido en una rama paralela, pero no se cuenta dentro del inventario integrado de `main` hasta la fusión. No modificar la rama de PR #97 ni duplicar sus textos desde esta línea de trabajo.

---

## Inventario acumulado de escritos — 3 de diciembre de 2026

- Total: **2.959 escritos propios únicos**, sumando DATA-30 y los suplementos DATA-92–DATA-105.
- DATA-30 principal: 1.940 documentos y permanece separado. Suplementos: 1.019 documentos, sin fusionarse ni elevar gates.
- Cobertura declarada: 97 tags, entre 30 y 34 documentos por tag. Todos son borradores originales asistidos por IA; no son humanos certificados, gold ni dialectos revisados por hablantes nativos.
- Tatoeba CC0 (86.952 registros aceptados) queda fuera del inventario por ser fuente externa privada de entrenamiento auxiliar.
- Informe detallado: `docs/INVENTARIO_ESCRITOS_ORIGINALES_30_IDIOMAS_97_TAGS_2026-12-03.md` y `reports/owned-written-corpus-inventory-2026-12-03.json`.

---
## Entregas nuevas — 3 de diciembre de 2026

- DATA-103: treinta escritos propios, uno por idioma base; adquisición 30/30 confirmada en CI. Ficha: docs/DATA_103_ORIGINAL_FIELD_INVESTIGATION_SUPPLEMENT_30_LANGUAGES.md.
- DATA-104: 67 escritos originales regionales, uno por tag no base; adquisición 67/67 confirmada en CI #47048865830; 0 parciales y 0 mismatch. Ficha: docs/DATA_104_ORIGINAL_REGIONAL_FIELD_WRITINGS_67.md.
- DATA-78.4: Tatoeba CC0 real, 86.952 registros, 20 idiomas con filas, cinco perfiles entrenados. Ficha: docs/DATA_78_4_TATOEBA_CC0_REAL_INTAKE_2026-12-03.md.
- Minero CJK: 399 documentos procesados (273 zh, 63 ja, 63 th), candidatos 3/9/80; sin inserción automática.
- PR #95: https://github.com/jmpixelapp-jpg/desarrollo/pull/95.

---
## Entregas nuevas de adquisición — 3 de diciembre de 2026

- DATA-103: 30 escritos originales propios, uno por idioma base; 30/30 completos y deduplicados contra DATA-30 y DATA-92 a DATA-102. Ficha: docs/DATA_103_ORIGINAL_FIELD_INVESTIGATION_SUPPLEMENT_30_LANGUAGES.md.
- Informe DATA-103: reports/data103-original-field-investigation-acquisition-summary.json.
- DATA-78.4: intake Tatoeba CC0 real, 86.952 registros, 20 idiomas con datos y cinco perfiles n-grama auxiliares entrenados. Ficha: docs/DATA_78_4_TATOEBA_CC0_REAL_INTAKE_2026-12-03.md.
- PR: https://github.com/jmpixelapp-jpg/desarrollo/pull/95. Ampliación del minero CJK para incorporar DATA-103: CI pendiente.

---
# Índice operativo — Carpeta 2

- **DATA-30 — fechas UTC:** las regresiones cubren el 29 de febrero válido en año bisiesto y el 29 de febrero inválido en año no bisiesto. No autentica la declaración del revisor.

**P0 de Carpeta 2: adquisición propia en 30 idiomas.** El desarrollo y la validación técnica de esta carpeta no esperan a otras áreas.

## Orden de lectura
1. [Mandato operativo](INSTRUCCIONES_IA.md)
2. [Responsabilidad y criterios de aceptación](RESPONSABILIDAD_Y_PLAN_FASE_2_DATA_30.md)
3. [Arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md)
4. [Prioridad de adquisición](docs/PRIORIDAD_P0_ADQUISICION_30_IDIOMAS.md)
5. [Formato de lote y procedencia](docs/SOURCE_ACQUISITION_BATCH_0.1.0.md), [ingesta corpus JSONL](docs/SOURCE_CORPUS_JSONL_INGESTION_0.1.0.md), [atestaciones](docs/SOURCE_ACQUISITION_ATTESTATIONS_0.1.0.md)
6. [Contrato con Área 1](docs/AREA1_AREA2_LOCAL_INGESTION_0.1.0.md) y contrato común.
7. Revisar scripts, esquemas y pruebas de adquisición antes de cambiar.

## Perfiles propios por idioma

- [DATA-40 — perfiles ejecutables de adquisición para 30 idiomas](docs/SOURCE_LANGUAGE_ACQUISITION_PROFILES_0.1.0.md)
- [DATA-42 — unidades eojeol coreanas como familia independiente de adquisición](docs/SOURCE_TEXT_UNITS-0.6.0.md)

## Nuevas versiones de adquisición

- [Lote con perfiles de escritura por documento 0.3.0 (DATA-41)](docs/SOURCE_ACQUISITION_BATCH_0.3.0.md)
- [Lote con familia eojeol 0.5.0 (DATA-42)](docs/SOURCE_ACQUISITION_BATCH_0.5.0.md)
- [Ingesta JSONL con familia eojeol 0.3.0 (DATA-42)](docs/SOURCE_CORPUS_JSONL_INGESTION_0.3.0.md)
- [Evaluación gold con familia eojeol 0.4.0 (DATA-42)](docs/SOURCE_ACQUISITION_GOLD_EVALUATION-0.4.0.md)
- [Observador de superficie 0.7.0 (DATA-42)](docs/SOURCE_SURFACE_OBSERVATIONS-0.7.0.md)
- [Lote con familia punctuation-mark 0.2.0](docs/SOURCE_ACQUISITION_BATCH_0.2.0.md)
- [Ingesta JSONL con familia punctuation-mark 0.2.0](docs/SOURCE_CORPUS_JSONL_INGESTION_0.2.0.md)
- [Evaluación gold con familia punctuation-mark 0.3.0](docs/SOURCE_ACQUISITION_GOLD_EVALUATION-0.3.0.md)

- [Ingesta de borradores léxicos regionales DATA-35](docs/SOURCE_REGIONAL_LEXICAL_DRAFT_INGESTION_0.1.0.md)
- [Adquisición numérica CJK DATA-36](docs/SOURCE_NUMERIC_OBSERVATIONS-0.2.0.md)

## Continuidad de adquisición más reciente

- [DATA-98 — 97 entrevistas originales en los 97 tags](docs/DATA_98_ORIGINAL_INTERVIEW_SUPPLEMENT_30_LANGUAGES.md): nuevo suplemento, cuatro turnos y dos párrafos por tag; CI pendiente hasta validar el commit.

- [DATA-88 — cinco candidatos léxicos tailandeses minados del corpus propio](docs/DATA_88_THAI_PROVISIONAL_LEXICON_CANDIDATES.md): código 0.6.5; CI success, adquisición 1.940/1.940 completa; `th` 6.177→5.753 grafemas desconocidos y 622→664 tramos.
- [DATA-89 — lote chino de 35 candidatos léxicos](docs/DATA_89_CHINESE_PROVISIONAL_LEXICON_CANDIDATES.md): código 0.6.6; CI success; `zh` 15.252→13.486 grafemas desconocidos, 2.288→2.591 tramos.

## Organización de la carpeta
- src/source-* y source-acquisition*: adquisición, validación de procedencia, observaciones de fuente y entrada de corpus.
- data/: datos propios y lotes de QA/corpus con clasificación de procedencia.
- scripts/: ingesta, auditoría, reportes y verificación.
- reports/: resultados reproducibles y cobertura.

## Nota sobre código histórico
La carpeta aún contiene módulos narrativos de extracción (por ejemplo entity-mentions, pronoun-antecedents, narrative-object-events y narrative-action-relation-*). Por la distribución vigente, la comprensión/extracción narrativa es responsabilidad de Carpeta 3. Estos módulos no se borran ni se mueven en bloque sin revisar imports, consumidores, contratos y CI. Se consideran **pendientes de migración lógica/ubicación**, no una redefinición de la responsabilidad de Carpeta 2. La matriz de migración está en [docs/REUBICACION_RESPONSABILIDADES.md](docs/REUBICACION_RESPONSABILIDADES.md).

## Entrega a Carpeta 3
Datasets versionados, documentos/fragmentos, idioma/variante/script, hash, procedencia, permisos, autoría, clase de texto, offsets, revisión y estado. No entregar conclusiones semánticas como si fueran datos fuente.

## Criterio de cierre
DATA-30 exige escritos almacenados e ingeridos en los 30 idiomas con procedencia y estado verificables. Los textos sintéticos no cuentan como corpus humano.

- [DATA-37 — Unidades ortográficas ja/th 0.2.0](docs/SOURCE_TEXT_UNITS-0.2.0.md)

- [DATA-38 — Controles Unicode invisibles en unidades textuales 0.3.0](docs/SOURCE_TEXT_UNITS-0.3.0.md)

- [DATA-39 — Marcas japonesas de repetición 0.4.0](docs/SOURCE_TEXT_UNITS-0.4.0.md)
- [DATA-42 — Eojeol coreanos como unidad candidata 0.6.0](docs/SOURCE_TEXT_UNITS-0.6.0.md)

- [DATA-44 — conteo eojeol separado en 291 documentos / 97 variantes](docs/DATA_44_EOJEOL_AUDIT_291_DOCUMENTS.md)

- [DATA-45 — staging y preflight autónomos en Área 2, sin dependencia de Área 1](docs/DATA_45_AREA2_STANDALONE_ORIGINAL_CORPUS_INTAKE.md)

- [DATA-46 — adquisición directa de texto fuente multilingüe por archivo o stdin](docs/DATA_46_DIRECT_SOURCE_TEXT_ACQUISITION_CLI_0.1.0.md) — CLI local, validación de 30 códigos/97 variantes, métricas agregadas y preservación de privacidad predeterminada.
- [DATA-47 — importación local de corpus original JSONL](docs/DATA_47_LOCAL_ORIGINAL_JSONL_INGESTION_CLI_0.1.0.md) — manifiesto propio 30 idiomas/97 variantes, SHA-256 desde bytes y recibos de extracción sin exposición del texto.

- [DATA-48 — perfiles de adquisición conscientes de la variante](docs/DATA_48_VARIANT_AWARE_ACQUISITION_PROFILES_0.1.0.md) — identifica escritura/región, aplica señales simplificado/tradicional limitadas a ocho tags chinos y deja 89 tags explícitamente en fallback base.

- [DATA-49 — señales ortográficas candidatas de adquisición en 30 idiomas](docs/DATA_49_ORTHOGRAPHIC_ACQUISITION_EVIDENCE_0.1.0.md) — 30 perfiles, 16 conjuntos candidatos y 14 perfiles de solo escritura; señales cautelosas sin exposición del manuscrito.

- [DATA-50 — comparación Unicode canónica sin reescritura](docs/DATA_50_CANONICAL_UNICODE_ORTHOGRAPHIC_MATCHING_0.1.0.md) — compara formas precompuestas/descompuestas mediante NFC temporal, conserva intactos bytes y texto y devuelve solo puntos de código numéricos.
- [DATA-51 — informe operativo de brechas de adquisición original](docs/DATA_51_ORIGINAL_SOURCE_ACQUISITION_COVERAGE_REPORT_0.1.0.md) — resume 30 idiomas, 97 variantes y 194 slots, con acción siguiente por idioma/variante/familia, sin exponer manuscritos.
- [DATA-52 — adquisición de superficie multilingüe desde el DAG](docs/DATA_52_DAG_SOURCE_SURFACE_ACQUISITION_30_LANGUAGES_0.1.0.md) — conecta perfiles base 30/30 y siete capas de observación al registry/handler/artefacto del runtime, con spans UTF-16 y estados parciales explícitos.


## DATA-53 — escritos originales preparados en 30 idiomas
- [Corpus original DATA-30](data/original-written-corpus-30/README.md): 60 escritos únicos, 30 narrativos y 30 dialogales, dos por idioma base.
- [Ficha de desarrollo y resultados](docs/DATA_53_ORIGINAL_WRITTEN_CORPUS_30.md): métricas CI confirmadas (60/60 completos, 12.252 unidades, 0 conflictos de escritura/dirección).
- Ejecutar: `npm --prefix 2 run prepare:written-corpus-30`.
- Prioridad continua: ampliar géneros, longitudes y escritos independientes para variantes; no esperar corpus humano certificado para continuar.


## DATA-54 — ampliación a 120 escritos y cuatro géneros
- [Corpus original](data/original-written-corpus-30/README.md): cuatro géneros por cada uno de los 30 idiomas base (120 escritos).
- [Ficha DATA-54](docs/DATA_54_FOUR_GENRE_WRITTEN_CORPUS_30.md): ampliación de prosa narrativa, diálogo, descripción y correspondencia.
- [Matriz de cobertura](docs/MATRIZ_COBERTURA_30_IDIOMAS.md): distribución por los 30 códigos base.
- Ejecutar: `npm --prefix 2 run prepare:written-corpus-30`.
- Siguiente prioridad: escritos originales independientes para los 97 tags regionales y mayor variedad de longitudes y géneros. No reetiquetar ni traducir escritos base para simular variantes.



## DATA-55 — escritos originales para 97 tags
- [Ficha DATA-55](docs/DATA_55_INDEPENDENT_VARIANT_WRITINGS_97.md): 67 muestras nuevas e independientes para los tags regionales adicionales.
- [Matriz por tag](docs/MATRIZ_COBERTURA_30_IDIOMAS.md): 97 tags, número de documentos y clasificación de cada muestra.
- Corpus total: 187 escritos únicos (120 base + 67 variantes).
- CI: 187/187 completos, 32.670 unidades, 0 parciales, 0 mismatch de escritura/dirección, Área 2 1.021/1.021 tests pass.
- Límite: muestra presente y procesada, no dialecto certificado. Siguiente paso: más géneros, longitudes y registros por variante.



## DATA-58 — narración extendida para 30 idiomas base
- [Ficha DATA-58](docs/DATA_58_LONG_FORM_WRITINGS_30_LANGUAGES.md): 30 narraciones de varios párrafos, una por idioma base.
- Corpus actual: 418 escritos únicos; 150 base y 268 regionales en 97 tags.
- [Matriz por tag](docs/MATRIZ_COBERTURA_30_IDIOMAS.md): distribución de cinco documentos en base y cuatro en variantes regionales.
- Ejecutar `npm --prefix 2 run prepare:written-corpus-30`.
- Próximo trabajo: ampliar textos largos a las variantes regionales y medir cortes/presupuestos de la adquisición.





## DATA-59 — narración extendida para todos los 97 tags
- [Ficha DATA-59](docs/DATA_59_LONG_FORM_WRITINGS_ALL_97_TAGS.md): 67 narraciones extendidas nuevas para las variantes regionales.
- Corpus actual: 485 escritos únicos, cinco por cada tag (150 base + 335 regionales).
- [Matriz por tag](docs/MATRIZ_COBERTURA_30_IDIOMAS.md): 97 filas con la distribución actual.
- Ejecutar: `npm --prefix 2 run prepare:written-corpus-30`.
- Siguiente trabajo: presupuestos parciales, offsets/rangos pendientes y textos largos adicionales por variante.


## DATA-60 — tres párrafos en las 97 narraciones largas
- [Ficha DATA-60](docs/DATA_60_LONG_FORM_DEPTH_97_TAGS.md): dos párrafos originales nuevos en cada uno de los 67 textos regionales.
- Corpus: 485 documentos únicos; 97 narraciones largas, todas con tres párrafos.
- Ejecutor: cinco documentos por tag y métricas `paragraphCount` / `longFormStructure`.
- Paquete Área 2: 0.25.0; CI pendiente de confirmación.


## DATA-61 — segunda muestra dialogal en los 97 tags
- [Ficha DATA-61](docs/DATA_61_SECOND_DIALOGUE_97_TAGS.md): 97 diálogos originales independientes, uno por tag.
- Corpus: 582 escritos únicos, seis por tag (cuatro literarios y dos dialogales); 180 base + 402 regionales.
- Ejecutor: reporte `dialogueStructure` para comprobar 194 diálogos y 97/97 tags con dos muestras.
- Paquete Área 2: 0.26.0; CI 46830178224 confirmó 582/582 completos y suite Área 2 1.021/1.021 pass.


## DATA-62 — prueba de presupuesto limitado sobre las 97 narraciones
- [Ficha DATA-62](docs/DATA_62_BUDGET_TAIL_97_VARIANTS.md): prueba integrada de `maxCodePoints: 32` sobre las 97 narraciones largas.
- Aceptación: estado partial, cola exacta hasta longitud UTF-16, máximo 32 puntos de código y sin exponer texto fuente.
- Paquete Área 2: 0.27.0; CI 46830680276 confirmó 97/97 narraciones con presupuesto limitado y suite Área 2 1.022/1.022 pass.


## DATA-63 — seis presupuestos independientes en los 97 tags
- Ficha DATA-63: docs/DATA_63_INDEPENDENT_LAYER_BUDGETS_97_TAGS.md. Prueba seis capas (grafemas, unidades, estructura, comillas, números, puntuación) sobre 97 narraciones largas.
- Cobertura esperada: 582 comprobaciones de presupuesto, cada una con partial y cola UTF-16 exacta.
- Paquete Área 2: 0.28.0; CI 46832128230 confirmó 582/582 presupuestos de capa y 1.023/1.023 tests pass.

## DATA-64 — segunda narración corta original en los 97 tags
- [Ficha DATA-64](docs/DATA_64_SECOND_SHORT_PROSE_ALL_97_TAGS.md): 97 relatos cortos independientes, uno por tag; 30 base y 67 regionales.
- Corpus: 679 escritos, siete por tag; dos narraciones cortas por cada uno de los 97 tags.
- CI 46835260976: Área 2 build/typecheck y QA success; 1.024/1.024 pruebas; 679/679 completos.

## DATA-65 — segunda descripción original en los 97 tags
- [Ficha DATA-65](docs/DATA_65_SECOND_DESCRIPTION_ALL_97_TAGS.md): 97 descripciones independientes, una por tag.
- Corpus: 776 escritos, ocho por tag; dos narraciones cortas y dos descripciones por cada tag.
- CI 46836175508: Área 2 build/typecheck y QA success; 1.025/1.025 pruebas; 776/776 completos.

## DATA-66 — segunda carta original en los 97 tags
- [Ficha DATA-66](docs/DATA_66_SECOND_LETTER_ALL_97_TAGS.md): 97 cartas independientes, una por tag; 30 base y 67 regionales.
- Corpus actual: 873 escritos, nueve por tag; dos narraciones cortas, dos descripciones, dos diálogos y dos cartas por tag, además de una narración larga.
- El cuarto shard ya está publicado; el preparador 0.31.0 y la suite se actualizaron para cargar y validar los cuatro shards.
- CI 46837540784: Área 2 build/typecheck y QA success; suite 1.026/1.026; 873/873 documentos completos, 0 parciales, 201.338 unidades, 0 discrepancias de escritura/dirección; 194 cartas, dos por tag. El workflow global falló por el build independiente de Área 3.

## DATA-67 — tercer diálogo original en los 97 tags
- [Ficha DATA-67](docs/DATA_67_THIRD_DIALOGUE_ALL_97_TAGS.md): 97 escenas, una por tag, cuatro intervenciones; 30 base y 67 regionales.
- Corpus: 970 documentos, diez por tag; tres diálogos por cada uno de los 97 tags.
- Quinto shard publicado; runner 0.32.0 y suite ampliados para cinco shards.
- CI DATA-67 pendiente de confirmación. No iniciar interpretación.


## Continuidad DATA-70

- [DATA-70 — notas de campo originales para los 97 tags](docs/DATA_70_ORIGINAL_FIELD_NOTES_97_TAGS.md)


## Continuidad DATA-71

- [DATA-71 — segunda narración extensa original en los 97 tags](docs/DATA_71_SECOND_LONG_FORM_ALL_97_TAGS.md)


## Continuidad DATA-72

- [DATA-72 — entrada de diario original para los 97 tags](docs/DATA_72_ORIGINAL_DIARY_ENTRIES_97_TAGS.md)


## Continuidad DATA-73

- [DATA-73 — segunda entrada de diario original para los 97 tags](docs/DATA_73_SECOND_DIARY_ENTRIES_97_TAGS.md)


## Continuidad DATA-74

- [DATA-74 — tercera carta original para los 97 tags](docs/DATA_74_THIRD_LETTERS_97_TAGS.md)


## Continuidad DATA-75

- [DATA-75 — partes de incidencia originales para los 97 tags](docs/DATA_75_ORIGINAL_INCIDENT_REPORTS_97_TAGS.md)


## Continuidad DATA-76

- [DATA-76 — actas de reunión originales para los 97 tags](docs/DATA_76_ORIGINAL_MEETING_MINUTES_97_TAGS.md)

- [DATA-91 — ocho candidatos japoneses del residuo no reconocido](docs/DATA_91_JAPANESE_RESIDUAL_LEXICON_CANDIDATES.md): código 0.6.8; CI success, `ja` 3.193→2.943 desconocidos, tramos 1.056→1.045.

- [DATA-92 — suplemento de 97 diarios originales en 30 idiomas](docs/DATA_92_ORIGINAL_DIARY_SUPPLEMENT_30_LANGUAGES.md): 97/97 adquiridos completos; 0 discrepancias de escritura/dirección; CI success, Área 2 1.075/1.075 e integración 16/16. DAG real success [47005849456](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47005849456): 97/97 en siete lotes, 30 idiomas/97 tags, seis capas de adquisición completas con spans exactos; Área 2 1.078/1.078, Área 3 2.243/2.243 e integración 16/16.


## DATA-99 — memorias observacionales originales

- [DATA-99](docs/DATA_99_ORIGINAL_OBSERVATIONAL_MEMOIR_SUPPLEMENT_30_LANGUAGES.md): 97 memorias independientes de tres párrafos, una por tag; el preparador deduplica contra 2.619 escritos anteriores y exige adquisición íntegra.


## DATA-117 — calidad de corpus externo y cobertura exacta por tag

- [Ficha DATA-117](docs/DATA_117_EXTERNAL_CROSS_SOURCE_QUALITY.md): evita que una misma superficie aparezca a la vez en train y holdout desde fuentes distintas; el recibo ahora distingue idiomas base, tags regionales exactos y fallbacks.
- Las métricas son auxiliares y de preparación; no elevan gates de DATA-30, no infieren variantes y no habilitan interpretación.

- Receipt real Tatoeba CC0: [data117-tatoeba-cross-source-dedup-ci.json](reports/data117-tatoeba-cross-source-dedup-ci.json); workflow 47170587517 success, 86.941 superficies únicas tras excluir 11 duplicados normalizados, 20/97 tags representados.


## DATA-118 — recibos privados de PleIAs Common Corpus

- [Ficha DATA-118](docs/DATA_118_PLEIAS_COMMON_CORPUS_COVERAGE_AUDIT.md): incorpora recibos de preparación de Common Corpus al auditor 30/97 sin exponer textos/IDs, validar licencias por registro y medir tags regionales declarados.
- Sin recibo local, la fuente permanece en `awaiting-private-preparation-report`; no se contabiliza como importada.

## DATA-150 — inmutabilidad de informes de recepción humana
- [Ficha DATA-150](docs/DATA_150_IMMUTABLE_QUEUE_REPORTS.md): congela también colecciones y agregados anidados de la cola para impedir que un consumidor altere después de la auditoría particiones requeridas, progreso por tag/idioma, estados o gates. No autentica recepción ni abre gates.


## DATA-163 / DATA-164 / DATA-166 — primer recorrido privado PD/CC0 completado
- Política y permisos: [DATA-163](docs/DATA_163_OWNER_AUTHORIZED_PD_CC0_HUMAN_TEST_CORPUS.md). El staging conserva textos humanos PD/CC0 solo para prueba técnica privada; no es DATA-30 ni entrenamiento/producto/gold/runtime.
- Adquisición: [workflow 47303806665](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47303806665) SUCCESS. 1 texto tamil CC0, 90.253 puntos de código/unidades, 1 documento completo técnico, 33 advertencias, 0 omisiones; SHA-256 y evidencia CC0 verificados. `languageFit=mixed` requiere revisión nativa; no declarar calidad lingüística aprobada.
- El pipeline fija revisiones exactas de obra y contenido (`oldid=1960136` / `oldid=1960143`) y valida títulos, dominio, revisión, manifiesto y hash. El staging temporal se elimina al finalizar.
- [DATA-165 — candidatos y brechas 30 idiomas](docs/DATA_165_MULTILINGUAL_CLASSICS_CANDIDATE_COVERAGE_AND_GAPS.md): 97 registros agrupados en 27/30 familias base de una colección CC0 candidata; no son adquisiciones aprobadas. No descargar ni importar automáticamente.
- Gates mantienen `G-DATA-30=0/30`, `G-EXTRACT-30=0/30`; COMPRENSIÓN-30 bloqueada.


## DATA-167 — diagnóstico de QA por capa sin divulgar contenido
- La observación de superficie publica conteos agregados por capa y el auditor DATA-163 los incorpora sin copiar texto de advertencias. La regresión y adquisición privada [47304809493](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47304809493) terminó SUCCESS.
- En la obra tamil, las 33 advertencias se desglosan en superficie 7, grafemas 3, estructura 4, unidades 5, citas 4, números 4, puntuación 3, marcas índicas 3 y RTL 0. `languageFit=mixed` continúa pendiente de revisión lingüística.
- No añade corpus ni afecta G-DATA-30/G-EXTRACT-30; staging externo se elimina tras la prueba.


## DATA-168 — muestras privadas de prueba tamil + español; extracción larga pendiente
- Workflow combinado [47307014465](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47307014465) SUCCESS: pruebas, dos adquisiciones privadas, auditoría y limpieza del runner.
- Tamil: 90.253 puntos/unidades; 1 documento completo técnicamente; SHA-256 y CC0 verificados; languageFit=mixed.
- Español es: *Tomóchic* (1893), edición de 1911, transcripción CC0. Recibidos 398.336 bytes / 387.660 puntos de código; hash y derechos verificados; observados 250.000/387.660; 1 parcial, 1 omisión, 28 advertencias y languageFit=mixed. Conteos en el tramo: 197.342 latinos, 6 árabes, 1 hebreo y 52.651 comunes. OCR ruidoso; no gold, no nativo, no es-MX acreditado.
- Ambos textos solo existieron en staging privado temporal y se eliminaron; no hay contenido fuente en Git.
- Límite nuevo registrado: procesar libros mayores que 250.000 puntos por segmentos sin perder offsets ni continuidad; las dos pruebas no cambian G-DATA-30/G-EXTRACT-30 (siguen 0/30) ni desbloquean COMPRENSIÓN-30.


## DATA-169 — auditoría de libros largos por segmentos
- CI de adquisición y regresión: [47307579219](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47307579219) SUCCESS.
- El auditor divide textos mayores a 250.000 puntos en límites grapheme-safe con Intl.Segmenter y reconcilia conteos como un documento único.
- Tomóchic: texto completo 387.660 puntos/unidades, 2 tramos, 1 frontera, 1 documento completo técnico, 0 parciales, 0 omisiones; 54 advertencias; languageFit=mixed.
- Conteos de escritura: latino 305.652, árabe 7, hebreo 3, tailandés 1, comunes 81.997. Fuente OCR ruidosa, no gold ni revisión nativa.
- Muestra base es; no acredita es-MX ni modifica G-DATA-30/G-EXTRACT-30; COMPRENSIÓN-30 sigue bloqueada. Staging temporal eliminado.


## DATA-170 — cuatro adquisiciones privadas PD/CC0 ejecutadas
- Workflow [47308674943](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47308674943) SUCCESS: pruebas, adquisiciones tamil/español/inglés/francés, auditoría y limpieza.
- Tamil ta: 90.253 puntos, 1 completo, 33 advertencias, 0 omisiones; languageFit=mixed.
- Español es: 387.660 puntos, 1 completo (2 tramos, 1 frontera), 54 advertencias, 0 omisiones; languageFit=mixed.
- Inglés en: 169.137 puntos, 1 completo, 26 advertencias, 0 omisiones; languageFit=consistent.
- Francés fr: 198.439 puntos, 1 completo, 27 advertencias, 0 omisiones; languageFit=consistent.
- Derechos: revisión específica de obra, edición y transcripción CC0; idioma se contabiliza en los tags base ta/es/en/fr. es-MX, en-US y fr-FR no quedan acreditados como variantes del catálogo.
- Cada obra tuvo su propio workspace efímero, borrado al final. No hay corpus combinado persistente; no cambia G-DATA-30=0/30, G-EXTRACT-30=0/30 ni el bloqueo de COMPRENSIÓN-30.

## DATA-30 — corrección del control de dependencias de desarrollo

- CI #47457882853 identificó una aserción desactualizada: package.json usa hyparquet 1.34.1 como herramienta de desarrollo para inspección Parquet acotada.
- Se mantiene cero dependencias runtime/optional/peer; la prueba ahora permite solo hyparquet 1.34.1 y TypeScript en devDependencies.
- Test corregido en commit bea5529662f323c21b10bacbed259d9e4e5ffe65; CI pendiente.
- Bitácora: BITACORA_DE_DESARROLLO.md.
### DATA-30 — CI de dependencias y suite aprobadas

- Área 2→3 #47459014560: SUCCESS; build Área 2, suite completa Área 2 y controles permitidos aprobados.
- La prueba de política permite hyparquet 1.34.1 solo en devDependencies y mantiene cero dependencias runtime/optional/peer. Adquisición/exportación de corpus permaneció skipped.
- Detalle en BITACORA_DE_DESARROLLO.md.

## DATA-184 — preflight de escritura fuente para los 30 idiomas

- [Ficha DATA-184](docs/DATA_184_MULTISCRIPT_SOURCE_SCRIPT_PREFLIGHT_30_LANGUAGES.md): sustituye el filtro latino único del adaptador privado por perfiles explícitos de escritura para 30 códigos base; japonés combina Han/kana y coreano exige Hangul.
- El preflight requiere `max(100, 1 %)` de puntos de código de escritura esperada y solo aporta evidencia de escritura, no validación de idioma nativo o variante regional.
- Pruebas sintéticas añadidas para los 30 idiomas y controles negativos. No se adquirieron textos nuevos ni cambian DATA-30/gates.
- Rama: `data30/area2-multiscript-source-script-guard`; CI pendiente.

## DATA-185 — adquisición licenciada para desarrollo real (rama/CI pendiente)

- [Ficha DATA-185](docs/DATA_185_AUTHORIZED_DEVELOPMENT_CORPUS_ACQUISITION.md): flujo separado del test-only DATA-163, bajo DATA-159 y política raíz `OWNER-LINGUISTIC-MATERIALS-DEVELOPMENT-2026-12-04`.
- Catálogo cerrado de cinco obras PD/CC0 revisadas por capa y fijadas a commit: base `es/en/fr/pt/it`. Solo ámbito `internal-component-development`; training/runtime/product/gold/redistribution están en false.
- Adquisidor/auditor: `scripts/acquire-authorized-development-corpus.mjs`; catálogo `data/development-corpus/verified-development-source-catalog.json`; pruebas `tests/authorized-development-corpus.test.mjs`; comandos `acquire:authorized-development-corpus` y `audit:authorized-development-corpus`.
- Workspace local `2/.private-development-corpus/` está ignorado por Git. CI PR usa fixtures sintéticos; push a main ejecutará adquisición real en runner temporal y eliminará los textos tras publicar solo métricas agregadas.
- Cobertura actual autorizada por catálogo: 5/30 idiomas base, 5/97 tags base; no inferir locales regionales. DATA-163 sigue test-only.
- Adaptadores Tatoeba/Common Voice/Common Corpus/Wikisource legacy siguen bloqueados hasta revisión/migración específica. No se abrió ningún gate por este lote.
- DATA-184 ya está integrado en main por PR #352; CI Área 2→3 #47472353314 y transversal #47472353403 SUCCESS.
- Rama DATA-185: `data30/area2-data185-authorized-development-acquisition`; CI pendiente. Próximos pasos: validar adquisición real, revisar resultados lingüísticos y ampliar catálogo por idioma.

## DATA-185 — primera adquisición real

- La adquisición real [#47476795846](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47476795846) terminó success: cinco documentos descargados y auditados desde el commit fijado, Área 2 completa, 1.266.629 code points, 186 warnings, 0 omissions, todos complete/SHA-256 verificados.
- Ajuste del observador: en/fr/pt consistent; es/it mixed (revisión pendiente). El texto fuente se borró del runner; no quedó persistido ni versionado.
- Cobertura real del lote de desarrollo: 5/30 idiomas base y 5/97 tags base; no se infieren variantes regionales ni se abren gates.
- DATA-186 instrumenta el informe con componentes de escritura/dirección y firmas de escrituras mixtas, sin excerpts; siguiente paso: ejecutar el lote de nuevo y revisar mixed es/it.

## DATA-186 — diagnóstico privacy-safe de escritura y dirección

- [Ficha DATA-186](docs/DATA_186_PRIVACY_SAFE_SOURCE_FIT_DIAGNOSTICS.md): el adaptador informa por separado scriptFit/directionFit, escrituras inesperadas por chunk y unidades ortográficas de escritura mixta, sin texto ni excerpts.
- Segunda adquisición real [#47477182958](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47477182958): success. es: árabe/hebreo inesperados y dirección mixta; it: griego/cirílico inesperados y dirección LTR; 0 unidades léxicas mezcladas en ambos. en/fr/pt consistent.
- Próximo paso: cotejo documental de Tomóchic (1911) e I Canti (1920); no autocorregir escrituras inesperadas.

## DATA-186 — cola de revisión manual

- Cola estructurada: `data/development-corpus/source-fit-review-queue.json` (Tomóchic e I Canti). Incluye líneas upstream y conteos, sin texto/excerpts; cambios automáticos y promoción de gates deshabilitados.
- Próximo: verificar glifos árabe/hebreo de Tomóchic contra escaneo de 1911 y griego/cirílico de I Canti contra edición 1920.


### DATA-199 — fuente rumana RoDraCor
- Ficha: `docs/DATA_199_RODRACOR_ROMANIAN_FARMAZONUL_1840.md`.
- Run #47507857600: adquisición real exitosa y entrada en el perfil combinado tras ajuste consistente en `ro`.
- Permisos separados: original/edición PD en Brasil; fuente digital CC-BY-3.0 con atribución; markup TEI RoDraCor CC0. Tag base `ro` solamente.
- Perfil combinado actualizado: cinco idiomas base elegibles (da/en/fr/pt/ro), dos fuentes mixtas excluidas; SHA-256 `7058e87b25ca6ffea01a8568cc5af1f9add961676116555f6199038e2e7f8dcd`.


### DATA-200 — evaluación interna 80/20
- Comando: `npm --prefix 2 run evaluate:combined-authorized-development-holdout -- --workspace=...`.
- Entrena temporalmente en prefijos de cada misma obra y puntúa sufijos; holdout no independiente de obra/autor, no gold ni validación nativa.
- Sufijos largos se evalúan por bloques Unicode; el reporte no contiene texto y los workspaces temporales se eliminan.

### DATA-201 — fuente candidata indonesio
- Objetivo en catálogo de proyecto: `id` / `id-ID`; código bibliográfico `ind` no sustituye al código base esperado.
- `Azab dan Sengsara` 1920/1921 aún no adquirido: reimpresión 2011 bloqueada por reserva editorial; falta scan original o transcripción independiente abierta verificable.


### DATA-202 — candidato Indonesian Kan Po
- Gaceta oficial del Gunseikanbu (1942–1945), catálogo identifica texto Indonesian `ind`, objetivo DATA-30 `id`/ `id-ID`.
- Scan disponible: Commons 640 pages, PD-scan/PDM; catalogado como reimpresión de Ryukei Shyosha de 1989; no admitido hasta verificar facsímil y material editorial.
- Ficha: `docs/DATA_202_KAN_PO_INDONESIAN_GOVERNMENT_GAZETTE_SOURCE_REVIEW.md`.

### DATA-200 — resultado real
- Run #47509345265 success; 1.320/1.320 suite; holdout 80/20 same-work 5/5 top-1, 201.936 puntos, 0 exclusiones. No es generalización independiente.


### DATA-203 — Pandji Poestaka (Indonesian) — BLOQUEADO
- Número 25-04-1942, escaneo Leiden/Commons 43 páginas; Commons declara PD corporativo en Indonesia.
- Página Wikisource 36 acredita traducción de Conan Doyle por N. St. Iskandar (1893–1975). Derechos individuales de la traducción no resueltos; no se ingiere ni entrena el número completo.
- Ficha: `docs/DATA_203_PANDJI_POESTAKA_TRANSLATION_RIGHTS_REVIEW.md`.


### DATA-203 — corrección de plazo para traducciones
- Ley indonesia 28/2014 Art. 59(1)(g): traducciones/transformaciones, 50 años desde primera publicación; Art. 58(3): obras en titularidad/tenencia de entidad jurídica, 50 años; Art. 61(2): cada volumen periódico puede ser obra separada.
- N. St. Iskandar (1893–1975) tradujo una obra de Conan Doyle en el número del 25-04-1942; la fecha de fallecimiento no basta para aplicar vida+70 a la traducción.
- Convenio de Berna Art. 7(8) y Brasil Lei 9.610/1998 Art. 2 requieren confirmar la comparación de plazos. El número completo permanece fuera del corpus hasta revisión de la primera publicación, titularidad y contribuciones individuales.
