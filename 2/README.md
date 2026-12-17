> **PAPEL EN COMPRENSIÓN-30:** DATA-30 es el productor de evidencia y estructura narrativa upstream para la interpretación global de Área 3. Debe aportar identidades candidatas, participantes, acciones, eventos, relaciones y tiempo con procedencia e incertidumbre; Área 3 desarrolla conocimiento por personaje, diálogo contextual, causalidad, contradicciones, consecuencias y coherencia multidocumento. Véase [objetivo funcional obligatorio COMPRENSIÓN-30](../3/OBJETIVO_FUNCIONAL_COMPRENSION_30.md). No confundir disponibilidad de datos ni conteo de documentos con comprensión validada.

[política vinculante de desarrollo paralelo](../DESARROLLO_PARALELO_3_AREAS.md) · Las tres áreas trabajan simultáneamente; los gates no bloquean trabajo independiente.

> **REGLA MAESTRA VIGENTE — 2026-12-04:** las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) se desarrollan simultáneamente. Esta área no espera el cierre de RUNTIME-30 para iniciar/continuar DATA-30, y el gate DATA-30 no puede ordenar a Área 3 que detenga su desarrollo independiente. El orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 rige integración y aceptación dependiente, no el inicio del trabajo. Los gates solo limitan aceptación e integración que requiera esa entrada. Cualquier mandato histórico que diga “solo después de la puerta RUNTIME-30” o “primero DATA-30 y después comprensión” queda sustituido como regla de inicio. Política completa: [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md).

---

> **REGLA TRANSVERSAL VIGENTE — 2026-12-04:** las carpetas 1 (RUNTIME-30), 2 (DATA-30) y 3 (COMPRENSIÓN-30) trabajan simultáneamente. Ninguna espera el cierre de otra para desarrollar componentes, pruebas, datos, análisis o documentación independientes. Los gates son criterios separados de aceptación; las dependencias técnicas solo condicionan la integración que realmente las necesita. Los registros históricos de este documento no reactivan reglas secuenciales. Autoridad: [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).

> **AUTORIZACIÓN TRANSVERSAL VIGENTE — 2026-12-06:** DATA-30, RUNTIME-30 y COMPRENSIÓN-30 pueden utilizar textos y corpus externos para desarrollar componentes propios, incluyendo adquisición, preparación, procesamiento, entrenamiento/ajuste, calibración, pruebas, regresión y evaluación, siempre que los derechos y términos de cada fuente/release cubran la operación. No rige una prohibición general «reference-only» ni «test-only». Las allowlists específicas de pipelines RUNTIME-30 y los bloqueos source-specific conservan únicamente su alcance concreto. Las declaraciones posteriores fechadas que aún citen OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03 son snapshots históricos supersedidos como política general; no son instrucciones vigentes. Autoridad: [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md) y [DATA-159](docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md).

# Carpeta 2 — Adquisición y preparación de escritos en 30 idiomas

**Prioridad DATA-30:** desarrollar en paralelo con RUNTIME-30 y COMPRENSIÓN-30. El propietario autorizó mediante `OWNER-LICENSED-EXTERNAL-DATA-2026-12-04` adquirir, procesar y utilizar corpus externos para desarrollo, entrenamiento y evaluación cuando los derechos de cada obra, edición, transcripción, release y anotación cubran la operación concreta. Aplicar [DATA-159](docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md) y el registro [external-training-sources/registry.json](data/external-training-sources/registry.json). Hoy: Common Voice v27 solo texto CC0 con manifiesto exacto por locale; Wikisource con revisión por obra/jurisdicción y pin de revisión/transcripción; PleIAs full-text sigue bloqueado por límite técnico de row-group; los antiguos artefactos/imports Tatoeba no se reutilizan. Los corpus externos se mantienen separados: no cuentan como escritos propios ni cobertura de los 194 slots DATA-30, no son gold y no entran automáticamente al producto. Los 29 registros históricos de Área 3 siguen en cuarentena. Regla vinculante: [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md), [AGENTS.md](../AGENTS.md) y [desarrollo paralelo](../DESARROLLO_PARALELO_3_AREAS.md).

## Punto de entrada

- [Índice operativo](INDICE_OPERATIVO.md)
- [Mandato de trabajo](INSTRUCCIONES_IA.md)
- [Plan y criterios de aceptación](PLAN_DE_TRABAJO.md)
- [DATA-159 — autorización y trazabilidad de materiales externos licenciados](docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md)
- [DATA-178 — procedimiento de adquisición y preparación en seis pasos](docs/DATA_178_DATA30_SIX_STEP_ACQUISITION_RUNBOOK.md)
- [DATA-179 — declaración de autoría humana e intake v2](docs/DATA_179_HUMAN_AUTHORSHIP_DECLARATION_INTAKE_V2.md)
- [DATA-180 — firma de autoría Ed25519 y registro de confianza](docs/DATA_180_ED25519_CREATOR_ATTESTATION_AND_TRUST_STORE.md)
- [DATA-182 — pin de revisión y licencia en adquisición Wikisource](docs/DATA_182_WIKISOURCE_REVIEWED_REVISION_PINNING.md)
- [DATA-194 — entrenamiento Wikisource con el optimizador neuronal nativo de DATA-30](docs/DATA_194_NATIVE_WIKISOURCE_SUBWORD_TRAINING.md)
- [DATA-30 — perfiles reproducibles de entrenamiento BPE](docs/DATA_194_NATIVE_WIKISOURCE_SUBWORD_TRAINING.md#perfil-reproducible-del-entrenamiento-bpe-nativo-17-12-2026)
- [DATA-195 — cuarentena por registro en MOT v1.11 sin perder artículos válidos](docs/DATA_195_MOT_RECORD_LEVEL_QUARANTINE.md)
- [DATA-196 — consumo de MOT v1.11 en los optimizadores BPE nativos](docs/DATA_196_MOT_V111_NATIVE_BPE_TRAINING.md)
- [Corrección MOT — deduplicación con ámbito de idioma base](docs/DATA_196_MOT_V111_NATIVE_BPE_TRAINING.md#deduplicación-con-ámbito-de-idioma-base-17-12-2026)
- [DATA-183 — inspección Parquet y adquisición por rangos acotados de PleIAs](docs/DATA_183_PLEIAS_COMMON_CORPUS_SOURCE_SPECIFIC_INTAKE.md)
- [DATA-57: cinco géneros base y cuatro regionales](docs/DATA_57_FOUR_GENRES_ALL_97_TAGS.md)
- [DATA-58: narración extendida en 30 idiomas](docs/DATA_58_LONG_FORM_WRITINGS_30_LANGUAGES.md)
- [DATA-59: narración extendida en los 97 tags](docs/DATA_59_LONG_FORM_WRITINGS_ALL_97_TAGS.md)
- [DATA-60: tres párrafos medidos en las 97 narraciones largas](docs/DATA_60_LONG_FORM_DEPTH_97_TAGS.md)
- [DATA-61: segundo diálogo original para los 97 tags](docs/DATA_61_SECOND_DIALOGUE_97_TAGS.md)
- [DATA-62: presupuesto reducido y cola UTF-16 en las 97 variantes](docs/DATA_62_BUDGET_TAIL_97_VARIANTS.md)
- [DATA-63: seis presupuestos independientes por capa en los 97 tags](docs/DATA_63_INDEPENDENT_LAYER_BUDGETS_97_TAGS.md)
- [DATA-64: segunda narración corta original en los 97 tags](docs/DATA_64_SECOND_SHORT_PROSE_ALL_97_TAGS.md)
- [DATA-65: segunda descripción original en los 97 tags](docs/DATA_65_SECOND_DESCRIPTION_ALL_97_TAGS.md)
- [DATA-66: segunda carta original en los 97 tags](docs/DATA_66_SECOND_LETTER_ALL_97_TAGS.md)
- [DATA-67: tercer diálogo original en los 97 tags](docs/DATA_67_THIRD_DIALOGUE_ALL_97_TAGS.md)
- [DATA-68: tercera narración corta original en los 97 tags](docs/DATA_68_THIRD_SHORT_PROSE_ALL_97_TAGS.md)
- [DATA-69: tercera descripción original en los 97 tags](docs/DATA_69_THIRD_DESCRIPTION_ALL_97_TAGS.md)
- [DATA-70: nota de campo original en los 97 tags](docs/DATA_70_ORIGINAL_FIELD_NOTES_97_TAGS.md)
- [DATA-71: segunda narración extensa original en los 97 tags](docs/DATA_71_SECOND_LONG_FORM_ALL_97_TAGS.md)
- [DATA-72: entrada de diario original para los 97 tags](docs/DATA_72_ORIGINAL_DIARY_ENTRIES_97_TAGS.md)
- [DATA-73: segunda entrada de diario original para los 97 tags](docs/DATA_73_SECOND_DIARY_ENTRIES_97_TAGS.md)
- [DATA-74: tercera carta original para los 97 tags](docs/DATA_74_THIRD_LETTERS_97_TAGS.md)
- [DATA-75: partes de incidencia originales para los 97 tags](docs/DATA_75_ORIGINAL_INCIDENT_REPORTS_97_TAGS.md)
- [DATA-76: actas de reunión originales para los 97 tags](docs/DATA_76_ORIGINAL_MEETING_MINUTES_97_TAGS.md)
- [Matriz de cobertura](docs/MATRIZ_COBERTURA_30_IDIOMAS.md)
- [Corpus y ejecución](data/original-written-corpus-30/README.md)
- [DATA-88 — candidatos léxicos tailandeses derivados del corpus propio](docs/DATA_88_THAI_PROVISIONAL_LEXICON_CANDIDATES.md)
- [DATA-89 — lote chino de 35 candidatos léxicos provisionales](docs/DATA_89_CHINESE_PROVISIONAL_LEXICON_CANDIDATES.md)
- [DATA-90 — doce candidatos chinos del residuo no reconocido](docs/DATA_90_CHINESE_RESIDUAL_LEXICON_CANDIDATES.md)
- [DATA-91 — ocho candidatos japoneses del residuo no reconocido](docs/DATA_91_JAPANESE_RESIDUAL_LEXICON_CANDIDATES.md)
- [DATA-92 — suplemento de 97 diarios originales en 30 idiomas](docs/DATA_92_ORIGINAL_DIARY_SUPPLEMENT_30_LANGUAGES.md)
- [DATA-98 — 97 entrevistas originales en 30 idiomas](docs/DATA_98_ORIGINAL_INTERVIEW_SUPPLEMENT_30_LANGUAGES.md)
- [DATA-99 — 97 memorias observacionales originales en 30 idiomas](docs/DATA_99_ORIGINAL_OBSERVATIONAL_MEMOIR_SUPPLEMENT_30_LANGUAGES.md)
- [DATA-100 — 30 relatos originales, uno por idioma base](docs/DATA_100_ORIGINAL_WRITTEN_BASE_SUPPLEMENT_30_LANGUAGES.md)
- [DATA-103 — 30 escritos originales base](docs/DATA_103_ORIGINAL_FIELD_INVESTIGATION_SUPPLEMENT_30_LANGUAGES.md)
- [DATA-104 — 67 escritos originales regionales](docs/DATA_104_ORIGINAL_REGIONAL_FIELD_WRITINGS_67.md)
- [DATA-105 — 97 relatos originales de historia oral](docs/DATA_105_ORIGINAL_ORAL_HISTORY_SUPPLEMENT_30_LANGUAGES.md)
- [DATA-112 — métricas de adquisición por cada tag](docs/DATA_112_PER_TAG_ACQUISITION_METRICS.md)
- [DATA-113 — diagnóstico ortográfico regional y residuos CJK por tag](docs/DATA_113_VARIANT_AND_CJK_TAG_DIAGNOSTICS.md)
- [DATA-114 — cola de revisión CJK por tag](docs/DATA_114_CJK_REVIEW_EVIDENCE_BY_VARIANT_TAG.md)
- [DATA-114 — cola de revisión CJK por tag regional](docs/DATA_114_CJK_REVIEW_EVIDENCE_BY_VARIANT_TAG.md)

- [DATA-125: distribución de familias y géneros por idioma/tag](docs/DATA_125_PER_TAG_GENRE_COVERAGE.md)
- [DATA-126/127: evidencia Common Voice v27 y candidatos excluidos](docs/DATA_126_COMMON_VOICE_27_RELEASE_AVAILABILITY.md)
- [DATA-128: snapshot CI de adquisición DATA-30 por idioma](docs/DATA_128_DATA30_ACQUISITION_CI_SNAPSHOT_2026-12-03.md)
- [DATA-129: desglose CI DATA-30 de los 97 tags](docs/DATA_128_DATA30_ACQUISITION_CI_SNAPSHOT_2026-12-03.md#data-129--desglose-completo-por-los-97-tags)
- [DATA-130: matriz de cobertura de fuentes por idioma y tag](docs/DATA_130_EXTERNAL_SOURCE_COVERAGE_MATRIX_30_97.md)
- [DATA-160: priorización de la cola de revisión CJK por evidencia](docs/DATA_160_CJK_REVIEW_QUEUE_EVIDENCE_PRIORITY.md)
- [DATA-161: conservación de particiones y evidencia CJK por tag](docs/DATA_161_CJK_TAG_PARTITION_CONSERVATION.md)
- [DATA-162: catálogo de fuentes de referencia para los 30 idiomas](docs/DATA_162_REFERENCE_SOURCE_CATALOG_30_LANGUAGES.md)
- [DATA-132: candidato mC4 en hold por derechos y privacidad](docs/DATA_132_MC4_CANDIDATE_HOLD_RIGHTS_REVIEW.md)
- [DATA-128: informe JSON agregado de adquisición](reports/data30-acquisition-ci-2026-12-03.json)

## Ejecución nativa DATA-30 con presupuesto ampliado (17-12-2026)

Se añade el modo explícito `npm run train:wikisource-native:full` para ejecutar el pipeline nativo BPE multifuente con un perfil de mayor presupuesto, sin activar implícitamente MOT ni modificar el modo conservador por defecto. El perfil fija 48.000 muestras máximas, 3 épocas, 64 muestras por documento y cuotas de 1.600 por locale e idioma, vocabulario BPE de 4.096 tokens, 256 operaciones de merge y hasta 192 documentos por idioma para ajustar el tokenizer; conserva tokenizer, balanceo de familias, checkpointing, huella del perfil y evaluación held-out propios. El identificador `wikisource-native-full-v1` mantiene los checkpoints separados de los experimentos MOT y del perfil predeterminado.

El modo full-budget no habilita por sí mismo MOT v1.11: sólo `--with-mot-v111` o `DATA30_ENABLE_MOT_V111_TRAINING=1` solicita esa fuente opcional. Así se evita descargar/validar MOT cuando el operador sólo quiere el experimento ampliado de Wikisource/Tatoeba.

El comando es una capacidad implementada, no evidencia de una ejecución ya realizada. La evidencia de aprendizaje sólo se registra después de ejecutar el comando, comprobar consumo positivo por ambos optimizadores y comparar informes pareados sobre el mismo held-out y perfil.

```bash
npm run train:wikisource-native:full
```


## DATA-30 — recibo reconciliado de consumo del optimizador (17-12-2026)

Los informes del motor neuronal nativo registran ahora el número de muestras ejecutadas por optimizador y exigen reconciliarlo con contadores por fuente, idioma base y locale exacto (baseLanguage/variantTag). La validación rechaza recibos con fuentes o etiquetas ajenas al catálogo, contadores no positivos, idiomas/variantes ausentes o sumas que no coincidan con el total de muestras consumidas. MLP y Transformer deben aportar sus propios recibos; los tests comprueban 30 idiomas y 97 locales exactos. Esta evidencia distingue el material efectivamente seleccionado por el optimizador del corpus meramente preparado o disponible.

La primera CI de esta ampliación detectó que el auditor comparaba locales con etiquetas sin el prefijo del idioma base (en frente a en/en). Se corrigió la identidad esperada y se añadió una aserción de regresión sobre las claves exactas. La compilación y auditorías previas pasaron; la nueva suite de Área 2 y las integraciones disparadas para el commit de corrección están pendientes. No se declara entrenamiento full-budget ejecutado ni comprensión demostrada por esta modificación.

## DATA-114 — cola de revisión CJK por tag integrada

DATA-114 está integrado en `main` mediante PR #113 (`be26e85`). La minería y la cola conservan evidencia train/holdout por los 13 tags CJK y concilian 415 documentos. Con umbrales aplicados por tag hay 16 evidencias n-grama y 21 ICU whole-word; al agrupar por idioma base aparecían 43 y 179, respectivamente. La diferencia identifica candidatos cuya recurrencia depende de mezclar variantes.

CI Área 2→3 #47160757751 y transversal #47160757639: ambos `success`; integraciones 16/16 y 23/23. Informe agregado: `reports/data114-cjk-candidate-review-by-tag-ci.json`. No hay inserción automática al léxico; los candidatos esperan revisión lingüística competente.

## DATA-113 — diagnóstico regional y CJK por tag integrado

DATA-113 está integrado en `main` mediante PR #111 (`b92484b9c6e6f4e5f48a9c8ff2c82fe047d592b5`). Auditoría real: 2.989/2.989 documentos completos, 97 tags conciliados; 248 documentos con reglas regionales específicas, 2.741 con reglas del idioma base. La evaluación registró 243 consistentes, 5 no verificables y 1.772 tags-documentos regionales sin perfil propio, sin mismatch. CJK: 13 tags/415 documentos y 46.124 residuos medidos por tag. CI Área 2→3 #47156935344 y transversal #47156935560, ambos `success`.

Informe agregado sin texto fuente ni IDs: `reports/data113-variant-and-cjk-by-tag-ci.json`. Los residuos y las reglas regionales limitadas no certifican calidad nativa ni morfología; no hay inserción automática de léxico.

## DATA-112 — auditoría de adquisición por tag integrada

DATA-112 está integrado en `main` mediante PR #110 (`747cbfa`). El auditor publica una fila para cada uno de los 97 tags, con estados completos/parciales, métricas de texto y discrepancias de escritura/dirección. CI: Área 2→3 #47152544617 y transversal #47152544658, ambos `success`. La prueba utiliza una fixture controlada; queda ejecutar el auditor global sobre el inventario para generar el desglose real por tag.

## Estado operativo — adquisición de 30 idiomas y brechas abiertas (3 de diciembre de 2026)

DATA-105 ya se encuentra integrado en main: 97/97 escritos completos por `acquireSourceText` (30 idiomas base + 67 variantes), 0 parciales, 0 discrepancias de escritura/dirección y deduplicación frente a 2.862 documentos previos. La adquisición registró 55.740 puntos de código, 53.271 grafemas, 18.228 unidades y 2.274 grafemas no resueltos (zh 1.366, ja 340, th 568). No demuestra revisión nativa, calidad semántica ni condición gold.

La verificación de DATA-109 sobre el main actual (commit `434175ff5f34f6bd43c40068c9cb45251dacbd9e`) confirmó 2.989/2.989 escritos procesados completos, cobertura de 30 idiomas/97 tags, 0 parciales y 0 discrepancias. Totales: 973.074 puntos de código, 930.195 grafemas, 329.996 unidades y 46.124 grafemas no resueltos. El minero CJK v5 procesó 415 documentos con 337 train/78 holdout y 43 candidatos n-grama + 179 palabras completas ICU en canales separados. CI [47128926440](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47128926440) y [47128926472](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47128926472) success.

La prueba inicial #47051966096 terminó `failure` en la suite general de Área 2 por una expectativa CJK antigua (399 documentos). El rerun #47052287520, la integración transversal #47052287547 y la confirmación #47052547768/#47052547685 terminaron `success`. La última integración de main comprobada en esta serie fue #47057301468 sobre el commit `7366e12e0cae8458fc7c47c9c2398c330aae7094`; no extrapolarla a commits posteriores.

**Frentes que siguen abiertos:**
- Minería CJK: CI confirmado sobre 415 documentos (zh 283, ja 66, th 66): 43 candidatos n-grama y 179 palabras completas ICU por canales separados, con holdout documental y sin inserción automática. Véase `reports/data109-cjk-whole-word-mining-ci.json`.
- Common Voice v27: la captura histórica del catálogo cubría 27/30 idiomas base. El permiso transversal no sustituye las condiciones del release: para este recurso, utilizar únicamente el texto/transcripciones que el manifiesto exacto por locale identifique como CC0 y cuya procedencia y términos estén verificados; no descargar ni procesar audio/datos personales ni asumir que todo el paquete comparte esa licencia. Los comandos heredados DATA-78/126/127 no se reactivan sin adaptar sus guardas y manifiestos.
- Tatoeba CC0: 86.952 registros y cinco perfiles fueron cifras de una ejecución anterior. **Resultado histórico/no reutilizable:** no usar esos archivos, registros ni perfiles; no se consideran recursos propios, material de producto ni permiso para repetir descargas o entrenamiento.
- PR #97 (DATA-106) y PR #94 (intake externo) siguen siendo propuestas separadas; no contar sus datos como integrados en main hasta que se fusionen.

## DATA-106 — lote real en PR #97, todavía no integrado (3 de diciembre de 2026)

En la rama `area2/data106-cjk-and-commonvoice-intake` hay 97 registros originales de paisaje sonoro comunitario: 30 tags base + 67 regionales, tres párrafos cada uno. Inspección directa del JSONL: 97 filas, 97 tags/IDs de documento/IDs fuente/textos únicos y 46.337 puntos de código.

- **Adquisición:** #47055885876 success sobre `daac5b54ccce7ed3b0751f3cfcab4cd4f21eef95`: 97/97 completos, 0 parciales, 0 discrepancias de escritura/dirección, deduplicación frente a 2.959 documentos; Área 2 1.117/1.117, Área 3 2.303/2.303 e integración 2→3 16/16. Integración transversal #47055885927 success en el mismo SHA.
- **Revisión posterior de PR #97:** Área 2→3 #47056386936 success; transversal #47056386920 failure únicamente en el paso de suite independiente de Área 1. En el mismo job, build de Áreas 1/2/3, suite Área 2, auditoría QA, suite Área 3 e integración 2→3 pasaron. PR #97 sigue abierta y no fusionada.
- **Señales DATA-106:** 46.337 puntos de código, 44.254 grafemas, 14.854 unidades y 2.011 grafemas no resueltos (zh 1.214, ja 244, th 553). Son métricas de adquisición/segmentación, no comprensión semántica ni naturalidad dialectal.
- **Common Voice v27 — registro histórico de catálogo:** las notas de versiones anteriores describen campos y filtros. Para cualquier uso actual, aplicar la regla del frente Common Voice indicada arriba: solo texto/transcripciones CC0 con manifiesto y locale exactos, sin audio ni datos personales, y con términos del release verificados. No ejecutar comandos heredados sin controles adaptados. Fuentes de referencia: https://commonvoice.mozilla.org/en/datasets y https://common-voice.github.io/common-voice-docs/en/datasets/.
- **CJK v3:** la PR propone ampliar la minería con partición documental y sin auto-inserción léxica. No reemplazar el estado de DATA-105 integrado en `main` hasta fusionar la PR #97 y validar su HEAD completo.

DATA-106 es trabajo real medido en una rama paralela, pero no se cuenta dentro del inventario integrado de `main` hasta la fusión. No modificar la rama de PR #97 ni duplicar sus textos desde esta línea de trabajo.

---

## Estado DATA-30

Cada tag tiene catorce escritos literarios (tres narraciones cortas, tres descripciones, tres cartas, dos narraciones extensas, una nota de campo y dos entradas de diario), tres diálogos, un parte de incidencia y un acta de reunión originales, compuestos directamente en su idioma o variante declarada: veinte documentos por tag tras DATA-77.

Comando: `npm --prefix 2 run prepare:written-corpus-30`.

El corpus DATA-30 descrito en este corte es contenido original del proyecto creado con asistencia de IA; no es escritura humana ni gold. La antigua política `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` fue supersedida el 2026-12-06: los materiales externos pueden utilizarse para desarrollo real bajo DATA-159 y PROJECT_PERMISSIONS, sujetos a derechos por fuente/release. No confundirlos con originales humanos propios ni sumarlos a esos slots. Los lotes históricos que siguen en cuarentena requieren liberación individual; esa cuarentena no se extiende a toda nueva fuente externa admitida.

## Historial de entregas y métricas anteriores

Los siguientes apartados son registros históricos de entregas DATA-92 y anteriores, no una descripción del siguiente bloqueo vigente. **DATA-92 validado por CI:** 97 diarios nuevos, uno por cada tag (30 idiomas; 30 base + 67 regionales), separados del inventario principal. 97/97 completos, 0 parciales; 25.832 puntos de código, 24.649 grafemas, 8.809 unidades, 1.012 desconocidos (41,06/1.000), 193 tramos; 0 discrepancias de escritura/dirección. Área 2 1.075/1.075, Área 3 2.243/2.243 e integración 16/16; runs [47004086765](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47004086765) y [47004086873](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47004086873). El DATA-30 principal se mantiene en 1.940. Además, DAG real [47005849456](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47005849456) y workflow conjunto [47005849381](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47005849381), success: Área 2 1.078/1.078, Área 3 2.243/2.243, integración 16/16. Los 97 textos pasan en siete lotes, 30 idiomas/97 tags, con perfil, grafemas, estructura, unidades, citas, números, puntuación y spans exactos, reconstrucción completa y cero mismatch. RUNTIME-30/G-EXTRACT-30 siguen separados. [Ficha DATA-92](docs/DATA_92_ORIGINAL_DIARY_SUPPLEMENT_30_LANGUAGES.md).

**DATA-91 validado:** ocho candidatos japoneses añadidos. `ja` bajó de 3.193 a 2.943 grafemas desconocidos (−250; 646,88→596,23/1.000); tramos 1.056→1.045. CI [47003171217](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47003171217) y [47003171281](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47003171281): Área 2 1.073/1.073, Área 3 2.243/2.243, integración 16/16.

**DATA-90 validado por CI:** doce candidatos chinos añadidos a secuencias residuales. `zh` bajó de 13.486 a 13.138 grafemas desconocidos (−348; 722,84→704,19/1.000); tramos 2.591→2.639. CI [47002939018](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47002939018): Área 2 1.070/1.070, Área 3 2.243/2.243, integración 16/16. DATA-91 añade ocho candidatos japoneses; CI aún pendiente.

**DATA-88 validado por CI:** cinco candidatos léxicos tailandeses incorporados en `source-text-units.ts` 0.6.5 a partir de 40 escritos propios `th`/`th-TH` (32 train / 8 holdout). Los 1.940 escritos se procesaron completos, sin parciales. En `th`, grafemas desconocidos 6.177→5.753 (−424; 819,99→763,71/1.000); tramos 622→664. Área 2 1.064/1.064, Área 3 2.243/2.243 e integración 16/16; runs [47001626089](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001626089) y [47001626254](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001626254). Consulta [la ficha DATA-88](docs/DATA_88_THAI_PROVISIONAL_LEXICON_CANDIDATES.md).

**DATA-30 / DATA-88 — estado medido en HEAD `cb19b96b41fe49937a6f382affee68817b8e520f`.** Corpus con 1.940 escritos originales (600 base + 1.340 regionales), veinte por tag, 30 idiomas y 97 tags. Adquisición integrada: 1.940/1.940 completos, 0 parciales; 539.444 puntos de código, 516.411 grafemas, 184.148 unidades. Quedan 21.834 grafemas desconocidos (42,28/1.000) y 4.348 tramos sin resolver. Los residuos léxicos medidos se concentran en `zh` 15.252, `th` 5.753 y `ja` 3.193 grafemas. Los ceros de otros idiomas reflejan unidades por espacios, no validación léxica completa. Área 2→3 [47001626089](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001626089) y cross-area [47001626254](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001626254), ambos success.

CI DATA-69 #46842821685 (commit `b499aa1bfab68cac4936ff9717db1fc7bf113789`) confirmó typecheck/build independiente de Carpeta 2, suite de Carpeta 2 y auditoría QA 30/97 en success. La suite registró 1.029/1.029 pruebas aprobadas, 0 fallos. El observador procesó 1.164/1.164 documentos completos, 0 parciales, 246.838 unidades de texto, 1.164 textos únicos y 0 discrepancias de escritura/dirección. La auditoría independiente del piloto QA informó 291/291 observaciones completas y 0 parciales. El workflow general terminó en failure por el build independiente de Carpeta 3; su suite y la integración real 2→3 se omitieron. El fallo no corresponde a la validación independiente de Carpeta 2.

CI DATA-71 #46849705222 validó el build y la suite de Carpeta 2 (1.031/1.031 pass) y auditoría QA 30/97. La suite independiente de Carpeta 3 tuvo 40 fallos en 2.210 pruebas; las pruebas reales 2→3 pasaron 16/16. Ese resultado no invalida Área 2.


DATA-72 está conectado a diez shards: 1.455 registros, 97 entradas de diario y una por tag. Build/typecheck, suite y auditoría QA 30/97 están pendientes de CI.


El preflight de DATA-73 confirmó 97/97 tags, 30 idiomas base + 67 variantes, 97 textos únicos, 97 IDs de documento y 97 IDs de fuente nuevos, dos párrafos por entrada y cero colisiones con los 1.455 textos previos. No declarar procesamiento hasta CI.


- [DATA-77 — avisos públicos originales en 97 tags](docs/DATA_77_ORIGINAL_PUBLIC_NOTICES_97_TAGS.md)
- [DATA-78 — corpus externo privado para entrenamiento auxiliar](docs/DATA_78_EXTERNAL_TRAINING_CORPUS.md)
- [DATA-78.3 — evaluación holdout reproducible por idioma](docs/DATA_78_3_EXTERNAL_TRAINING_HOLDOUT_EVALUATION.md)
- [DATA-79 — corrección de puntuación reservada en tamil](docs/DATA_79_TAMIL_RESERVED_PUNCTUATION_FIX.md)
- [DATA-80 — clasificación de signos tamiles como símbolos](docs/DATA_80_TAMIL_SYMBOL_CATEGORY_FIX.md)
- [DATA-81 — separación de límites de sección tailandeses y oraciones](docs/DATA_81_THAI_SECTION_BOUNDARIES.md)
- [DATA-82 — puntos tamil reservados en la segmentación de unidades](docs/DATA_82_TAMIL_RESERVED_CODEPOINTS_IN_TEXT_UNITS.md)
- [DATA-83 — métricas de adquisición por idioma y variante](docs/DATA_83_PER_LANGUAGE_ACQUISITION_METRICS.md)
- [DATA-84 — candidatos léxicos japoneses derivados del corpus propio](docs/DATA_84_JAPANESE_PROVISIONAL_LEXICON_CANDIDATES.md)
- [DATA-85 — segunda tanda de candidatos léxicos japoneses](docs/DATA_85_JAPANESE_SECOND_LEXICON_BATCH.md)
- [DATA-86 — métricas de grafemas y puntos de código no reconocidos](docs/DATA_86_UNRESOLVED_GRAPHEME_METRICS.md)
- [DATA-87 — candidatos léxicos chinos del corpus propio](docs/DATA_87_CHINESE_PROVISIONAL_LEXICON_CANDIDATES.md)


## Historial de pipelines externos — estado histórico y guardas actuales

Los comandos DATA-78 y sus métricas se conservan como historial técnico de un pipeline antiguo. Su estado desactivado es un bloqueo técnico de esos entrypoints, no una prohibición general de corpus externos: nuevas adquisiciones y usos deben seguir DATA-159, el registro de fuentes y los controles de licencia/procedencia por release. Las fuentes externas admitidas pueden utilizarse para desarrollo conforme a DATA-159 y PROJECT_PERMISSIONS; no reactivar scripts antiguos ni rutas de adquisición sin adaptar y validar sus controles técnicos. Consultar [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md) y [AGENTS.md](../AGENTS.md).

DATA-77 sí fue validado: run Área 2→3 [46868229873](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46868229873), SHA probado `910b5587a16bbc6b34433057efee6b2396d6601b`: 1.940/1.940 completos, 0 parciales, 539.444 unidades procesadas, 0 discrepancias de escritura/dirección, Área 2 1.037/1.037 pass e integración 2→3 16/16 pass.


**Registro histórico DATA-78:** la CI [46870929075](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46870929075) validó código antiguo de importador/entrenador. No habilita su ejecución actual: el flujo heredado sigue suspendido porque sus guardas y manifiestos deben adaptarse al permiso y revisión por fuente vigentes, no porque exista una prohibición general de adquirir material externo.


**Estado Tatoeba:** los informes previos describen una ejecución histórica y no son una autorización para reutilizar artefactos antiguos. El comando heredado `download:tatoeba-cc0-training` continúa bloqueado hasta migrar sus controles al permiso y manifiesto por fuente vigentes. La autorización general sí permite evaluar nuevas adquisiciones CC0 documentadas, sin asumir que el antiguo comando esté habilitado.


**Registro histórico DATA-78.1:** la CI [46873251214](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46873251214) validó parser/pruebas antiguas de Tatoeba. No ejecutar la descarga ni el entrenamiento real que se mencionaban como paso futuro.


**Guía histórica DATA-78:** las instrucciones anteriores para descargar Common Voice v27.0 y ejecutar `prepare:common-voice-30` están supersedidas. El comando sigue bloqueado hasta disponer de un flujo vigente con manifiesto por release/locale, revisión de licencia, privacidad, términos y procedencia; la autorización actual no sustituye esos controles. No se deben inferir permisos de una ficha general del catálogo.


**Registro histórico DATA-78.2:** la CI [46874863456](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46874863456) probó código de importación multi-locale con fixtures. No representa paquetes reales importados ni autoriza descargarlos ahora.


## DATA-101 — escritos CJK y minería conservadora

Se añadieron nueve escritos originales (3 `zh`, 3 `ja`, 3 `th`), cada uno de tres párrafos. Ejecutar `npm --prefix 2 run prepare:cjk-residual-supplement`. El minero separado usa train/holdout por documento y propone n-gramas residuales sin modificar automáticamente el léxico: `npm --prefix 2 run mine:cjk-residual-candidates`. Ficha: [DATA-101](docs/DATA_101_ORIGINAL_CJK_RESIDUAL_SUPPLEMENT.md).


## DATA-102 — diez escritos regionales CJK

Diez textos regionales nuevos: ocho tags chinos, `ja-JP` y `th-TH`. Cada uno se redactó para su variante y tiene tres párrafos. Ejecutar `npm --prefix 2 run prepare:cjk-regional-supplement`. Ficha: [DATA-102](docs/DATA_102_CJK_REGIONAL_VARIANT_SUPPLEMENT.md). La validación CI integrada incluye después la minería de residuos CJK.


**DATA-101 y DATA-102 validados por CI:** 19/19 escritos CJK completos, 0 parciales. Área 2 1.100/1.100; Área 3 2.303/2.303; integración 16/16. Minería en 386 escritos CJK con train/holdout; 3/9/78 candidatos zh/ja/th aún sujetos a revisión manual, sin inserción automática. Informe: [métricas DATA-101/102](reports/data101-data102-cjk-acquisition-ci.json).


## DATA-107 — notas originales de infraestructura hídrica

Lote independiente de 30 documentos (uno por idioma base), tres párrafos por documento. La preparación reproducible ejecuta `acquireSourceText`, verifica duplicados y procedencia. Comando: `npm --prefix 2 run prepare:original-water-infrastructure-fieldnotes-30`. Son textos originales asistidos por IA, no humanos certificados ni gold; no se mezclan con DATA-30.

## DATA-109 — auditoría global y minería CJK con palabras completas

**Resultado confirmado en main:** auditoría de 2.989/2.989 documentos completos en 30 idiomas/97 tags, 0 parciales, 0 discrepancias; 973.074 puntos de código, 930.195 grafemas, 329.996 unidades y 46.124 grafemas no resueltos. Minería CJK sobre 415 documentos con 337 train/78 holdout; 43 candidatos n-grama y 179 candidatos ICU whole-word en canales independientes. CI [Área 2→3 47128926440](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47128926440) y [transversal 47128926472](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47128926472) success.


- `npm --prefix 2 run audit:owned-written-corpus`: valida integridad JSONL, procedencia, unicidad y cobertura de los 30 idiomas/97 tags.
- `npm --prefix 2 run audit:owned-written-corpus:acquire`: repite el inventario y ejecuta cada escrito por `acquireSourceText`, agregando métricas por idioma.
- `npm --prefix 2 run mine:cjk-residual-candidates`: mantiene separados los n-gramas con límites exactos de origen y las palabras completas reconocidas por ICU; ambos canales requieren train y holdout por documento y no insertan vocabulario automáticamente.
- `npm --prefix 2 run audit:cjk-residual-patterns`: mide residuos Unicode, marcas combinantes, NFC, spans y límites de palabra.
- `npm --prefix 2 run audit:external-training-coverage`: verifica la cobertura externa sin marcar fuentes como importadas sin recibo.

Documentación: [auditoría global](docs/AUDITOR_GLOBAL_CORPUS_ORIGINAL_30_97.md), [minería CJK v5](docs/CJK_RESIDUAL_WORD_BOUNDARY_FILTER_2026-12-03.md), [auditoría CJK](docs/AUDITOR_RESIDUOS_CJK_2026-12-03.md) y [cobertura de entrenamiento externo](docs/AUDITOR_COBERTURA_TRAINING_EXTERNO_2026-12-03.md).

Cola de revisión CJK con superficies sugeridas y evidencias train/holdout (sin pasajes ni IDs): `reports/cjk-residual-candidate-review-queue-2026-12-03.json`. Revisión nativa pendiente; no insertar automáticamente.

**Regeneración reproducible:** `npm --prefix 2 run mine:cjk-residual-candidates:with-review-queue` ejecuta el minero v5 y genera `reports/cjk-residual-candidate-review-queue.json`, uniendo canales por superficie, marcando solapamientos y preservando evidencia train/holdout. Ficha: `docs/CJK_RESIDUAL_REVIEW_QUEUE.md`.

Informes medidos: `reports/data109-owned-written-corpus-acquisition-ci.json` y `reports/data109-cjk-whole-word-mining-ci.json`. **Límite:** los suplementos asistidos por IA son datos sintéticos propios para desarrollo y QA; no son muestras humanas revisadas ni gold. Los 2.989/2.989 completos prueban procesamiento técnico, no calidad lingüística. G-DATA-30 y G-EXTRACT-30 siguen 0/30 y la interpretación de producto permanece bloqueada.


## DATA-117 — calidad de fuentes externas y tags exactos

El entrenador auxiliar deduplica por idioma base y huella del texto normalizado antes de formar train/holdout, evitando duplicados entre fuentes y fugas de la misma frase entre particiones. Los recibos de preparación separan conteos por tag exacto, fallback al idioma base y tags objetivo faltantes. No se infieren variantes ni se incorpora material externo a DATA-30 o al runtime. Ficha: [DATA-117](docs/DATA_117_EXTERNAL_CROSS_SOURCE_QUALITY.md).


**Registro histórico DATA-117 — no reutilizar:** el recibo [data117-tatoeba-cross-source-dedup-ci.json](reports/data117-tatoeba-cross-source-dedup-ci.json) registra una adquisición anterior. Los recuentos, frases y perfiles allí descritos no pueden reutilizarse para entrenar, evaluar o alimentar el producto bajo la autorización vigente.


## DATA-118 — auditoría de cobertura Common Corpus

El auditor de cobertura externa ahora admite un recibo agregado de PleIAs Common Corpus en `2/.private-training-corpus/`. Verifica la conciliación por idioma, tag y licencia, incluido el recuento de atribución para CC-BY/ODC, y combina cobertura exacta 30/97 sin convertir fallback base en variantes. Uso y límites: [DATA-118](docs/DATA_118_PLEIAS_COMMON_CORPUS_COVERAGE_AUDIT.md). No se descargó ni importó el dataset como parte de esta entrega.


## Ingesta local de puntuación y tipografía — revisión pendiente

Área 2 incorpora ahora un lector específico para la familia `punctuation-typography`. Comprueba exactamente seis tipos de muestra por tag base, variante, dirección, escritura, puntos de código, byteLength y SHA-256. El informe solo emite metadatos agregados, mantiene la revisión en `pending` y no devuelve los textos ni activa reglas de runtime. Las 30 familias registradas equivalen a 180 muestras propias pendientes de revisión nativa y de derechos; no son corpus humano ni gold.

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
- **Snapshot histórico (2026-12-05; supersedido como política general el 2026-12-06):** `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` restringía entonces el uso externo. Esa prohibición general fue sustituida por la autorización transversal de `PROJECT_PERMISSIONS.md` y DATA-159. Mantener únicamente las cuarentenas y bloqueos source-specific documentados. Continuar con datos originales propios y fixtures sintéticos.

**Conclusión:** los bypass de función heredados están bloqueados y las regresiones directas pasan. Esto mejora seguridad y validación de Área 2; no cierra DATA-30, G-EXTRACT-30 ni la aceptación lingüística humana.


## Datos externos licenciados y trabajo paralelo — snapshot histórico 2026-12-05 (supersedido)

El texto original de esta sección describía la cuarentena general vigente el 2026-12-05. Esa política fue reemplazada por la autorización DATA-159 y el registro fuente-específico actual. No usar esta fotografía histórica como estado operativo: consultar `data/external-training-sources/registry.json`, los manifiestos fijados y los reportes fechados de adquisición/entrenamiento. Los corpus externos autorizados siguen siendo auxiliares de entrenamiento, no escritos propios, no gold y no cobertura de los 194 slots de DATA-30; su uso efectivo debe acreditarse por recibos del optimizador. Common Voice conserva requisitos de licencia/attestation por locale; Wikisource requiere revisión por obra, jurisdicción y edición; PleIAs mantiene su bloqueo técnico cuando no puede verificarse el acceso al texto completo.


## Incremento DATA-185 — evaluación neuronal por locale (2026-12-08)

El entrenador auxiliar MASSIVE ahora informa F1 macro y número de clases activas por cada locale, además de exactitud. Se añadió una función validada para resumir matrices de confusión y pruebas de regresión para clases ausentes y matrices inválidas. La modificación no equivale a una ejecución de entrenamiento ni a comprensión narrativa. Ficha: [DATA-185](docs/DATA_185_MASSIVE_NEURAL_HEAD_PER_LOCALE_METRICS.md).


- [DATA-186 — entrenamiento DATA-30 con checkpoints reanudables por época](docs/DATA_186_DATA30_RESUMABLE_NEURAL_TRAINING.md)
- [DATA-193 — comparación pareada de entrenamiento externo autorizado](docs/DATA_193_PAIRED_EVALUATION_OF_LICENSED_EXTERNAL_TRAINING.md)
- [DATA-187 — persistencia predeterminada de checkpoints neuronales](docs/DATA_186_DATA30_RESUMABLE_NEURAL_TRAINING.md#corrección-data-187--persistencia-por-defecto)
- [DATA-190 — prueba integrada de persistencia y reanudación entre invocaciones](docs/DATA_186_DATA30_RESUMABLE_NEURAL_TRAINING.md#data-190--prueba-de-persistencia-entre-invocaciones)


## Corrección del recibo de consumo con presupuestos pequeños (2026-12-17)

La auditoría del recibo del optimizador ahora distingue **conciliación contable** de **cobertura completa**. En cualquier ejecución, los contadores positivos por fuente/idioma/variante deben sumar exactamente las muestras ejecutadas y coincidir con los totales por fuente. Una ejecución de presupuesto reducido puede no seleccionar muestras de todos los 97 tags; eso no invalida su recibo ni permite declarar cobertura completa. El informe expone `expectedLanguageCount`, `expectedVariantCount`, `missingLanguages`, `missingVariants`, `completeLanguageCoverage` y `completeVariantCoverage`. Solo un recibo con los 30 idiomas y 97 variantes efectivamente presentes puede afirmar cobertura completa del optimizador. Esto no altera la evaluación held-out ni convierte disponibilidad documental en consumo de entrenamiento.


### Ajuste de pruebas de presupuesto limitado

Las pruebas del recibo ya no exigen 30/97 locales presentes en un entrenamiento pequeño. Verifican que los conteos reflejen las claves realmente observadas, que los tags estén dentro del registro exacto y que las banderas de cobertura coincidan con las listas de ausentes. La cobertura completa sigue siendo un requisito explícito para cualquier afirmación de entrenamiento 30/97, pero no un requisito contable artificial para cada smoke test.


## Corrección DATA-30 — deduplicación externa por idioma base (2026-12-17)

La exclusión de duplicados entre el corpus propio y los candidatos externos ahora compara **idioma base + SHA-256 del texto NFC**, en lugar de comparar solo la huella del texto. Así, una cadena idéntica presente legítimamente en dos idiomas distintos no se elimina por colisión interlingüística; los duplicados dentro del mismo idioma siguen excluyéndose. La prueba integrada añade un registro Tatoeba CC0 sintético etiquetado en inglés cuyo texto coincide con un documento propio de otro idioma y exige que se conserve; no representa una descarga real. El fixture no es evidencia de descarga pública ni de entrenamiento externo real.


## Evaluador de predicciones narrativas adjudicadas (2026-12-17)

`npm run evaluate:narrative-predictions -- predictions.jsonl report.json` ejecuta el evaluador de respuestas producidas por un motor. Cada registro debe incluir `goldStatus: "adjudicated"`, idioma, variante, tarea, respuestas de referencia, respuesta predicha y estado explícito de abstención. Las etiquetas débiles se rechazan como gold. `goldEvidenceIds` y `predictedEvidenceIds` pueden ser listas vacías cuando no hay spans adjudicados; en ese caso las métricas de evidencia quedan en `null` y no se inventa una puntuación.

El informe desglosa coincidencia exacta normalizada, abstenciones y solapamiento de IDs de evidencia por idioma, variante y tarea. La coincidencia exacta no mide equivalencia semántica y el solapamiento de IDs no demuestra entailment. El evaluador no ejecuta inferencia ni entrenamiento. Para afirmar comprensión narrativa independiente siguen siendo obligatorios el aislamiento de historias/obras respecto del entrenamiento y respuestas gold adjudicadas; el estado del evaluador por sí solo no certifica comprensión ni cobertura 30/97.


## Inferencia narrativa del Transformer DATA-30

El puente `npm run run:narrative-inference -- model.json tokenizer.json benchmark.json predictions.jsonl report.json` carga un checkpoint Transformer serializado y su tokenizador, genera respuestas a preguntas sobre historias y las puntúa con el evaluador de predicciones adjudicadas.

El manifiesto `benchmark.json` debe declarar:
- `schemaVersion: "data30-narrative-benchmark/1.0.0"` y `splitPolicy: "source-work-held-out"`.
- `modelTrainingFingerprint` idéntico a `model.training.checkpointFingerprint` del checkpoint cargado.
- `trainingSourceWorkIds` como lista explícita de obras presentes en entrenamiento; debe coincidir exactamente con la lista de obras que el propio checkpoint conserva desde los documentos train reales; el checkpoint solo declara procedencia completa si todos los documentos de entrenamiento aportaron un identificador canónico.
- `records` con `id, storyId, sourceWorkId, language, variant, task, storyText, question, goldAnswers, goldEvidenceIds, goldStatus: "adjudicated", partition: "held-out"`.

El puente rechaza obras declaradas en entrenamiento, identificadores de obra fuente con espacios iniciales/finales (para impedir que una representación no canónica eluda la comparación del split), etiquetas no adjudicadas y prompts que exceden la ventana de contexto. No trunca silenciosamente una historia: si no cabe, el registro se rechaza para evitar aparentar comprensión de contexto que el modelo no recibió. El modelo actual es un generador causal de texto; esta inferencia no constituye por sí sola una arquitectura de QA ni prueba comprensión. Las respuestas generadas no incluyen spans de evidencia (`predictedEvidenceIds: []`); por tanto no se reportan métricas de evidencia cuando no hay spans gold.


### Ventana de contexto narrativa del Transformer

El modelo MLP de referencia conserva `DATA30_CONTEXT_LENGTH` (por defecto 4, máximo 8). El Transformer narrativo tiene ahora una ventana independiente: `DATA30_TRANSFORMER_CONTEXT_LENGTH` (por defecto 128 tokens, rango 2–512). Así se evita que la ventana minúscula del MLP limite la entrada de historias al Transformer. La longitud efectiva queda incorporada a la configuración y a la huella del entrenamiento/checkpoint; cambiarla exige un entrenamiento compatible y un checkpoint nuevo, no se amplían embeddings posicionales de un modelo ya entrenado.

La ventana de 128 tokens es un primer aumento de contexto, no una promesa de que cualquier relato completo quepa. El ejecutor de inferencia sigue rechazando historias cuyo prompt exceda la ventana efectiva. Antes de evaluar comprensión, debe verificarse el tamaño real de los relatos y reportarse la proporción de historias admitidas/rechazadas por idioma y variante.


El ejecutor CLI usa `DATA30_NARRATIVE_OVERFLOW_POLICY=abstain` por defecto: las historias que no caben se cuentan como abstenciones fallidas, sin truncar el relato ni detener la evaluación de las demás filas. El JSON de salida incluye `contextFit` global y desglosado por idioma, variante y tarea (`admitted`, `overflowed`, `admissionRate`). Para depuración estricta puede establecerse `DATA30_NARRATIVE_OVERFLOW_POLICY=reject`, que aborta ante la primera historia demasiado larga. Las tasas de admisión forman parte de la interpretación de cualquier puntuación: un resultado alto con baja cobertura de contexto no acredita comprensión de relatos completos.


El puente `run:narrative-inference` acepta directamente el checkpoint persistido por `train:data30-neural-motor`: el formato de disco es un sobre `data30-neural-checkpoint-store/1.0.0`, no el JSON plano del Transformer. Antes de deserializar, el ejecutor valida el SHA-256 del payload y luego valida arquitectura, tokenizador y huella de entrenamiento. También conserva compatibilidad con checkpoints serializados planos anteriores. Un sobre alterado o con checksum incorrecto se rechaza; esta verificación de integridad no sustituye la comprobación de procedencia ni la evaluación gold.


Los nuevos checkpoints Transformer registran además un fingerprint SHA-256 del contenido del tokenizador (formato, versión, vocabulario, merges y tabla de texto). La carga rechaza un tokenizador alterado aunque conserve la misma versión y el mismo tamaño de vocabulario. Para checkpoints experimentales antiguos sin ese campo se mantiene compatibilidad de lectura con la comprobación previa de versión y tamaño; los nuevos entrenamientos ya incluyen la huella completa.


### Identidad de obra en el entrenamiento narrativo propio
El flujo de entrenamiento del corpus original DATA-30 conserva `documentId` como `sourceWorkId` porque cada registro del corpus original es una obra escrita independiente y completa. Ese identificador viaja al fingerprint y al checkpoint Transformer. La evaluación held-out solo puede declarar procedencia completa si todos los documentos train tienen identidad canónica; las fuentes externas que no aporten identidad de obra verificable mantienen el checkpoint fuera de la evaluación narrative source-work-held-out.
