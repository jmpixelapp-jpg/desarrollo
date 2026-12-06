> **ACLARACIÓN DATA-189 — 2026-12-06:** los estados `pending-native-speaker-review` y `pending-native-linguistic-review` que aparecen en snapshots y contratos antiguos son etiquetas heredadas, no un requisito vigente de revisión lingüística humana. La evaluación lingüística la realiza el asistente de IA por idioma/tag según DATA-189. Hasta registrar evidencia de esa evaluación, no declarar calidad lingüística, variante o naturalidad validadas. La procedencia assistant-generated-original-draft/sample, humanAuthored:false y not-gold se conserva; los controles de autoría, derechos y privacidad siguen separados.

## DATA-176 / DATA-177 — nueva adquisición humana sueca privada (2026-12-04)

- Fuente: Litteraturbanken, *Jerusalem I. I Dalarne* (Selma Lagerlöf, Albert Bonniers, Stockholm, 1901); e-book CC0.
- CI [47446580511](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47446580511): build Area 2, auditor DATA-163, descarga EPUB, extracción y auditoría, resumen y limpieza, todo success.
- `sv`: EPUB 537.412 bytes; 20 documentos spine; TXT preparado 428.103 bytes; 404.527 puntos de código; 1 documento completo, 0 parciales, 52 advertencias y 0 omisiones; SHA-256 verificado en staging; `auditStatus=passed` / `coverageStatus=incomplete`.
- El TXT/manifest/hashes vivieron sólo en staging privado y se borraron al acabar el job. No se publica texto ni hash. La fuente sueca se registra como una muestra técnica base `sv`, sin afirmar cobertura regional.
- La primera candidata `Bannlyst` sigue bloqueada: el runner recibe el shell genérico, no el e-text; no se registra como adquisición.
- La secuencia de muestras privadas pasa a 7 idiomas base (`ta`, `es`, `en`, `fr`, `pt`, `it`, `sv`) con 7 documentos completos y 0 parciales. El acumulado entre los dos workflows es 2.074.052 bytes, 1.761.409 puntos de código y 271 advertencias. Es adquisición de prueba, no cobertura integral, no gold ni revisión nativa.
- No cambia DATA-30 principal, RUNTIME-30, G-DATA-30 ni G-EXTRACT-30; COMPRENSIÓN-30 permanece bloqueado.

Ficha: `docs/DATA_176_SWEDISH_JERUSALEM_I_CC0_EPUB_PRIVATE_SOURCE.md`; informe: `docs/DATA_177_SEVEN_LANGUAGE_PRIVATE_HUMAN_ACQUISITION_2026-12-04.md`.
## DATA-121 / DATA-122 — mejoras de adquisición integradas (2026-12-03)

- **DATA-122 — Hanja numérico coreano:** PR #151, integrada en `main` mediante `3cb3a568a59008467d8062cf119501de3e2face5`. El observador numérico incluye `ko` en la señal literal de numerales ideográficos ya existente para `zh`/`ja`. Regresión con mezcla Hangul/Hanja y control negativo para `en`. No convierte a valores ni interpreta fechas/cantidades. Validación previa a la fusión: Área 2→3 #47187619756 y transversal #47187619710, ambos success.
- **DATA-121 — coincidencia canónica NFC:** PR #148, integrada en `main` mediante `aa4a7d470dae2cd51e9a45444bc573b909408a64`. El léxico provisional japonés compara claves NFC sin reescribir la fuente; conserva superficies literales y offsets UTF-16. Regresiones para dakuten descompuesto con emoji anterior y para separador de espacio cero U+200B entre unidades tailandesas. Validación PR: Área 2→3 #47187902202 y transversal #47187902180, ambos success.
- **CI posterior a la fusión DATA-121:** Área 2→3 #47188351036 terminó success; transversal #47188351253 seguía en ejecución al registrar esta actualización. No se atribuye un resultado antes de completarse.
- Las dos entregas mejoran observación técnica de superficie; sus fixtures no son corpus humano, anotación nativa ni gold. No alteran el recuento DATA-30, los suplementos, PROFILE-30, G-DATA-30 ni G-EXTRACT-30.

---


## DATA-107 / DATA-109 — actualización de cobertura medida (2026-12-03)

DATA-107 añade 30 notas originales asistidas por IA, una por cada idioma base; CI 30/30 completas, 0 parciales y 0 discrepancias. DATA-109 adquirió técnicamente 2.989/2.989 escritos del inventario integrado en 30 idiomas y 97 tags, con 0 parciales y 0 discrepancias de escritura/dirección. Totales: 973.074 puntos de código, 930.195 grafemas, 329.996 unidades y 46.124 grafemas no resueltos. Estos resultados prueban el recorrido técnico del extractor; no equivalen a revisión nativa, calidad semántica ni gold.

Minero CJK confirmado sobre 415 documentos: zh 283, ja 66, th 66; split 337 train/78 holdout. Elegibles por canal: n-gramas zh3/ja10/th30; palabras completas ICU zh146/ja10/th23. Sin inserción automática. Informes: `reports/data109-owned-written-corpus-acquisition-ci.json` y `reports/data109-cjk-whole-word-mining-ci.json`.

Los suplementos son AI-assisted/no humanos/no gold. G-DATA-30 y G-EXTRACT-30 permanecen 0/30; la interpretación permanece bloqueada.

---
## OBS-MIX-01 — señal local de mezcla de escrituras (2026-12-03)

La salida de Área 2 0.7.2 ya señala las unidades ortográficas con varias escrituras reconocidas y registra sus spans UTF-16 literales, orden de escrituras, recuentos y transiciones. La capacidad es transversal al clasificador de escrituras existente, pero las tablas siguen siendo parciales y no se declara cobertura empírica validada por idioma/variante. No contar esta mejora como corpus ni como G-EXTRACT-30.

---
## DATA-92 — escritos suplementarios por tag (en validación)

- Se compusieron 97 diarios suplementarios: uno para cada tag del catálogo, 30 tags base y 67 variantes.
- Están en un dataset separado, no se mezclan con DATA-30; preparador y prueba `acquireSourceText` incluidos.
- CI success [47004086765](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47004086765) / [47004086873](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47004086873): 97/97 completos, 0 parciales; 0 discrepancias de escritura/dirección. El inventario DATA-30 se mantiene separado y en 1.940. Handler DAG real validado en [47005849456](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47005849456) y [47005849381](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47005849381): 97 documentos en siete lotes, 30 idiomas/97 tags, perfil y capas de grafemas/estructura/unidades/citas/números/puntuación completas, spans reconstruidos exactos, cero mismatch; Área 2 1.078/1.078, Área 3 2.243/2.243 e integración 16/16. Muestra operativa, sin cambiar RUNTIME-30/G-EXTRACT-30.
- Ficha: `docs/DATA_92_ORIGINAL_DIARY_SUPPLEMENT_30_LANGUAGES.md`.

---

## DATA-91 — estado de adquisición japonesa (2026-12-02)

- 40 escritos propios japoneses (`ja`, `ja-JP`), split 29 train / 11 holdout; ocho candidatos añadidos al léxico provisional.
- `source-text-units.ts` 0.6.8; pruebas de spans, no invención de unidades desconocidas y DAG validadas.
- `ja`: 2.943/4.936 grafemas desconocidos (596,23/1.000), 1.045 tramos; baseline DATA-90 3.193 y 1.056.
- CI success [47003171217](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47003171217) / [47003171281](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47003171281), 1.940/1.940 documentos completos, Área 2 1.073/1.073, integración 16/16.
- Corpus asistido por IA, no gold; no se afirma especialización regional ni se elevan puertas.

---
## DATA-89 — estado de adquisición china (2026-12-02)

- Corpus: 180 escritos chinos en nueve tags; split 148 train / 32 holdout determinista.
- 35 candidatos Han nuevos en el léxico provisional base `zh`; código 0.6.6, pruebas unitarias y DAG validadas.
- `zh`: 13.486/18.657 grafemas desconocidos (722,84/1.000), 2.591 tramos. DATA-88 baseline: 15.252 y 2.288.
- CI [47002401925](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47002401925) / [47002401890](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47002401890): success; 1.940/1.940 completos; Área 2 1.067/1.067; integración 16/16.
- Los tags simplificados/tradicionales aún comparten el léxico provisional; no es evaluación dialectal ni gold. G-DATA-30/G-EXTRACT-30 no cambian.

---
## DATA-88 — estado actualizado de adquisición tailandesa (2026-12-02)

- Corpus: 40 escritos tailandeses originales asistidos por IA, 20 en `th` y 20 en `th-TH`; 32 selección / 8 holdout interno determinista.
- Unidades léxicas provisionales incorporadas: `ตรวจ`, `เวลา`, `บันทึก`, `เอกสาร`, `ข้อมูล` (cinco candidatos completos recurrentes).
- Código: `source-text-units.ts` 0.6.5; pruebas unitarias y recorrido DAG añadidos.
- CI confirmada en HEAD `cb19b96b41fe49937a6f382affee68817b8e520f`: Área 2→3 [47001626089](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001626089), cross-area [47001626254](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47001626254), ambos success. Área 2 1.064/1.064, Área 3 2.243/2.243, integración 16/16. Corpus 1.940/1.940 completo. `th`: 5.753/7.533 grafemas desconocidos (763,71/1.000), 664 tramos; DATA-87: 6.177 y 622. Global: 24.198 grafemas desconocidos y 4.008 tramos. No se eleva ningún gate.
- La especialización regional `th-TH`, la revisión humana y G-EXTRACT-30 siguen pendientes; no cambia ningún gate.
- Evidencia: `docs/DATA_88_THAI_PROVISIONAL_LEXICON_CANDIDATES.md`.

---
## DATA-74 — tercera carta en los 97 tags

DATA-74 incorpora 97 terceras cartas originales de dos párrafos: 30 códigos base y 67 variantes regionales, una tercera por tag. Los géneros son `original-letter-3` (30) y `original-variant-letter-3` (67).

El corpus contiene 1.649 escritos únicos: 510 base + 1.139 regionales, diecisiete por tag. La composición incorpora tres narraciones cortas, tres descripciones, tres diálogos, tres cartas, una nota de campo, dos narraciones extensas y dos entradas de diario.

Los textos son originales asistidos por IA, no humanos/no gold, sin contenido de terceros ni traducción reutilizada. Su presencia y procesamiento no elevan G-DATA-30/G-EXTRACT-30 ni habilitan interpretación.

**CI DATA-74 confirmado:** workflow [46856163626](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46856163626), código probado en HEAD `19c1f6af82fe26438e5e5f0a11bec5e68c5ab901`.

- Build/typecheck independiente de Carpeta 2: **success**.
- Build/typecheck independiente de Carpeta 3: **success**.
- Suite de Carpeta 2: **1.034/1.034 pass, 0 fail**.
- Adquisición integrada DATA-30: **1.649/1.649 documentos completos**, 0 parciales; **433.935 unidades** procesadas; 1.649 textos únicos; 0 discrepancias de escritura y 0 de dirección.
- Métricas de género: **291 cartas (3 por tag)**, 194 diarios (2 por tag), 194 narraciones extensas (2 por tag), 291 diálogos (3 por tag), 291 descripciones y 291 narraciones cortas.
- Suite de Carpeta 3: **2.224/2.224 pass, 0 fail**.
- Integración real Carpeta 2→3: **16/16 pass**.
- `audit:assistant-corpus`: success para su piloto independiente de 291 muestras; no se presenta como auditoría de los 1.649 documentos DATA-30. El recorrido completo de DATA-30 queda acreditado por `DATA-30_ACQUISITION_SUMMARY` y la prueba integrada `written-corpus-30`.

---
## DATA-73 — segunda entrada de diario en los 97 tags

DATA-73 incorpora 97 segundas entradas de diario originales de dos párrafos: 30 códigos base y 67 variantes regionales, una segunda por tag. Los géneros son `original-diary-entry-2` (30) y `original-variant-diary-entry-2` (67).

El corpus contiene 1.552 escritos únicos: 480 base + 1.072 regionales, dieciséis por tag. La composición incorpora tres narraciones cortas, tres descripciones, tres diálogos, dos cartas, una nota de campo, dos narraciones extensas y dos entradas de diario.

Los textos son originales asistidos por IA, no humanos/no gold, sin contenido de terceros ni traducción reutilizada. Su presencia y procesamiento no elevan G-DATA-30/G-EXTRACT-30 ni habilitan interpretación.

**CI DATA-73:** pendiente de build, suite y auditoría QA 30/97 de Carpeta 2.

---
## DATA-72 — entrada de diario en los 97 tags

DATA-72 incorpora 97 entradas de diario originales de dos párrafos: 30 códigos base y 67 variantes regionales, una por tag. Los géneros son `original-diary-entry` (30) y `original-variant-diary-entry` (67).

El corpus contiene 1.455 escritos únicos: 450 base + 1.005 regionales, quince por tag. La composición incorpora tres narraciones cortas, tres descripciones, tres diálogos, dos cartas, una nota de campo, dos narraciones extensas y una entrada de diario.

Los textos son originales asistidos por IA, no humanos/no gold, sin contenido de terceros ni traducción reutilizada. Su presencia y procesamiento no elevan G-DATA-30/G-EXTRACT-30 ni habilitan interpretación.

**CI DATA-72 confirmado:** workflow [46851597292](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46851597292), código probado en HEAD `92be5d8c7abc8a1792295064c3d1cc3f670c6a1b`.

- Build/typecheck independiente de Carpeta 2: **success**.
- Suite completa de Carpeta 2: **1.032/1.032 pass, 0 fail**.
- Auditoría independiente del corpus QA de 30 idiomas / 97 tags: **success**.
- Adquisición integrada: **1.455/1.455 documentos completos**, 0 parciales; 373.020 unidades de texto; 1.455 textos únicos; 97 entradas de diario; 0 discrepancias de escritura y 0 de dirección.
- Integración real 2→3: **16/16 pass**.

La suite independiente de Carpeta 3 tuvo 14 fallos en 2.210 pruebas (2.196 pass). El build de Carpeta 3 sí pasó; el fallo restante pertenece a su propia suite, no al build, suite ni auditoría de Carpeta 2. No se modificó `3/`.

---
## DATA-71 — segunda narración extensa en los 97 tags

DATA-71 añade 97 narraciones extensas independientes: 30 códigos base y 67 variantes regionales. Cada tag tiene ahora dos narraciones extensas, ambas con tres párrafos. Los nuevos géneros son `original-long-form-2` (30) y `original-variant-long-form-2` (67).

El corpus alcanza 1.358 escritos únicos: 420 base y 938 regionales, catorce por tag. La composición es de once escritos literarios y tres dialogales por tag; hay 194 narraciones extensas en total.

Los textos son originales asistidos por IA, no humanos/no gold, sin contenido de terceros ni traducción reutilizada. La presencia y el procesamiento de las muestras no elevan G-DATA-30 ni G-EXTRACT-30 y no habilitan interpretación.

**CI DATA-71:** pendiente sobre el commit integrado.

---
## DATA-63 — seis presupuestos de capa para las 97 narraciones

La prueba del paquete 0.28.0 aplica seis límites independientes a la narración larga real de cada tag: grafemas, unidades textuales, estructura, comillas, secuencias numéricas y puntuación. Total: 582 comprobaciones de presupuesto (97 × 6), todas con estado partial y cola UTF-16 exacta. CI 0.28.0 (#46832128230) confirmó 582/582 y suite Área 2 1.023/1.023 pass.

---

## DATA-62 — presupuesto limitado sobre las 97 narraciones largas

La prueba integrada del paquete 0.27.0 procesa una narración de cada uno de los 97 tags con `maxCodePoints: 32`. Comprueba `partial`, límite UTF-16 válido, cola literal hasta el final y reporte sin texto fuente. CI 0.27.0 (#46830680276) confirmó 97/97 casos, 1.022/1.022 pruebas Área 2 y auditoría QA success.

---

## DATA-61 — dos diálogos originales por tag (paquete 0.26.0)

Se añadieron 97 diálogos propios, uno para cada tag, y se amplió el corpus a **582 escritos únicos**: 180 base y 402 regionales. Los 97 tags tienen dos documentos de la familia dialogal y cuatro de la familia literaria, incluida una narración de tres párrafos.

| Idioma base | Tag | Total por tag | Diálogos propios | Otros géneros |
|---|---|---:|---:|---:|
| ar | ar | 6 | 2 | 4 |
| ar | ar-AE | 6 | 2 | 4 |
| ar | ar-EG | 6 | 2 | 4 |
| ar | ar-MA | 6 | 2 | 4 |
| ar | ar-SA | 6 | 2 | 4 |
| bn | bn | 6 | 2 | 4 |
| bn | bn-BD | 6 | 2 | 4 |
| bn | bn-IN | 6 | 2 | 4 |
| cs | cs | 6 | 2 | 4 |
| cs | cs-CZ | 6 | 2 | 4 |
| da | da | 6 | 2 | 4 |
| da | da-DK | 6 | 2 | 4 |
| de | de | 6 | 2 | 4 |
| de | de-AT | 6 | 2 | 4 |
| de | de-CH | 6 | 2 | 4 |
| de | de-DE | 6 | 2 | 4 |
| el | el | 6 | 2 | 4 |
| el | el-CY | 6 | 2 | 4 |
| el | el-GR | 6 | 2 | 4 |
| en | en | 6 | 2 | 4 |
| en | en-AU | 6 | 2 | 4 |
| en | en-CA | 6 | 2 | 4 |
| en | en-GB | 6 | 2 | 4 |
| en | en-US | 6 | 2 | 4 |
| es | es | 6 | 2 | 4 |
| es | es-419 | 6 | 2 | 4 |
| es | es-AR | 6 | 2 | 4 |
| es | es-ES | 6 | 2 | 4 |
| es | es-MX | 6 | 2 | 4 |
| fa | fa | 6 | 2 | 4 |
| fa | fa-AF | 6 | 2 | 4 |
| fa | fa-IR | 6 | 2 | 4 |
| fr | fr | 6 | 2 | 4 |
| fr | fr-BE | 6 | 2 | 4 |
| fr | fr-CA | 6 | 2 | 4 |
| fr | fr-FR | 6 | 2 | 4 |
| he | he | 6 | 2 | 4 |
| he | he-IL | 6 | 2 | 4 |
| hi | hi | 6 | 2 | 4 |
| hi | hi-IN | 6 | 2 | 4 |
| id | id | 6 | 2 | 4 |
| id | id-ID | 6 | 2 | 4 |
| it | it | 6 | 2 | 4 |
| it | it-CH | 6 | 2 | 4 |
| it | it-IT | 6 | 2 | 4 |
| ja | ja | 6 | 2 | 4 |
| ja | ja-JP | 6 | 2 | 4 |
| ko | ko | 6 | 2 | 4 |
| ko | ko-KP | 6 | 2 | 4 |
| ko | ko-KR | 6 | 2 | 4 |
| nl | nl | 6 | 2 | 4 |
| nl | nl-BE | 6 | 2 | 4 |
| nl | nl-NL | 6 | 2 | 4 |
| no | nb | 6 | 2 | 4 |
| no | nb-NO | 6 | 2 | 4 |
| no | nn | 6 | 2 | 4 |
| no | nn-NO | 6 | 2 | 4 |
| no | no | 6 | 2 | 4 |
| no | no-NO | 6 | 2 | 4 |
| pl | pl | 6 | 2 | 4 |
| pl | pl-PL | 6 | 2 | 4 |
| pt | pt | 6 | 2 | 4 |
| pt | pt-BR | 6 | 2 | 4 |
| pt | pt-PT | 6 | 2 | 4 |
| ro | ro | 6 | 2 | 4 |
| ro | ro-MD | 6 | 2 | 4 |
| ro | ro-RO | 6 | 2 | 4 |
| ru | ru | 6 | 2 | 4 |
| ru | ru-RU | 6 | 2 | 4 |
| ru | ru-UA | 6 | 2 | 4 |
| sv | sv | 6 | 2 | 4 |
| sv | sv-FI | 6 | 2 | 4 |
| sv | sv-SE | 6 | 2 | 4 |
| ta | ta | 6 | 2 | 4 |
| ta | ta-IN | 6 | 2 | 4 |
| ta | ta-LK | 6 | 2 | 4 |
| ta | ta-SG | 6 | 2 | 4 |
| th | th | 6 | 2 | 4 |
| th | th-TH | 6 | 2 | 4 |
| tr | tr | 6 | 2 | 4 |
| tr | tr-TR | 6 | 2 | 4 |
| uk | uk | 6 | 2 | 4 |
| uk | uk-UA | 6 | 2 | 4 |
| ur | ur | 6 | 2 | 4 |
| ur | ur-IN | 6 | 2 | 4 |
| ur | ur-PK | 6 | 2 | 4 |
| vi | vi | 6 | 2 | 4 |
| vi | vi-VN | 6 | 2 | 4 |
| zh | zh | 6 | 2 | 4 |
| zh | zh-CN | 6 | 2 | 4 |
| zh | zh-Hans | 6 | 2 | 4 |
| zh | zh-Hans-CN | 6 | 2 | 4 |
| zh | zh-Hant | 6 | 2 | 4 |
| zh | zh-Hant-HK | 6 | 2 | 4 |
| zh | zh-Hant-TW | 6 | 2 | 4 |
| zh | zh-HK | 6 | 2 | 4 |
| zh | zh-TW | 6 | 2 | 4 |

Estado de clasificación: las muestras AI-assisted están presentes y se procesan; no equivalen a corpus humano, dialecto certificado ni gold. El ejecutor y la CI deben medir por separado adquisición completa, parciales y mismatches.

---

## DATA-59 — narración extendida en los 97 tags

Se incorpora una narración extendida de varios párrafos para cada tag. El corpus tiene **485 escritos únicos**: cinco por cada uno de los 97 tags (150 base + 335 regionales). Las narraciones se compusieron directamente en la variante declarada; no se reetiquetó ni tradujo el texto base.

| Idioma base | Tag | Documentos | Distribución |
|---|---|---:|---|
| en | en | 5 | Base: narración extendida + cuatro géneros |
| en | en-US | 5 | Variante: narración extendida + cuatro géneros |
| en | en-GB | 5 | Variante: narración extendida + cuatro géneros |
| en | en-CA | 5 | Variante: narración extendida + cuatro géneros |
| en | en-AU | 5 | Variante: narración extendida + cuatro géneros |
| zh | zh | 5 | Base: narración extendida + cuatro géneros |
| zh | zh-Hans | 5 | Variante: narración extendida + cuatro géneros |
| zh | zh-Hant | 5 | Variante: narración extendida + cuatro géneros |
| zh | zh-Hans-CN | 5 | Variante: narración extendida + cuatro géneros |
| zh | zh-Hant-TW | 5 | Variante: narración extendida + cuatro géneros |
| zh | zh-Hant-HK | 5 | Variante: narración extendida + cuatro géneros |
| zh | zh-CN | 5 | Variante: narración extendida + cuatro géneros |
| zh | zh-TW | 5 | Variante: narración extendida + cuatro géneros |
| zh | zh-HK | 5 | Variante: narración extendida + cuatro géneros |
| es | es | 5 | Base: narración extendida + cuatro géneros |
| es | es-ES | 5 | Variante: narración extendida + cuatro géneros |
| es | es-MX | 5 | Variante: narración extendida + cuatro géneros |
| es | es-AR | 5 | Variante: narración extendida + cuatro géneros |
| es | es-419 | 5 | Variante: narración extendida + cuatro géneros |
| fr | fr | 5 | Base: narración extendida + cuatro géneros |
| fr | fr-FR | 5 | Variante: narración extendida + cuatro géneros |
| fr | fr-CA | 5 | Variante: narración extendida + cuatro géneros |
| fr | fr-BE | 5 | Variante: narración extendida + cuatro géneros |
| de | de | 5 | Base: narración extendida + cuatro géneros |
| de | de-DE | 5 | Variante: narración extendida + cuatro géneros |
| de | de-AT | 5 | Variante: narración extendida + cuatro géneros |
| de | de-CH | 5 | Variante: narración extendida + cuatro géneros |
| ru | ru | 5 | Base: narración extendida + cuatro géneros |
| ru | ru-RU | 5 | Variante: narración extendida + cuatro géneros |
| ru | ru-UA | 5 | Variante: narración extendida + cuatro géneros |
| ja | ja | 5 | Base: narración extendida + cuatro géneros |
| ja | ja-JP | 5 | Variante: narración extendida + cuatro géneros |
| pt | pt | 5 | Base: narración extendida + cuatro géneros |
| pt | pt-BR | 5 | Variante: narración extendida + cuatro géneros |
| pt | pt-PT | 5 | Variante: narración extendida + cuatro géneros |
| it | it | 5 | Base: narración extendida + cuatro géneros |
| it | it-IT | 5 | Variante: narración extendida + cuatro géneros |
| it | it-CH | 5 | Variante: narración extendida + cuatro géneros |
| ar | ar | 5 | Base: narración extendida + cuatro géneros |
| ar | ar-EG | 5 | Variante: narración extendida + cuatro géneros |
| ar | ar-SA | 5 | Variante: narración extendida + cuatro géneros |
| ar | ar-MA | 5 | Variante: narración extendida + cuatro géneros |
| ar | ar-AE | 5 | Variante: narración extendida + cuatro géneros |
| ko | ko | 5 | Base: narración extendida + cuatro géneros |
| ko | ko-KR | 5 | Variante: narración extendida + cuatro géneros |
| ko | ko-KP | 5 | Variante: narración extendida + cuatro géneros |
| nl | nl | 5 | Base: narración extendida + cuatro géneros |
| nl | nl-NL | 5 | Variante: narración extendida + cuatro géneros |
| nl | nl-BE | 5 | Variante: narración extendida + cuatro géneros |
| hi | hi | 5 | Base: narración extendida + cuatro géneros |
| hi | hi-IN | 5 | Variante: narración extendida + cuatro géneros |
| bn | bn | 5 | Base: narración extendida + cuatro géneros |
| bn | bn-BD | 5 | Variante: narración extendida + cuatro géneros |
| bn | bn-IN | 5 | Variante: narración extendida + cuatro géneros |
| ur | ur | 5 | Base: narración extendida + cuatro géneros |
| ur | ur-PK | 5 | Variante: narración extendida + cuatro géneros |
| ur | ur-IN | 5 | Variante: narración extendida + cuatro géneros |
| tr | tr | 5 | Base: narración extendida + cuatro géneros |
| tr | tr-TR | 5 | Variante: narración extendida + cuatro géneros |
| pl | pl | 5 | Base: narración extendida + cuatro géneros |
| pl | pl-PL | 5 | Variante: narración extendida + cuatro géneros |
| sv | sv | 5 | Base: narración extendida + cuatro géneros |
| sv | sv-SE | 5 | Variante: narración extendida + cuatro géneros |
| sv | sv-FI | 5 | Variante: narración extendida + cuatro géneros |
| fa | fa | 5 | Base: narración extendida + cuatro géneros |
| fa | fa-IR | 5 | Variante: narración extendida + cuatro géneros |
| fa | fa-AF | 5 | Variante: narración extendida + cuatro géneros |
| id | id | 5 | Base: narración extendida + cuatro géneros |
| id | id-ID | 5 | Variante: narración extendida + cuatro géneros |
| vi | vi | 5 | Base: narración extendida + cuatro géneros |
| vi | vi-VN | 5 | Variante: narración extendida + cuatro géneros |
| el | el | 5 | Base: narración extendida + cuatro géneros |
| el | el-GR | 5 | Variante: narración extendida + cuatro géneros |
| el | el-CY | 5 | Variante: narración extendida + cuatro géneros |
| he | he | 5 | Base: narración extendida + cuatro géneros |
| he | he-IL | 5 | Variante: narración extendida + cuatro géneros |
| uk | uk | 5 | Base: narración extendida + cuatro géneros |
| uk | uk-UA | 5 | Variante: narración extendida + cuatro géneros |
| ro | ro | 5 | Base: narración extendida + cuatro géneros |
| ro | ro-RO | 5 | Variante: narración extendida + cuatro géneros |
| ro | ro-MD | 5 | Variante: narración extendida + cuatro géneros |
| cs | cs | 5 | Base: narración extendida + cuatro géneros |
| cs | cs-CZ | 5 | Variante: narración extendida + cuatro géneros |
| th | th | 5 | Base: narración extendida + cuatro géneros |
| th | th-TH | 5 | Variante: narración extendida + cuatro géneros |
| da | da | 5 | Base: narración extendida + cuatro géneros |
| da | da-DK | 5 | Variante: narración extendida + cuatro géneros |
| no | no | 5 | Base: narración extendida + cuatro géneros |
| no | no-NO | 5 | Variante: narración extendida + cuatro géneros |
| no | nb | 5 | Variante: narración extendida + cuatro géneros |
| no | nb-NO | 5 | Variante: narración extendida + cuatro géneros |
| no | nn | 5 | Variante: narración extendida + cuatro géneros |
| no | nn-NO | 5 | Variante: narración extendida + cuatro géneros |
| ta | ta | 5 | Base: narración extendida + cuatro géneros |
| ta | ta-IN | 5 | Variante: narración extendida + cuatro géneros |
| ta | ta-LK | 5 | Variante: narración extendida + cuatro géneros |
| ta | ta-SG | 5 | Variante: narración extendida + cuatro géneros |

El preparador exige la quinta clase `original-long-form` en los 30 códigos base y `original-variant-long-form` en las 67 variantes. La prueba ejecuta los 485 documentos, registra métricas por texto y conserva los rangos no procesados si se agotara un presupuesto.

CI DATA-59 pendiente en el momento de esta actualización. No declarar completas las 485 extracciones hasta confirmar el workflow.

---

## DATA-58 — narración extendida en los 30 idiomas base

Se añadieron 30 narraciones originales de varios párrafos, una directamente compuesta para cada idioma base. El corpus vigente contiene **418 escritos únicos**: los 30 códigos base tienen cinco géneros (150 documentos) y las 67 variantes regionales tienen cuatro géneros (268 documentos).

| Idioma base | Tag | Documentos | Tipos |
|---|---|---:|---|
| en | en | 5 | Base: 4 géneros + narrativa extendida |
| en | en-US | 4 | Variante: cuatro géneros |
| en | en-GB | 4 | Variante: cuatro géneros |
| en | en-CA | 4 | Variante: cuatro géneros |
| en | en-AU | 4 | Variante: cuatro géneros |
| zh | zh | 5 | Base: 4 géneros + narrativa extendida |
| zh | zh-Hans | 4 | Variante: cuatro géneros |
| zh | zh-Hant | 4 | Variante: cuatro géneros |
| zh | zh-Hans-CN | 4 | Variante: cuatro géneros |
| zh | zh-Hant-TW | 4 | Variante: cuatro géneros |
| zh | zh-Hant-HK | 4 | Variante: cuatro géneros |
| zh | zh-CN | 4 | Variante: cuatro géneros |
| zh | zh-TW | 4 | Variante: cuatro géneros |
| zh | zh-HK | 4 | Variante: cuatro géneros |
| es | es | 5 | Base: 4 géneros + narrativa extendida |
| es | es-ES | 4 | Variante: cuatro géneros |
| es | es-MX | 4 | Variante: cuatro géneros |
| es | es-AR | 4 | Variante: cuatro géneros |
| es | es-419 | 4 | Variante: cuatro géneros |
| fr | fr | 5 | Base: 4 géneros + narrativa extendida |
| fr | fr-FR | 4 | Variante: cuatro géneros |
| fr | fr-CA | 4 | Variante: cuatro géneros |
| fr | fr-BE | 4 | Variante: cuatro géneros |
| de | de | 5 | Base: 4 géneros + narrativa extendida |
| de | de-DE | 4 | Variante: cuatro géneros |
| de | de-AT | 4 | Variante: cuatro géneros |
| de | de-CH | 4 | Variante: cuatro géneros |
| ru | ru | 5 | Base: 4 géneros + narrativa extendida |
| ru | ru-RU | 4 | Variante: cuatro géneros |
| ru | ru-UA | 4 | Variante: cuatro géneros |
| ja | ja | 5 | Base: 4 géneros + narrativa extendida |
| ja | ja-JP | 4 | Variante: cuatro géneros |
| pt | pt | 5 | Base: 4 géneros + narrativa extendida |
| pt | pt-BR | 4 | Variante: cuatro géneros |
| pt | pt-PT | 4 | Variante: cuatro géneros |
| it | it | 5 | Base: 4 géneros + narrativa extendida |
| it | it-IT | 4 | Variante: cuatro géneros |
| it | it-CH | 4 | Variante: cuatro géneros |
| ar | ar | 5 | Base: 4 géneros + narrativa extendida |
| ar | ar-EG | 4 | Variante: cuatro géneros |
| ar | ar-SA | 4 | Variante: cuatro géneros |
| ar | ar-MA | 4 | Variante: cuatro géneros |
| ar | ar-AE | 4 | Variante: cuatro géneros |
| ko | ko | 5 | Base: 4 géneros + narrativa extendida |
| ko | ko-KR | 4 | Variante: cuatro géneros |
| ko | ko-KP | 4 | Variante: cuatro géneros |
| nl | nl | 5 | Base: 4 géneros + narrativa extendida |
| nl | nl-NL | 4 | Variante: cuatro géneros |
| nl | nl-BE | 4 | Variante: cuatro géneros |
| hi | hi | 5 | Base: 4 géneros + narrativa extendida |
| hi | hi-IN | 4 | Variante: cuatro géneros |
| bn | bn | 5 | Base: 4 géneros + narrativa extendida |
| bn | bn-BD | 4 | Variante: cuatro géneros |
| bn | bn-IN | 4 | Variante: cuatro géneros |
| ur | ur | 5 | Base: 4 géneros + narrativa extendida |
| ur | ur-PK | 4 | Variante: cuatro géneros |
| ur | ur-IN | 4 | Variante: cuatro géneros |
| tr | tr | 5 | Base: 4 géneros + narrativa extendida |
| tr | tr-TR | 4 | Variante: cuatro géneros |
| pl | pl | 5 | Base: 4 géneros + narrativa extendida |
| pl | pl-PL | 4 | Variante: cuatro géneros |
| sv | sv | 5 | Base: 4 géneros + narrativa extendida |
| sv | sv-SE | 4 | Variante: cuatro géneros |
| sv | sv-FI | 4 | Variante: cuatro géneros |
| fa | fa | 5 | Base: 4 géneros + narrativa extendida |
| fa | fa-IR | 4 | Variante: cuatro géneros |
| fa | fa-AF | 4 | Variante: cuatro géneros |
| id | id | 5 | Base: 4 géneros + narrativa extendida |
| id | id-ID | 4 | Variante: cuatro géneros |
| vi | vi | 5 | Base: 4 géneros + narrativa extendida |
| vi | vi-VN | 4 | Variante: cuatro géneros |
| el | el | 5 | Base: 4 géneros + narrativa extendida |
| el | el-GR | 4 | Variante: cuatro géneros |
| el | el-CY | 4 | Variante: cuatro géneros |
| he | he | 5 | Base: 4 géneros + narrativa extendida |
| he | he-IL | 4 | Variante: cuatro géneros |
| uk | uk | 5 | Base: 4 géneros + narrativa extendida |
| uk | uk-UA | 4 | Variante: cuatro géneros |
| ro | ro | 5 | Base: 4 géneros + narrativa extendida |
| ro | ro-RO | 4 | Variante: cuatro géneros |
| ro | ro-MD | 4 | Variante: cuatro géneros |
| cs | cs | 5 | Base: 4 géneros + narrativa extendida |
| cs | cs-CZ | 4 | Variante: cuatro géneros |
| th | th | 5 | Base: 4 géneros + narrativa extendida |
| th | th-TH | 4 | Variante: cuatro géneros |
| da | da | 5 | Base: 4 géneros + narrativa extendida |
| da | da-DK | 4 | Variante: cuatro géneros |
| no | no | 5 | Base: 4 géneros + narrativa extendida |
| no | no-NO | 4 | Variante: cuatro géneros |
| no | nb | 4 | Variante: cuatro géneros |
| no | nb-NO | 4 | Variante: cuatro géneros |
| no | nn | 4 | Variante: cuatro géneros |
| no | nn-NO | 4 | Variante: cuatro géneros |
| ta | ta | 5 | Base: 4 géneros + narrativa extendida |
| ta | ta-IN | 4 | Variante: cuatro géneros |
| ta | ta-LK | 4 | Variante: cuatro géneros |
| ta | ta-SG | 4 | Variante: cuatro géneros |

Las narraciones largas se conservaron como entradas independientes con offsets UTF-16 trazables. El procesador aplica las mismas capas y presupuestos que al resto del corpus. Los mínimos de longitud de validación respetan las diferencias de densidad entre escrituras: no usan un único umbral de puntos de código que penalice indebidamente a CJK.

**CI DATA-58 pendiente** al registrar esta sección. No declarar los 418 recorridos completos hasta confirmar la suite y el resumen del observador.

---

## DATA-57 — cuatro géneros originales por cada uno de los 97 tags

El lote vigente tiene **388 escritos únicos**, cuatro por cada tag BCP 47 del catálogo:
- 30 códigos base × 4 géneros = 120 escritos.
- 67 variantes regionales adicionales × 4 géneros = 268 escritos.

| Idioma base | Tag | Documentos | Géneros del tag |
|---|---|---:|---|
| en | en | 4 | Base: prosa, diálogo, descripción, carta |
| zh | zh | 4 | Base: prosa, diálogo, descripción, carta |
| es | es | 4 | Base: prosa, diálogo, descripción, carta |
| fr | fr | 4 | Base: prosa, diálogo, descripción, carta |
| de | de | 4 | Base: prosa, diálogo, descripción, carta |
| ru | ru | 4 | Base: prosa, diálogo, descripción, carta |
| ja | ja | 4 | Base: prosa, diálogo, descripción, carta |
| pt | pt | 4 | Base: prosa, diálogo, descripción, carta |
| it | it | 4 | Base: prosa, diálogo, descripción, carta |
| ar | ar | 4 | Base: prosa, diálogo, descripción, carta |
| ko | ko | 4 | Base: prosa, diálogo, descripción, carta |
| nl | nl | 4 | Base: prosa, diálogo, descripción, carta |
| hi | hi | 4 | Base: prosa, diálogo, descripción, carta |
| bn | bn | 4 | Base: prosa, diálogo, descripción, carta |
| ur | ur | 4 | Base: prosa, diálogo, descripción, carta |
| tr | tr | 4 | Base: prosa, diálogo, descripción, carta |
| pl | pl | 4 | Base: prosa, diálogo, descripción, carta |
| sv | sv | 4 | Base: prosa, diálogo, descripción, carta |
| fa | fa | 4 | Base: prosa, diálogo, descripción, carta |
| id | id | 4 | Base: prosa, diálogo, descripción, carta |
| vi | vi | 4 | Base: prosa, diálogo, descripción, carta |
| el | el | 4 | Base: prosa, diálogo, descripción, carta |
| he | he | 4 | Base: prosa, diálogo, descripción, carta |
| uk | uk | 4 | Base: prosa, diálogo, descripción, carta |
| ro | ro | 4 | Base: prosa, diálogo, descripción, carta |
| cs | cs | 4 | Base: prosa, diálogo, descripción, carta |
| th | th | 4 | Base: prosa, diálogo, descripción, carta |
| da | da | 4 | Base: prosa, diálogo, descripción, carta |
| no | no | 4 | Base: prosa, diálogo, descripción, carta |
| ta | ta | 4 | Base: prosa, diálogo, descripción, carta |
| en | en-US | 4 | Variante: escena, diálogo, descripción, carta |
| en | en-GB | 4 | Variante: escena, diálogo, descripción, carta |
| en | en-CA | 4 | Variante: escena, diálogo, descripción, carta |
| en | en-AU | 4 | Variante: escena, diálogo, descripción, carta |
| zh | zh-Hans | 4 | Variante: escena, diálogo, descripción, carta |
| zh | zh-Hant | 4 | Variante: escena, diálogo, descripción, carta |
| zh | zh-Hans-CN | 4 | Variante: escena, diálogo, descripción, carta |
| zh | zh-Hant-TW | 4 | Variante: escena, diálogo, descripción, carta |
| zh | zh-Hant-HK | 4 | Variante: escena, diálogo, descripción, carta |
| zh | zh-CN | 4 | Variante: escena, diálogo, descripción, carta |
| zh | zh-TW | 4 | Variante: escena, diálogo, descripción, carta |
| zh | zh-HK | 4 | Variante: escena, diálogo, descripción, carta |
| es | es-ES | 4 | Variante: escena, diálogo, descripción, carta |
| es | es-MX | 4 | Variante: escena, diálogo, descripción, carta |
| es | es-AR | 4 | Variante: escena, diálogo, descripción, carta |
| es | es-419 | 4 | Variante: escena, diálogo, descripción, carta |
| fr | fr-FR | 4 | Variante: escena, diálogo, descripción, carta |
| fr | fr-CA | 4 | Variante: escena, diálogo, descripción, carta |
| fr | fr-BE | 4 | Variante: escena, diálogo, descripción, carta |
| de | de-DE | 4 | Variante: escena, diálogo, descripción, carta |
| de | de-AT | 4 | Variante: escena, diálogo, descripción, carta |
| de | de-CH | 4 | Variante: escena, diálogo, descripción, carta |
| ru | ru-RU | 4 | Variante: escena, diálogo, descripción, carta |
| ru | ru-UA | 4 | Variante: escena, diálogo, descripción, carta |
| ja | ja-JP | 4 | Variante: escena, diálogo, descripción, carta |
| pt | pt-BR | 4 | Variante: escena, diálogo, descripción, carta |
| pt | pt-PT | 4 | Variante: escena, diálogo, descripción, carta |
| it | it-IT | 4 | Variante: escena, diálogo, descripción, carta |
| it | it-CH | 4 | Variante: escena, diálogo, descripción, carta |
| ar | ar-EG | 4 | Variante: escena, diálogo, descripción, carta |
| ar | ar-SA | 4 | Variante: escena, diálogo, descripción, carta |
| ar | ar-MA | 4 | Variante: escena, diálogo, descripción, carta |
| ar | ar-AE | 4 | Variante: escena, diálogo, descripción, carta |
| ko | ko-KR | 4 | Variante: escena, diálogo, descripción, carta |
| ko | ko-KP | 4 | Variante: escena, diálogo, descripción, carta |
| nl | nl-NL | 4 | Variante: escena, diálogo, descripción, carta |
| nl | nl-BE | 4 | Variante: escena, diálogo, descripción, carta |
| hi | hi-IN | 4 | Variante: escena, diálogo, descripción, carta |
| bn | bn-BD | 4 | Variante: escena, diálogo, descripción, carta |
| bn | bn-IN | 4 | Variante: escena, diálogo, descripción, carta |
| ur | ur-PK | 4 | Variante: escena, diálogo, descripción, carta |
| ur | ur-IN | 4 | Variante: escena, diálogo, descripción, carta |
| tr | tr-TR | 4 | Variante: escena, diálogo, descripción, carta |
| pl | pl-PL | 4 | Variante: escena, diálogo, descripción, carta |
| sv | sv-SE | 4 | Variante: escena, diálogo, descripción, carta |
| sv | sv-FI | 4 | Variante: escena, diálogo, descripción, carta |
| fa | fa-IR | 4 | Variante: escena, diálogo, descripción, carta |
| fa | fa-AF | 4 | Variante: escena, diálogo, descripción, carta |
| id | id-ID | 4 | Variante: escena, diálogo, descripción, carta |
| vi | vi-VN | 4 | Variante: escena, diálogo, descripción, carta |
| el | el-GR | 4 | Variante: escena, diálogo, descripción, carta |
| el | el-CY | 4 | Variante: escena, diálogo, descripción, carta |
| he | he-IL | 4 | Variante: escena, diálogo, descripción, carta |
| uk | uk-UA | 4 | Variante: escena, diálogo, descripción, carta |
| ro | ro-RO | 4 | Variante: escena, diálogo, descripción, carta |
| ro | ro-MD | 4 | Variante: escena, diálogo, descripción, carta |
| cs | cs-CZ | 4 | Variante: escena, diálogo, descripción, carta |
| th | th-TH | 4 | Variante: escena, diálogo, descripción, carta |
| da | da-DK | 4 | Variante: escena, diálogo, descripción, carta |
| no | no-NO | 4 | Variante: escena, diálogo, descripción, carta |
| no | nb | 4 | Variante: escena, diálogo, descripción, carta |
| no | nb-NO | 4 | Variante: escena, diálogo, descripción, carta |
| no | nn | 4 | Variante: escena, diálogo, descripción, carta |
| no | nn-NO | 4 | Variante: escena, diálogo, descripción, carta |
| ta | ta-IN | 4 | Variante: escena, diálogo, descripción, carta |
| ta | ta-LK | 4 | Variante: escena, diálogo, descripción, carta |
| ta | ta-SG | 4 | Variante: escena, diálogo, descripción, carta |

El validador comprueba que cada tag tiene exactamente cuatro documentos y que los cuatro géneros corresponden a su categoría base o regional. El contenido está compuesto directamente para el tag declarado: no se ha retaggeado el texto base ni usado una semilla traducida entre idiomas.

**Procedencia:** contenido original del proyecto creado con asistencia de IA; no se presenta como humano ni gold. Cuatro muestras por tag permiten ampliar la prueba de preparación, pero no certifican por sí solas toda la gramática, el vocabulario o los registros de una variante.

CI DATA-57 se encuentra en ejecución al escribir esta matriz. Las cifras de extracción completa se actualizarán una vez concluya el test integrado de los 388 textos.

---

## DATA-56 — cobertura de escritos por variante (estado actual)

El corpus vigente contiene **254 escritos únicos**. Cada código base tiene cuatro géneros; cada una de las 67 variantes regionales adicionales tiene una escena y un diálogo propios. La matriz de 97 tags queda así:

| Idioma base | Tag | Documentos | Tipo de muestra |
|---|---|---:|---|
| en | en | 4 | Base · 4 géneros |
| en | en-US | 2 | Variante · escena + diálogo |
| en | en-GB | 2 | Variante · escena + diálogo |
| en | en-CA | 2 | Variante · escena + diálogo |
| en | en-AU | 2 | Variante · escena + diálogo |
| zh | zh | 4 | Base · 4 géneros |
| zh | zh-Hans | 2 | Variante · escena + diálogo |
| zh | zh-Hant | 2 | Variante · escena + diálogo |
| zh | zh-Hans-CN | 2 | Variante · escena + diálogo |
| zh | zh-Hant-TW | 2 | Variante · escena + diálogo |
| zh | zh-Hant-HK | 2 | Variante · escena + diálogo |
| zh | zh-CN | 2 | Variante · escena + diálogo |
| zh | zh-TW | 2 | Variante · escena + diálogo |
| zh | zh-HK | 2 | Variante · escena + diálogo |
| es | es | 4 | Base · 4 géneros |
| es | es-ES | 2 | Variante · escena + diálogo |
| es | es-MX | 2 | Variante · escena + diálogo |
| es | es-AR | 2 | Variante · escena + diálogo |
| es | es-419 | 2 | Variante · escena + diálogo |
| fr | fr | 4 | Base · 4 géneros |
| fr | fr-FR | 2 | Variante · escena + diálogo |
| fr | fr-CA | 2 | Variante · escena + diálogo |
| fr | fr-BE | 2 | Variante · escena + diálogo |
| de | de | 4 | Base · 4 géneros |
| de | de-DE | 2 | Variante · escena + diálogo |
| de | de-AT | 2 | Variante · escena + diálogo |
| de | de-CH | 2 | Variante · escena + diálogo |
| ru | ru | 4 | Base · 4 géneros |
| ru | ru-RU | 2 | Variante · escena + diálogo |
| ru | ru-UA | 2 | Variante · escena + diálogo |
| ja | ja | 4 | Base · 4 géneros |
| ja | ja-JP | 2 | Variante · escena + diálogo |
| pt | pt | 4 | Base · 4 géneros |
| pt | pt-BR | 2 | Variante · escena + diálogo |
| pt | pt-PT | 2 | Variante · escena + diálogo |
| it | it | 4 | Base · 4 géneros |
| it | it-IT | 2 | Variante · escena + diálogo |
| it | it-CH | 2 | Variante · escena + diálogo |
| ar | ar | 4 | Base · 4 géneros |
| ar | ar-EG | 2 | Variante · escena + diálogo |
| ar | ar-SA | 2 | Variante · escena + diálogo |
| ar | ar-MA | 2 | Variante · escena + diálogo |
| ar | ar-AE | 2 | Variante · escena + diálogo |
| ko | ko | 4 | Base · 4 géneros |
| ko | ko-KR | 2 | Variante · escena + diálogo |
| ko | ko-KP | 2 | Variante · escena + diálogo |
| nl | nl | 4 | Base · 4 géneros |
| nl | nl-NL | 2 | Variante · escena + diálogo |
| nl | nl-BE | 2 | Variante · escena + diálogo |
| hi | hi | 4 | Base · 4 géneros |
| hi | hi-IN | 2 | Variante · escena + diálogo |
| bn | bn | 4 | Base · 4 géneros |
| bn | bn-BD | 2 | Variante · escena + diálogo |
| bn | bn-IN | 2 | Variante · escena + diálogo |
| ur | ur | 4 | Base · 4 géneros |
| ur | ur-PK | 2 | Variante · escena + diálogo |
| ur | ur-IN | 2 | Variante · escena + diálogo |
| tr | tr | 4 | Base · 4 géneros |
| tr | tr-TR | 2 | Variante · escena + diálogo |
| pl | pl | 4 | Base · 4 géneros |
| pl | pl-PL | 2 | Variante · escena + diálogo |
| sv | sv | 4 | Base · 4 géneros |
| sv | sv-SE | 2 | Variante · escena + diálogo |
| sv | sv-FI | 2 | Variante · escena + diálogo |
| fa | fa | 4 | Base · 4 géneros |
| fa | fa-IR | 2 | Variante · escena + diálogo |
| fa | fa-AF | 2 | Variante · escena + diálogo |
| id | id | 4 | Base · 4 géneros |
| id | id-ID | 2 | Variante · escena + diálogo |
| vi | vi | 4 | Base · 4 géneros |
| vi | vi-VN | 2 | Variante · escena + diálogo |
| el | el | 4 | Base · 4 géneros |
| el | el-GR | 2 | Variante · escena + diálogo |
| el | el-CY | 2 | Variante · escena + diálogo |
| he | he | 4 | Base · 4 géneros |
| he | he-IL | 2 | Variante · escena + diálogo |
| uk | uk | 4 | Base · 4 géneros |
| uk | uk-UA | 2 | Variante · escena + diálogo |
| ro | ro | 4 | Base · 4 géneros |
| ro | ro-RO | 2 | Variante · escena + diálogo |
| ro | ro-MD | 2 | Variante · escena + diálogo |
| cs | cs | 4 | Base · 4 géneros |
| cs | cs-CZ | 2 | Variante · escena + diálogo |
| th | th | 4 | Base · 4 géneros |
| th | th-TH | 2 | Variante · escena + diálogo |
| da | da | 4 | Base · 4 géneros |
| da | da-DK | 2 | Variante · escena + diálogo |
| no | no | 4 | Base · 4 géneros |
| no | no-NO | 2 | Variante · escena + diálogo |
| no | nb | 2 | Variante · escena + diálogo |
| no | nb-NO | 2 | Variante · escena + diálogo |
| no | nn | 2 | Variante · escena + diálogo |
| no | nn-NO | 2 | Variante · escena + diálogo |
| ta | ta | 4 | Base · 4 géneros |
| ta | ta-IN | 2 | Variante · escena + diálogo |
| ta | ta-LK | 2 | Variante · escena + diálogo |
| ta | ta-SG | 2 | Variante · escena + diálogo |

**Cobertura de muestras:** 97/97 tags. Los 254 documentos tienen IDs y fuentes separados, y el validador exige cuatro géneros base y dos géneros de variante. No se considera que una o dos muestras certifiquen toda la gramática o dialecto de la variante; el estado continúa siendo muestra presente, no dialecto certificado.

CI DATA-56 se registrará aquí cuando concluya la suite del lote de 254 documentos.

---

## DATA-55 — presencia de escritos en cada uno de los 97 tags

El lote ahora contiene 187 escritos únicos distribuidos en todos los tags del catálogo local. Cada código base tiene cuatro géneros (120 escritos en total); cada una de las 67 variantes adicionales tiene una escena original propia (67 escritos). Cada variante se valida contra el idioma base al que está vinculada.

| Idioma base | Tag | Documentos | Tipo de muestra |
|---|---|---:|---|
| en | en | 4 | Base · 4 géneros |
| en | en-US | 1 | Variante · escena original |
| en | en-GB | 1 | Variante · escena original |
| en | en-CA | 1 | Variante · escena original |
| en | en-AU | 1 | Variante · escena original |
| zh | zh | 4 | Base · 4 géneros |
| zh | zh-Hans | 1 | Variante · escena original |
| zh | zh-Hant | 1 | Variante · escena original |
| zh | zh-Hans-CN | 1 | Variante · escena original |
| zh | zh-Hant-TW | 1 | Variante · escena original |
| zh | zh-Hant-HK | 1 | Variante · escena original |
| zh | zh-CN | 1 | Variante · escena original |
| zh | zh-TW | 1 | Variante · escena original |
| zh | zh-HK | 1 | Variante · escena original |
| es | es | 4 | Base · 4 géneros |
| es | es-ES | 1 | Variante · escena original |
| es | es-MX | 1 | Variante · escena original |
| es | es-AR | 1 | Variante · escena original |
| es | es-419 | 1 | Variante · escena original |
| fr | fr | 4 | Base · 4 géneros |
| fr | fr-FR | 1 | Variante · escena original |
| fr | fr-CA | 1 | Variante · escena original |
| fr | fr-BE | 1 | Variante · escena original |
| de | de | 4 | Base · 4 géneros |
| de | de-DE | 1 | Variante · escena original |
| de | de-AT | 1 | Variante · escena original |
| de | de-CH | 1 | Variante · escena original |
| ru | ru | 4 | Base · 4 géneros |
| ru | ru-RU | 1 | Variante · escena original |
| ru | ru-UA | 1 | Variante · escena original |
| ja | ja | 4 | Base · 4 géneros |
| ja | ja-JP | 1 | Variante · escena original |
| pt | pt | 4 | Base · 4 géneros |
| pt | pt-BR | 1 | Variante · escena original |
| pt | pt-PT | 1 | Variante · escena original |
| it | it | 4 | Base · 4 géneros |
| it | it-IT | 1 | Variante · escena original |
| it | it-CH | 1 | Variante · escena original |
| ar | ar | 4 | Base · 4 géneros |
| ar | ar-EG | 1 | Variante · escena original |
| ar | ar-SA | 1 | Variante · escena original |
| ar | ar-MA | 1 | Variante · escena original |
| ar | ar-AE | 1 | Variante · escena original |
| ko | ko | 4 | Base · 4 géneros |
| ko | ko-KR | 1 | Variante · escena original |
| ko | ko-KP | 1 | Variante · escena original |
| nl | nl | 4 | Base · 4 géneros |
| nl | nl-NL | 1 | Variante · escena original |
| nl | nl-BE | 1 | Variante · escena original |
| hi | hi | 4 | Base · 4 géneros |
| hi | hi-IN | 1 | Variante · escena original |
| bn | bn | 4 | Base · 4 géneros |
| bn | bn-BD | 1 | Variante · escena original |
| bn | bn-IN | 1 | Variante · escena original |
| ur | ur | 4 | Base · 4 géneros |
| ur | ur-PK | 1 | Variante · escena original |
| ur | ur-IN | 1 | Variante · escena original |
| tr | tr | 4 | Base · 4 géneros |
| tr | tr-TR | 1 | Variante · escena original |
| pl | pl | 4 | Base · 4 géneros |
| pl | pl-PL | 1 | Variante · escena original |
| sv | sv | 4 | Base · 4 géneros |
| sv | sv-SE | 1 | Variante · escena original |
| sv | sv-FI | 1 | Variante · escena original |
| fa | fa | 4 | Base · 4 géneros |
| fa | fa-IR | 1 | Variante · escena original |
| fa | fa-AF | 1 | Variante · escena original |
| id | id | 4 | Base · 4 géneros |
| id | id-ID | 1 | Variante · escena original |
| vi | vi | 4 | Base · 4 géneros |
| vi | vi-VN | 1 | Variante · escena original |
| el | el | 4 | Base · 4 géneros |
| el | el-GR | 1 | Variante · escena original |
| el | el-CY | 1 | Variante · escena original |
| he | he | 4 | Base · 4 géneros |
| he | he-IL | 1 | Variante · escena original |
| uk | uk | 4 | Base · 4 géneros |
| uk | uk-UA | 1 | Variante · escena original |
| ro | ro | 4 | Base · 4 géneros |
| ro | ro-RO | 1 | Variante · escena original |
| ro | ro-MD | 1 | Variante · escena original |
| cs | cs | 4 | Base · 4 géneros |
| cs | cs-CZ | 1 | Variante · escena original |
| th | th | 4 | Base · 4 géneros |
| th | th-TH | 1 | Variante · escena original |
| da | da | 4 | Base · 4 géneros |
| da | da-DK | 1 | Variante · escena original |
| no | no | 4 | Base · 4 géneros |
| no | no-NO | 1 | Variante · escena original |
| no | nb | 1 | Variante · escena original |
| no | nb-NO | 1 | Variante · escena original |
| no | nn | 1 | Variante · escena original |
| no | nn-NO | 1 | Variante · escena original |
| ta | ta | 4 | Base · 4 géneros |
| ta | ta-IN | 1 | Variante · escena original |
| ta | ta-LK | 1 | Variante · escena original |
| ta | ta-SG | 1 | Variante · escena original |

**CI 46824257164:** 97/97 tags con muestra presente; 187/187 documentos completos, 0 parciales, 32.670 unidades procesadas, 0 conflictos de escritura/dirección, suite Área 2 1.021/1.021 pass. Build/typecheck de Área 2 y auditoría QA 30/97 success.

El estado de cobertura es **muestra presente, no dialecto certificado**. Una escena independiente y procesada no acredita por sí sola la naturalidad, gramática, léxico o registros completos de una variante. La próxima ampliación es añadir más textos y géneros independientes por tag y mejorar las señales regionales del procesador, sin reetiquetar ni traducir las piezas base.

---

## DATA-54 — cuatro géneros originales por idioma base

El lote vigente contiene **120 escritos independientes**: cada uno de los 30 idiomas tiene una pieza narrativa, un diálogo, una descripción de entorno y una carta. Los nuevos textos se compusieron directamente en el idioma declarado, sin traducción de una semilla compartida.

| Idioma | Prosa narrativa | Diálogo | Descripción | Carta | Total |
|---|---:|---:|---:|---:|---:|
| en | 1 | 1 | 1 | 1 | 4 |
| zh | 1 | 1 | 1 | 1 | 4 |
| es | 1 | 1 | 1 | 1 | 4 |
| fr | 1 | 1 | 1 | 1 | 4 |
| de | 1 | 1 | 1 | 1 | 4 |
| ru | 1 | 1 | 1 | 1 | 4 |
| ja | 1 | 1 | 1 | 1 | 4 |
| pt | 1 | 1 | 1 | 1 | 4 |
| it | 1 | 1 | 1 | 1 | 4 |
| ar | 1 | 1 | 1 | 1 | 4 |
| ko | 1 | 1 | 1 | 1 | 4 |
| nl | 1 | 1 | 1 | 1 | 4 |
| hi | 1 | 1 | 1 | 1 | 4 |
| bn | 1 | 1 | 1 | 1 | 4 |
| ur | 1 | 1 | 1 | 1 | 4 |
| tr | 1 | 1 | 1 | 1 | 4 |
| pl | 1 | 1 | 1 | 1 | 4 |
| sv | 1 | 1 | 1 | 1 | 4 |
| fa | 1 | 1 | 1 | 1 | 4 |
| id | 1 | 1 | 1 | 1 | 4 |
| vi | 1 | 1 | 1 | 1 | 4 |
| el | 1 | 1 | 1 | 1 | 4 |
| he | 1 | 1 | 1 | 1 | 4 |
| uk | 1 | 1 | 1 | 1 | 4 |
| ro | 1 | 1 | 1 | 1 | 4 |
| cs | 1 | 1 | 1 | 1 | 4 |
| th | 1 | 1 | 1 | 1 | 4 |
| da | 1 | 1 | 1 | 1 | 4 |
| no | 1 | 1 | 1 | 1 | 4 |
| ta | 1 | 1 | 1 | 1 | 4 |

- 30/30 idiomas representados.
- 120/120 IDs de documento y fuente esperados; 120 textos únicos en la comprobación de integridad del lote.
- Las cuatro clases se procesan por `prepare-written-corpus-30` mediante `acquireSourceText`.
- Clasificación: contenido propio asistido por IA; no se declara autoría humana ni gold.
- La CI específica de esta ampliación está pendiente de resultado en el momento de registrar este bloque. No contar las extracciones como completas hasta confirmar su ejecución.

**Siguiente brecha:** 97 tags de variante. Todavía no se consideran cubiertos; se necesitan escritos independientes por tag, no texto base reetiquetado ni traducción.

---

## DATA-53 — cobertura de escritos originales preparados

**WRITTEN-DATA-30: 30/30 idiomas base con escritos originales propios**. El lote contiene 60 documentos únicos: un texto narrativo (`literary-corpus`) y un diálogo (`dialogue-corpus`) por idioma. Todos se compusieron directamente en la lengua declarada; no se tradujo una semilla común ni se reutilizó el mismo escrito entre idiomas.

| Idioma base | Narrativo | Diálogo | Documentos | Preparación integrada |
|---|---:|---:|---:|---|
| en | 1 | 1 | 2/2 | 2/2 completas |
| zh | 1 | 1 | 2/2 | 2/2 completas |
| es | 1 | 1 | 2/2 | 2/2 completas |
| fr | 1 | 1 | 2/2 | 2/2 completas |
| de | 1 | 1 | 2/2 | 2/2 completas |
| ru | 1 | 1 | 2/2 | 2/2 completas |
| ja | 1 | 1 | 2/2 | 2/2 completas |
| pt | 1 | 1 | 2/2 | 2/2 completas |
| it | 1 | 1 | 2/2 | 2/2 completas |
| ar | 1 | 1 | 2/2 | 2/2 completas |
| ko | 1 | 1 | 2/2 | 2/2 completas |
| nl | 1 | 1 | 2/2 | 2/2 completas |
| hi | 1 | 1 | 2/2 | 2/2 completas |
| bn | 1 | 1 | 2/2 | 2/2 completas |
| ur | 1 | 1 | 2/2 | 2/2 completas |
| tr | 1 | 1 | 2/2 | 2/2 completas |
| pl | 1 | 1 | 2/2 | 2/2 completas |
| sv | 1 | 1 | 2/2 | 2/2 completas |
| fa | 1 | 1 | 2/2 | 2/2 completas |
| id | 1 | 1 | 2/2 | 2/2 completas |
| vi | 1 | 1 | 2/2 | 2/2 completas |
| el | 1 | 1 | 2/2 | 2/2 completas |
| he | 1 | 1 | 2/2 | 2/2 completas |
| uk | 1 | 1 | 2/2 | 2/2 completas |
| ro | 1 | 1 | 2/2 | 2/2 completas |
| cs | 1 | 1 | 2/2 | 2/2 completas |
| th | 1 | 1 | 2/2 | 2/2 completas |
| da | 1 | 1 | 2/2 | 2/2 completas |
| no | 1 | 1 | 2/2 | 2/2 completas |
| ta | 1 | 1 | 2/2 | 2/2 completas |

**Validación:** [CI 46822239354](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46822239354) ejecutó el observador para los 60 documentos: 60 completos, 0 parciales, 12.252 unidades procesadas, 0 conflictos de escritura y 0 conflictos de dirección. Suite Área 2 1.021/1.021 pass; build/typecheck Área 2 success.

**Clasificación:** contenido original de proyecto creado con asistencia de IA, no autoría humana ni gold. No se incluye material de terceros. No se necesita certificación humana para producir y procesar este corpus propio. WRITTEN-DATA-30 mide disponibilidad y preparación técnica del contenido de proyecto; no reemplaza ni falsifica puertas independientes que midan corpus humano o evaluación gold.

**Cobertura no incluida todavía:** las 97 variantes/regional tags no se consideran cubiertas por este lote, porque estos 60 documentos usan los 30 códigos base. Próximo paso: componer escritos independientes por variante y ampliar longitud, géneros y registros.

---

# MATRIZ MAESTRA DE COBERTURA LINGÜÍSTICA — 30 IDIOMAS
**Matriz operativa de Carpeta 2:** adquisición, perfiles, extracción de señales y datasets propios en 30 idiomas. La integración posterior con otras áreas no es condición de desarrollo.
**Estado actual:** la matriz separa funcionamiento técnico del runtime (RUNTIME-30), disponibilidad de paquetes reales (G-DATA-30) y validación integral con corpus revisado (G-EXTRACT-30). Estar operativo en la capa de superficie no significa que un idioma esté validado lingüísticamente.

## 0. Prioridad P0 y seguimiento de las puertas 30/30

**Secuencia de Carpeta 2:** perfil ejecutable por idioma → extracción de señales desde texto fuente → adquisición integral evaluada con textos autorizados, variantes, anotación, revisión y métricas. No hay puerta previa de otra carpeta para el desarrollo de 2/. Ver [PRIORIDAD_REAL_INCLUSION_FUNCIONAL_30_IDIOMAS.md](PRIORIDAD_REAL_INCLUSION_FUNCIONAL_30_IDIOMAS.md).

**Estado de corte documentado al 2026-12-02:**
- PROFILE-30: **30/30 perfiles propios** implementados y consumidos por los extractores (DATA-40).
- PROFILE-CHECK-30: pruebas técnicas de escritura, dirección y estrategia de unidades en 30/30 códigos base; fixtures sintéticos, no corpus empírico.
- RUNTIME-30 (adquisición superficial por DAG, códigos base): **30/30 OPERATIVO** con DATA-52 y CI del mismo snapshot.
- G-DATA-30: **0/30 paquetes completos acreditados**; los recursos candidatos/metadatos no cuentan como adquisición.
- G-EXTRACT-30 integral: **0/30** con corpus humano/gold, anotación, revisión competente y métricas por idioma/variante/familia.
- Interpretación: **BLOQUEADA** hasta que G-DATA-30 y G-EXTRACT-30 estén aprobadas individualmente en 30/30.

## 0.1. Nuevo seguimiento de funcionamiento real — RUNTIME-30

**Orden del propietario:** hacer que el programa trabaje efectivamente con los 30 idiomas, no solo que admita sus códigos. El criterio de inclusión, el orden de implementación y las reglas permanentes están definidos en [PRIORIDAD_REAL_INCLUSION_FUNCIONAL_30_IDIOMAS.md](PRIORIDAD_REAL_INCLUSION_FUNCIONAL_30_IDIOMAS.md).

**Corte 2026-12-02: RUNTIME-30 = 30/30 para el recorrido técnico de adquisición de superficie en los códigos base.** DATA-52 conecta el observador a la ejecución DAG, consume los 30 perfiles base de DATA-40 y produce señales por documento. Esta cifra tiene alcance explícito: no acredita reglas completas para los 97 tags BCP 47, corpus humano ni extracción narrativa integral.

El test de ejecución procesa una muestra por cada código base y comprueba perfil de script/dirección, escritura observada compatible, estrategia de unidades por idioma, capas concretas de observación y spans/reconstrucción UTF-16. La CI correspondiente pasó build/typecheck, 1.019/1.019 pruebas de Área 2, auditoría técnica QA 30/97, 1.559/1.559 pruebas de Área 3 y 16/16 integraciones 2→3 en el mismo snapshot.

Los tags regionales no especializados continúan con fallback explícito de reglas base/not-profiled; ocho tags chinos cuentan con una señal interna limitada de simplificado/tradicional. No declarar que las 97 variantes tienen perfil regional propio por aceptar el tag.

Un idioma suma RUNTIME-30 cuando el programa procesa entrada de ese idioma por el recorrido integrado, ejecuta reglas específicas de escritura/variante, extrae señales concretas, preserva spans/offsets UTF-16, declara omisiones y límites, tiene pruebas individuales y de integración, y pasa build/typecheck/tests en el mismo commit. Una prueba que solo reconstruye el texto o confirma que el código es aceptado no basta.

RUNTIME-30 mide implementación operativa de ingeniería. No sustituye G-DATA-30 (paquetes reales de recursos lingüísticos) ni G-EXTRACT-30 (validación empírica integral con corpus, revisión y métricas). Los tres contadores deben permanecer separados. No actualizar a OPERATIVO por una lista, perfil vacío, fixtures aislados o documentación.


| N.º | Idioma | Código base | RUNTIME-30: funcionamiento integrado | G-DATA-30: paquete | G-EXTRACT-30: extracción | Interpretación |
|---:|---|---|---|---|---|---|
| 1 | Inglés | `en` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PARCIAL (no validado) | BLOQUEADA |
| 2 | Chino mandarín | `zh` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 3 | Español | `es` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PARCIAL (no validado) | BLOQUEADA |
| 4 | Francés | `fr` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 5 | Alemán | `de` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 6 | Ruso | `ru` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 7 | Japonés | `ja` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 8 | Portugués | `pt` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PARCIAL (no validado) | BLOQUEADA |
| 9 | Italiano | `it` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 10 | Árabe | `ar` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 11 | Coreano | `ko` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 12 | Neerlandés (holandés) | `nl` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 13 | Hindi | `hi` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 14 | Bengalí | `bn` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 15 | Urdu | `ur` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 16 | Turco | `tr` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 17 | Polaco | `pl` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 18 | Sueco | `sv` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 19 | Persa (farsi) | `fa` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 20 | Indonesio | `id` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 21 | Vietnamita | `vi` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 22 | Griego | `el` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 23 | Hebreo | `he` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 24 | Ucraniano | `uk` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 25 | Rumano | `ro` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 26 | Checo | `cs` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 27 | Tailandés | `th` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 28 | Danés | `da` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 29 | Noruego | `no` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |
| 30 | Tamil | `ta` | OPERATIVO (DATA-52: superficie base) | PENDIENTE | PENDIENTE | BLOQUEADA |

**Cómo actualizar:** cambiar un idioma a VALIDADO solo al enlazar su paquete/recurso autorizado, corpus/gold, pruebas ejecutadas, métricas por familia y variante, informe y CI del mismo snapshot. Para extracción parcial utilizar PARCIAL (no validado); no sumar esos casos al 30/30. Una matriz con 29/30 mantiene la Fase 2 bloqueada.

## DATA-52 — ejecución DAG de adquisición superficial en los 30 códigos base (2026-12-02)

**Estado técnico:** OPERATIVO 30/30 para la adquisición superficial. El handler nativo `source-surface-acquisition` recibe snapshots explícitos por proyecto/documento/revisión/idioma/tag, invoca los siete observadores de superficie y produce `narrative.source-surface-observations` versionado con resultados por documento. El contrato nuevo es local a Área 2 y no ensancha el `EngineLanguage` legacy ni cambia contratos de otras áreas.

Las siete capas son: escritura/dirección y rangos; grafemas; estructura; unidades textuales; límites de cita; secuencias numéricas y puntuación. Los resultados incluyen offsets UTF-16, advertencias, omisiones y parcialidad por documento. Los perfiles base difieren por escritura y estrategia (por ejemplo, sílabas vietnamitas, eojeol coreano y candidatos provisionales CJK/Thai). La comparación de idioma es contrastiva con una etiqueta declarada, no detección automática.

**CI del mismo HEAD:** `40ec48c16b009675a95efe5e849bf936deb0fabb`, [run 46819483897](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46819483897): typecheck/build 2 y 3 success; 1.019/1.019 pruebas de 2; auditoría QA 30/97 success; 1.559/1.559 pruebas de 3; integración real 2→3 16/16 success.

**No sumar a esta cifra:** la prueba utiliza fixtures técnicos sintéticos, no corpus humano. El soporte regional especializado no abarca todos los 97 tags; los tags no desarrollados quedan en fallback explícito. G-DATA-30 = 0/30, G-EXTRACT-30 integral = 0/30 y la interpretación sigue BLOQUEADA. La ruta 30/30 demuestra funcionamiento de la capa de adquisición superficial, no calidad lingüística integral, recursos reales ni validación gold.

## 0.0 Subcapacidad DATA-01 — estructura superficial del documento

**Implementación:** `src/source-structure-observations.ts` 0.1.0, integrada en `observeNarrativeSourceSurface`. **Estado:** PROTOTIPO PARCIAL, SIN VALIDACIÓN LINGÜÍSTICA.

| Señal | Qué obtiene | Límite pendiente |
|---|---|---|
| Líneas | Spans literales y CRLF/LF/CR/U+2028/U+2029 | Integrar bloques/secciones del libro canónico |
| Párrafos | Agrupación por líneas no vacías y separadores vacíos | Variantes editoriales/maquetación y géneros |
| Candidatos de oración | Segmentos por puntuación terminal y cola no terminada | Abreviaturas, elipsis, citas y convenciones regionales |
| Omisiones | Rango UTF-16 exacto al agotar presupuesto | Medición por corpus real y variante |

Los segmentos por puntuación no son análisis sintáctico ni oraciones confirmadas. Los tests son fixtures sintéticos, no corpus gold. No se promueve ningún idioma a VALIDADO; G-EXTRACT-30 sigue 0/30 integral.

## 0.1 Subcapacidad DATA-02/03 — observación inicial de superficie

**Implementación:** `src/source-surface-observations.ts` 0.1.0. **Estado:** PARCIAL / PROTOTIPO DE EXTRACCIÓN. **Ficha:** `SOURCE_SURFACE_OBSERVATIONS-0.1.0.md`.

| Señal inicial | Estado observado | Qué demuestra | Qué no demuestra |
|---|---|---|---|
| Código de idioma declarado | 30 códigos aceptados | El contrato local permite invocar el observador con cada código de la lista | Detección real del idioma, locale o variante |
| Punto de código y span UTF-16 | Implementado | Recorre texto literal y devuelve offsets de uno/dos UTF-16 units con fragmento exacto | Segmentación lingüística de palabras/tokens |
| Escritura/script | Implementación inicial por rangos | Clasifica muestras propias de las escrituras principales de los 30 códigos | Cobertura Unicode completa, dialectos, scripts adicionales y todas las variantes |
| Grafemas y span UTF-16 | Parcial / algoritmo propio 0.1.0 | Clusters literales, offsets y límites parciales con subconjunto de reglas internas | Conformidad UAX #29 completa, tablas exhaustivas y segmentación de palabras |
| Categoría y dirección fuerte aproximada | Implementación inicial | Señales básicas de letra, marca, número, espacio, puntuación, control, símbolo y dirección aproximada | UAX #9 completo ni dirección definitiva de textos mixtos |
| Presupuesto/omisiones | Implementado | Resultado parcial y rango exacto no procesado | Cobertura total de documentos cuando se agota el presupuesto |

Los tests actuales utilizan fixtures sintéticos propios (una muestra por código y casos Unicode/RTL). **No son corpus gold ni evaluación de textos reales.** Por ello no se cambia ninguna celda de G-EXTRACT-30 a VALIDADO por esta subcapacidad. El estado global sigue **0/30 integralmente validado** y la Fase 2 permanece bloqueada.

## 0.2 Subcapacidad DATA-02 — segmentación inicial de grafemas

**Implementación:** `src/grapheme-segmentation.ts` 0.1.0; integrada dentro de `observeNarrativeSourceSurface`. **Estado:** PARCIAL / ALGORITMO PROPIO CON RANGOS LIMITADOS. **Ficha:** `GRAPHEME_SEGMENTATION-0.1.0.md`.

| Señal | Resultado de código | Evidencia de prueba | Pendiente |
|---|---|---|---|
| Marcas combinantes y spans | Agrupación inicial | Devanagari, bengalí, tamil, hebreo y árabe con offsets UTF-16 | Ampliar clases/rangos y revisar variantes |
| Emoji/ZWJ/modificadores/banderas | Reglas internas aproximadas | Familias ZWJ, modificador de piel y RI en pares | Tablas Extended_Pictographic y casos de conformidad |
| Hangul | Reglas L/V/T y LV/LVT | Secuencias Jamo y sílabas | Mayor batería Unicode |
| CR/LF/controles | Reglas explícitas | CR × LF y separación de controles | Cobertura de propiedades Unicode |
| Conjunciones Indic | Subconjunto propio | Viramas comunes Devanagari/Bengali/Tamil | Más scripts, reglas y gold |
| Integración con superficie | La API devuelve ambas capas | 30 fixtures de código con reconstrucción literal | Corpus auténticos y variantes |

El estado `complete` de la operación indica que se procesó el texto bajo el subconjunto implementado; **no significa conformidad Unicode completa** ni soporte lingüístico validado. Los fixtures son sintéticos. No se promueve ningún idioma a VALIDADO y G-EXTRACT-30 sigue 0/30 integral.

## 0.3 Subcapacidad DATA-03 — unidades de texto

**Implementación:** `src/source-text-units.ts` 0.1.0, integrada en `observeNarrativeSourceSurface`. **Estado:** PROTOTIPO PARCIAL / CANDIDATOS SIN VALIDACIÓN LINGÜÍSTICA.

| Familia | Señal emitida | No equivale a |
|---|---|---|
| Mayoría de idiomas con espacios | `orthographic-token-candidate` | Palabra morfológica confirmada |
| Vietnamita (`vi`) | `syllable-candidate` | Palabra léxica |
| Coreano (`ko`) | `orthographic-token-candidate` | Segmentación morfológica de eojeol |
| Chino/japonés/tailandés (`zh/ja/th`) | Coincidencia más larga de léxico interno provisional y `unresolved-script-run` | Segmentación completa de palabras |
| Todas las estrategias | espacios/puntuación, spans UTF-16, reconstrucción literal | Interpretación, lemas, POS, morfología o sintaxis |

El léxico inicial de zh/ja/th es pequeño, interno y provisional. Los tramos desconocidos se conservan sin fragmentar. Todos los tests usan fixtures sintéticas. No se promueve ningún idioma; DATA-03 y G-EXTRACT-30 siguen sin validación integral 30/30.

## 0.4 Subcapacidad DATA-08 — límites literales de cita

**Implementación:** `src/source-quote-observations.ts` 0.1.0, expuesta de forma independiente y como `quoteBoundaries` dentro de `observeNarrativeSourceSurface` 0.3.0. **API combinada:** `observeNarrativeSourceSurface`. **Estado:** PROTOTIPO TÉCNICO PARCIAL / SIN VALIDACIÓN 30/30.

| Señal | Evidencia recuperada | Límite |
|---|---|---|
| Citas completas | Span literal, contenido, delimitadores y offsets UTF-16 | Candidato tipográfico; no identifica diálogo ni cita semántica |
| Anidamiento | Profundidad y vínculo de pareja | No resuelve cambios de voz ni atribución |
| Límites incompletos | Apertura no cerrada al final o al presupuesto | No determina causa editorial |
| Cierres huérfanos | Marca de cierre sin apertura asociada | Incidencia tipográfica candidata |
| Variantes de comillas | Subconjunto ASCII, fullwidth, curvas, guillemets y japonesas | No cubre todas las convenciones regionales |
| 30 códigos declarados | Una fixture sintética por código | No acredita idioma, locale, variante ni corpus real |

Diez grupos de pruebas focalizadas del productor y dos pruebas del agregador validan el contrato, la integración y la propagación de parcialidad. Las fixtures son sintéticas; no hay corpus gold, revisión competente ni métricas por variante. No se promueve ningún idioma a VALIDADO y G-EXTRACT-30 permanece 0/30 integral.

## 0.5 Bloqueo P0 — contrato canónico de entrada para 30 idiomas

En el snapshot actual de Área 2, `EngineLanguage` en `src/contracts.ts` sigue limitado a `es | pt | en | und`, mientras el observador de superficie admite los 30 códigos mediante `NarrativeLanguageCode` local. El agregador no está declarado todavía en `NARRATIVE_MODULE_REGISTRY` ni en los handlers incorporados. La API directa de superficie no equivale a ejecución 30/30 en el DAG.

No se registra una etapa ficticia. Se requiere una evolución coordinada/versionada de las tres copias del contrato, adaptadores y consumidores, y después registry + handler + artefacto versionado. Propuesta: `docs/PROPUESTA_CONTRATO_ENTRADA_30_IDIOMAS.md`. Hasta entonces, G-EXTRACT-30 sigue 0/30 integral.

## 0.6 DATA-EVAL-30 — evaluador propio de adquisición con corpus gold

**Módulo:** `src/source-acquisition-gold-evaluation.ts` 0.1.0. **API:** `evaluateSourceAcquisitionGold`. **Estado:** infraestructura de medición implementada; corpus auténticos todavía no incorporados.

El evaluador compara predicciones de superficie contra anotaciones gold adjudicadas en la partición test. Exige corpus creado/encargado para el proyecto, referencias de derechos/procedencia/creador, tres documentos, dos fuentes, dos géneros, train/dev/test, dos revisores y adjudicación. Comprueba revisión, idioma/tag, longitud UTF-16 y que cada excerpt gold sea exactamente el slice del snapshot. Exige una matriz exhaustiva documento test × familia; los ceros deben ser revisados y adjudicados explícitamente.

Informa TP/FP/FN, precisión, recobrado y F1 por idioma, variante y familia, sin promedios entre lenguas. Si falta una lengua aparece como `not-evaluable`; si un extractor trunca, la métrica queda parcial. La palabra `measured` indica que se ejecutó la comparación, nunca que se superó un umbral.

**Límite real:** las diez pruebas añadidas son sintéticas y validan el evaluador, no la calidad de un idioma. En la auditoría simultánea, los 30 manifiestos de Área 1 siguen con `resources: []`; no hay corpus gold reales propios disponibles. G-DATA-30 sigue 0/30 y G-EXTRACT-30 0/30. El evaluador no abre puertas y la interpretación continúa bloqueada. Ficha: `SOURCE_ACQUISITION_GOLD_EVALUATION-0.1.0.md`.

## DATA-33 — puntuación literal conectada al agregado de superficie

**Implementación:** `src/source-punctuation-observations.ts` 0.1.0 y `src/source-surface-observations.ts` 0.5.0. **Estado:** CAPA TÉCNICA CONECTADA / SIN VALIDACIÓN EMPÍRICA.

La propiedad `punctuation` del observador conjunto devuelve spans literales, código de punto, rol candidato y offsets UTF-16. El agregador ejecuta la capa sobre los 30 códigos declarados y propaga estado parcial/rango pendiente cuando se agota `maxPunctuationMarks`. Se añade una regresión para U+037E (interrogación griega) frente a U+003B ASCII.

La suite recorre una fixture técnica propia de cada uno de los 30 códigos; verifica que cada span coincide con el texto fuente. No mide precisión/recobrado, no cubre exhaustivamente variantes, no acredita corpus gold ni integración DAG. Los ejemplos son sintéticos.

No se promueve ningún idioma ni contador: **RUNTIME-30 0/30, G-DATA-30 0/30, G-EXTRACT-30 0/30**. Interpretación **BLOQUEADA**.

## 1. Catálogo
| Código | Idioma | Escritura/dirección a validar | Variantes que deben contemplarse |
| en | Inglés | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| zh | Chino mandarín | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| es | Español | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| fr | Francés | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| de | Alemán | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| ru | Ruso | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| ja | Japonés | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| pt | Portugués | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| it | Italiano | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| ar | Árabe | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| ko | Coreano | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| nl | Neerlandés (holandés) | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| hi | Hindi | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| bn | Bengalí | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| ur | Urdu | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| tr | Turco | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| pl | Polaco | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| sv | Sueco | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| fa | Persa/farsi | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| id | Indonesio | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| vi | Vietnamita | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| el | Griego | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| he | Hebreo | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| uk | Ucraniano | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| ro | Rumano | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| cs | Checo | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| th | Tailandés | Perfil propio y cinco candidatos léxicos provisionales (DATA-88); cobertura gold no acreditada | Tags presentes en corpus: `th`, `th-TH`; reglas regionales especializadas pendientes |
| da | Danés | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| no | Noruego | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |
| ta | Tamil | Perfil/script/dirección por confirmar en implementación | BCP 47 y variantes regionales pertinentes |

## 2. Estado P0 de obtención de datos por idioma (Área 2)

Estado inicial conservador: **0/30 idiomas con adquisición integral de señales validada en Área 2**. Inglés, español y portugués disponen de patrones/prototipos parciales; no cuentan como completos. Los paquetes de recursos de Área 1 se controlan de forma independiente mediante G-DATA-30.

| N.º | Código | Idioma | Recursos lingüísticos (Área 1) | Datos extraídos del texto (Área 2) | Interpretación (Área 2) |
|---:|---|---|---|---|---|
| 1 | en | Inglés | Pendiente de acreditar G-DATA-30 | Parcial experimental; no validado | Bloqueada hasta 30/30 |
| 2 | zh | Chino mandarín | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 3 | es | Español | Pendiente de acreditar G-DATA-30 | Parcial experimental; no validado | Bloqueada hasta 30/30 |
| 4 | fr | Francés | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 5 | de | Alemán | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 6 | ru | Ruso | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 7 | ja | Japonés | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 8 | pt | Portugués | Pendiente de acreditar G-DATA-30 | Parcial experimental; no validado | Bloqueada hasta 30/30 |
| 9 | it | Italiano | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 10 | ar | Árabe | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 11 | ko | Coreano | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 12 | nl | Neerlandés (holandés) | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 13 | hi | Hindi | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 14 | bn | Bengalí | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 15 | ur | Urdu | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 16 | tr | Turco | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 17 | pl | Polaco | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 18 | sv | Sueco | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 19 | fa | Persa (farsi) | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 20 | id | Indonesio | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 21 | vi | Vietnamita | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 22 | el | Griego | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 23 | he | Hebreo | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 24 | uk | Ucraniano | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 25 | ro | Rumano | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 26 | cs | Checo | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 27 | th | Tailandés | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 28 | da | Danés | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 29 | no | Noruego | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |
| 30 | ta | Tamil | Pendiente de acreditar G-DATA-30 | Pendiente; sin adquisición integral demostrada | Bloqueada hasta 30/30 |

### Familias de datos que debe obtener Área 2

| ID | Familia de datos observables | Criterio de obtención | Estado inicial |
|---|---|---|---|
| DATA-01 | Cobertura de fuente y estructura del libro | Documentos, bloques, párrafos, líneas, oraciones, orden y omisiones | PENDIENTE 30/30 |
| DATA-02 | Idioma, variante, escritura y dirección | Locale/script/RTL-LTR, texto mixto, confianza y abstención | PENDIENTE 30/30 |
| DATA-03 | Unidades y segmentación | Grafemas, tokens, palabras/unidades léxicas, segmentos y límites | PENDIENTE 30/30 |
| DATA-04 | Léxico | Formas, lemas candidatos, POS/categoría, expresiones multipalabra | PENDIENTE 30/30 |
| DATA-05 | Morfología | Flexión, derivación y rasgos, con fuente y versión | PENDIENTE 30/30 |
| DATA-06 | Estructuras gramaticales candidatas | Frases, cláusulas, constituyentes/dependencias cuando exista recurso | PENDIENTE 30/30 |
| DATA-07 | Menciones | Nombres, nominales, pronombres, descripciones, entidades, objetos y lugares como spans | PENDIENTE 30/30 |
| DATA-08 | Diálogo y discurso | Citas, turnos visibles, marcadores de habla/pensamiento y atribución explícita | PROTOTIPO TÉCNICO 0.1.0; SIN VALIDACIÓN 30/30 |
| DATA-09 | Señales de acción/evento | Verbos, predicados, perífrasis, nominalizaciones y marcadores como candidatos | PENDIENTE 30/30 |
| DATA-10 | Señales temporales/espaciales | Fechas, duraciones, deícticos, topónimos y expresiones espaciales | PENDIENTE 30/30 |
| DATA-11 | Discurso y perspectiva | Negación, modalidad, aspecto, evidencialidad, condición, rumor y cita | PENDIENTE 30/30 |
| DATA-12 | Evidencia y procedencia | Fragmento literal, UTF-16 absoluto, documento/revisión, recurso/versión y cobertura | PENDIENTE 30/30 |

El estado de cada familia se registra por idioma, variante y formato. PENDIENTE 30/30 no significa que no exista ningún prototipo: significa que falta la prueba de adquisición integral exigida para abrir G-EXTRACT-30.

### Puertas de prioridad

- **G-DATA-30 (Área 1):** paquetes lingüísticos reales, autorizados, versionados, íntegros y disponibles para el uso previsto, con corpus/gold y licencias verificadas.
- **G-EXTRACT-30 (Área 2):** obtención real de las familias de datos DATA-01…DATA-12 sobre textos fuente de los 30 idiomas, con spans verificables, corpus, métricas, regresión y CI.
- **Fase de interpretación:** BLOQUEADA hasta G-DATA-30 y G-EXTRACT-30 superadas en 30/30. No se promedian idiomas ni se aceptan metadata-only o fixtures sintéticos como evidencia suficiente.

Directriz detallada: docs/PRIORIDAD_P0_ADQUISICION_30_IDIOMAS.md.

## 3. Capacidades por idioma (30 × matriz de operaciones)
Para **cada uno de los 30 idiomas**, crear ficha independiente y registrar: locale BCP 47, script ISO 15924, dirección, variante, detector, confianza, segmentador, normalización reversible, tipografía, puntuación, recursos léxicos/morfológicos/sintácticos, transliteración, corpus, licencia, versión, pruebas y limitaciones.

| ID | Operación a validar para cada idioma | Área principal | Estado inicial |
|---|---|---|---|
| LANG-01 | Decodificación, Unicode, grafemas, combinantes, normalización reversible y offsets UTF-16 | 1 | PENDIENTE |
| LANG-02 | Detección idioma/variante/script/mezcla y abstención | 1 | PENDIENTE |
| LANG-03 | Segmentación editorial, párrafo, oración, cláusula y diálogo | 1 | PENDIENTE |
| LANG-04 | OCR y reconstrucción de formato cuando corresponda | 1 | PENDIENTE |
| LANG-05 | Morfología, flexión, lematización y rasgos gramaticales | 2/3 | PENDIENTE |
| LANG-06 | Sintaxis, dependencias, orden, elipsis y construcciones | 2/3 | PENDIENTE |
| LANG-07 | Menciones, entidades, alias, nombres, transliteración y coreferencia | 2 | PENDIENTE |
| LANG-08 | Diálogo, hablantes, eventos, relaciones, tiempo y conocimiento | 2 | PENDIENTE |
| LANG-09 | Ortografía, puntuación, gramática y redacción | 3 | PENDIENTE |
| LANG-10 | Estilo, registro, pragmática, idiomatismos, humor y metáfora | 3 | PENDIENTE |
| LANG-11 | Análisis de estructura, continuidad y trama | 3 (consume 2) | PENDIENTE |
| LANG-12 | Asistencia de escritura con voz autoral y variante | 3 | PENDIENTE |
| LANG-13 | Traducción como idioma origen | 3 | PENDIENTE |
| LANG-14 | Traducción como idioma destino | 3 | PENDIENTE |
| LANG-15 | Evaluación humana, regresión, cobertura y calibración | 1/2/3 | PENDIENTE |

No extrapolar una operación desde otro idioma. Las reglas compartidas requieren evidencia de compatibilidad. CJK, tailandés, RTL, diacríticos, vocalización, caracteres combinantes y texto mixto necesitan fixtures específicos.

## 4. Matriz de 870 pares direccionales
Cada idioma de origen se combina con cada uno de los otros 29 como destino: 30 × 29 = **870 pares**. Se deben generar registros con ID `PAIR-{origen}-{destino}` para todos los pares ordenados distintos. La tabla compacta siguiente define el conjunto por origen; el registro de ejecución debe materializar cada destino por separado.

- [ ] **Origen en (Inglés):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-en-XX, sin incluir en→en.
- [ ] **Origen zh (Chino mandarín):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-zh-XX, sin incluir zh→zh.
- [ ] **Origen es (Español):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-es-XX, sin incluir es→es.
- [ ] **Origen fr (Francés):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-fr-XX, sin incluir fr→fr.
- [ ] **Origen de (Alemán):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-de-XX, sin incluir de→de.
- [ ] **Origen ru (Ruso):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-ru-XX, sin incluir ru→ru.
- [ ] **Origen ja (Japonés):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-ja-XX, sin incluir ja→ja.
- [ ] **Origen pt (Portugués):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-pt-XX, sin incluir pt→pt.
- [ ] **Origen it (Italiano):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-it-XX, sin incluir it→it.
- [ ] **Origen ar (Árabe):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-ar-XX, sin incluir ar→ar.
- [ ] **Origen ko (Coreano):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-ko-XX, sin incluir ko→ko.
- [ ] **Origen nl (Neerlandés):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-nl-XX, sin incluir nl→nl.
- [ ] **Origen hi (Hindi):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-hi-XX, sin incluir hi→hi.
- [ ] **Origen bn (Bengalí):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-bn-XX, sin incluir bn→bn.
- [ ] **Origen ur (Urdu):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-ur-XX, sin incluir ur→ur.
- [ ] **Origen tr (Turco):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-tr-XX, sin incluir tr→tr.
- [ ] **Origen pl (Polaco):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-pl-XX, sin incluir pl→pl.
- [ ] **Origen sv (Sueco):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-sv-XX, sin incluir sv→sv.
- [ ] **Origen fa (Persa/farsi):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-fa-XX, sin incluir fa→fa.
- [ ] **Origen id (Indonesio):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-id-XX, sin incluir id→id.
- [ ] **Origen vi (Vietnamita):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-vi-XX, sin incluir vi→vi.
- [ ] **Origen el (Griego):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-el-XX, sin incluir el→el.
- [ ] **Origen he (Hebreo):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-he-XX, sin incluir he→he.
- [ ] **Origen uk (Ucraniano):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-uk-XX, sin incluir uk→uk.
- [ ] **Origen ro (Rumano):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-ro-XX, sin incluir ro→ro.
- [ ] **Origen cs (Checo):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-cs-XX, sin incluir cs→cs.
- [ ] **Origen th (Tailandés):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-th-XX, sin incluir th→th.
- [ ] **Origen da (Danés):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-da-XX, sin incluir da→da.
- [ ] **Origen no (Noruego):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-no-XX, sin incluir no→no.
- [ ] **Origen ta (Tamil):** evaluar traducción hacia los otros 29 idiomas; crear 29 registros PAIR-ta-XX, sin incluir ta→ta.

Cada registro de par debe incluir:
- idioma/variante fuente y destino, escritura, dirección y corpus;
- modelo/motor, versión, cuantización/configuración, prompt/política, recursos y licencias;
- cobertura del libro, segmentos alineados y porcentaje sin traducir;
- evaluación semántica, omisiones/adiciones, nombres, glosario, voz, tono, ritmo, naturalidad, formato;
- evaluación automática y revisión humana bilingüe, desacuerdos, errores críticos y ejemplos;
- resultados de regresión, limitaciones, umbral de aceptación y decisión final.

**No declarar un par validado** por probar solo frases cortas, por traducción indirecta o por compartir familia lingüística. Probar dirección real, libros extensos, diálogos, poesía, humor, metáforas, nombres propios, dialectos, ambigüedades y texto mixto.

## 5. Requisitos transversales de traducción
- solicitud expresa; origen detectado y confirmado o seleccionado; destino/variante y preferencias.
- procesar el libro completo y verificar capítulos, párrafos, notas, tablas y demás bloques traducibles.
- utilizar contexto de 2 y estructura de 1; mantener glosario/memoria terminológica.
- conservar sentido, intención, voz, tono, ritmo, humor, metáforas, referencias y hechos.
- preservar estructura editorial y alineación fuente/destino.
- detectar omisiones, adiciones, alucinaciones, segmentos sin traducir, inconsistencias, alteraciones semánticas y pérdida de formato.
- entregar artefacto separado, informe y revisión humana; nunca sobrescribir original.
- motor generativo real con evaluación de hardware, licencia, seguridad, ejecución local/instalable y límites; reglas deterministas no son traductor literario.

## 6. Criterios de soporte
Niveles independientes por idioma y operación: **no evaluado**, **investigación**, **prototipo**, **parcial**, **validado**, **bloqueado**. «Validado» exige corpus legal, pruebas positivas/negativas/ambiguas, evaluación humana competente, regresión y documentación de límites. El soporte general de un idioma se deriva del conjunto de operaciones validadas, nunca del máximo nivel de una sola operación.

## 7. Ficha obligatoria por idioma
Para cada código base y cada variante implementada, crear `docs/languages/{code}.md` dentro del área propietaria con: perfil, scripts/dirección, segmentación, gramática/morfología, recursos/licencias, dialectos, casos difíciles, pruebas, métricas, falsos positivos/negativos, calibración, compatibilidad de módulos y limitaciones. No inventar recursos o cobertura.

## 8. Gobierno de la matriz
Mantener copias idénticas en las tres áreas. La actualización de estado exige enlace a commit, prueba y corpus/versiones. Los 870 pares son registros direccionales independientes; no se permite extrapolar. La lista de 30 idiomas es alcance aprobado; el diseño debe admitir ampliaciones futuras.


**Enmienda DATA-EVAL-30:** los mínimos de tres documentos, dos fuentes y dos géneros se aplican por variante BCP 47, no solo en el agregado del corpus. El snapshot de cada documento test debe declarar la misma variante que el gold. La batería final contiene 12 grupos sintéticos; no son un corpus lingüístico.


## Enmienda DATA-EVAL-30 — trazabilidad del archivo y revisión por variante

La versión de código final 0.1.0 añade dos controles obligatorios:

1. Cada documento del manifiesto gold debe identificar `sourceResourceId` y `sourceSha256` (64 caracteres hexadecimales) del recurso binario original auditado por Área 1. Cada snapshot test debe traer los mismos valores y ambos deben coincidir con el manifiesto. El evaluador no recalcula ni autentica el hash; el SHA-256 debe provenir del intake/auditor de Área 1.
2. La revisión del gold deja de ser global: el manifiesto incluye un registro de revisión por cada tag BCP 47. Cada registro requiere dos referencias distintas de revisores, fecha, evidencia y adjudicación. Una variante sin su propia revisión se rechaza. La competencia de los revisores y la autenticidad de contratos son referencias caller-attested.

La suite final alcanza **14 grupos de pruebas sintéticas**, incluidos desacuerdo de tag/variante, falta de revisión por variante y mismatch de resource ID/SHA-256. Estos tests verifican los controles del evaluador; no sustituyen datos reales ni una evaluación lingüística.


## DATA-09 — secuencias numéricas literales (estado parcial, no validado)

Implementación: src/source-numeric-observations.ts 0.1.0; integración: source-surface-observations 0.4.0; evaluación: source-acquisition-gold-evaluation 0.2.0.

| Señal | Estado técnico | Límite para la matriz 30/30 |
|---|---|---|
| Ocho bloques decimales explícitos | Implementado como extractor propio | No cubre todos los bloques Unicode Nd ni todas las convenciones regionales |
| Separadores internos | Implementado con conjunto conservador y dígitos a ambos lados | No interpreta agrupación, decimal, fecha u hora |
| Spans y offsets | Conserva superficie exacta y UTF-16 | Debe validarse con corpus gold auténtico por variante |
| Evaluación gold | Familia numeric-sequence disponible | No hay anotaciones reales ni métricas lingüísticas ejecutadas |

La prueba smoke de los 30 códigos usa la misma secuencia ASCII sintética y solo verifica el contrato de entrada. Las ocho muestras de sistemas de dígitos también son fixtures sintéticas. No son observaciones de 30 libros ni corpus de evaluación.

No cambiar ningún estado individual de la tabla inicial por este avance: G-DATA-30 = 0/30 y G-EXTRACT-30 = 0/30 integral validado. Las 30 filas permanecen pendientes/parciales según su estado previo; la Fase 2 sigue BLOQUEADA.


## DATA-10 — recepción real por variante

La API de Área 2 recibe explícitamente `targetVariantTags` extraídos de los 30 manifiestos de Área 1 y conserva una fila independiente por cada tag. La implementación admite hasta 500 variantes y agrupa `nb`/`nn` bajo el idioma noruego `no`, sin fusionar los tags.

`not-received` significa sin documentos; `partial` significa recepción incompleta, mínimos no alcanzados o presupuesto agotado; `observed` significa que esa variante alcanza los mínimos estructurales y sus extracciones terminaron. Ningún estado equivale a gold aprobado o calidad lingüística validada.

Auditoría documental del corte 2026-11-30: 30 manifiestos, 0 recursos declarados, 97 variantes objetivo, 0 variantes con originales aceptados. No se modifica ninguna fila de idioma como validada. G-DATA-30 = 0/30 y G-EXTRACT-30 = 0/30 integral.


## DATA-11 — conexión ejecutable de JSONL staged a extracción de Área 2

El comando `ingest:own-data` obtiene el alcance de 30 idiomas y tags regionales directamente de los manifiestos de Área 1, y procesa los JSONL locales de literatura, diálogo y gold. Las otras once familias siguen siendo brechas explícitas; no se confunden con corpus narrativo. El informe por variante distingue `not-received`, `partial`, `observed`, recurso `pending` y recurso `approved`, además de los bloqueos de integridad.

No se fija el número de variantes en el código: la suma real del manifiesto se lee en cada ejecución (inventario actual: 97). El objetivo sigue siendo cobertura aprobada de 14 familias para cada tag. La extracción de superficie por documento es una etapa de observación, no un score gold ni una aprobación lingüística.


## Estado estructural actual — DATA-12 + DATA-13 (2026-12-01)

| Familia | Recursos JSONL | Registros/muestras | Idiomas base | Variantes objetivo con recurso | Revisión |
|---|---:|---:|---:|---:|---|
| lexicon core 0.1.0 | 30 | 480 | 30/30 | 30/97 | Pending |
| lexicon expanded 0.2.0 | 30 | 960 | 30/30 | 30/97 | Pending |
| orthography-unicode 0.1.0 | 30 | 180 | 30/30 | 30/97 | Pending |
| **Total** | **90** | **1.620** | **30/30** | **30/97** | **Todo pendiente** |

Las 1.620 filas no se consideran una sola clase de corpus: 1.440 son entradas léxicas y 180 son muestras ortográficas estructuradas. Todas son borradores originales asistidos por IA y aún no revisados por hablantes nativos competentes. Los tags regionales no heredan cobertura por similitud con el tag base.

Familias con recursos estructurales: 2/14. Familias sin recursos: 12/14. Corpus literario/dialogal humano recibido por el intake: 0 documentos. Ninguna de estas cifras equivale a aprobación lingüística o gold.

G-DATA-30 completo = 0/30. G-EXTRACT-30 integral = 0/30. Interpretación BLOQUEADA.

CI commit f3d440f: Área 2 build/typecheck correcto, 818/818 tests pasados y prueba real 2→3 aprobada. El workflow global continúa fallando en CLDR/UCD de Área 1 y zh-Hans de Área 3, fuera de este ámbito.


## Auditoría separada DATA-15 — lexicon v0.3.0 (2026-12-01)

La expansión no registrada contiene 30 lotes base y 960 filas. Área 2 valida integridad y no solapamiento con 48 conceptId activos por idioma, pero conserva todos los borradores como AI-assisted y pending-native-speaker-review, fuera de manifest.resources. Esta información diagnóstica no constituye cobertura aceptada de léxico, morfología, corpus ni gold y no altera la matriz de 30 idiomas × 97 variantes. Se informan por separado 960 filas auditadas; cobertura humana aceptada y G-DATA-30/G-EXTRACT-30 permanecen sin cambios.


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


## DATA-34 — la puntuación ya forma parte de la familia de extracción trazable

**Código:** batch de adquisición 0.2.0; ingesta JSONL 0.2.0; evaluador gold 0.3.0. **Estado:** implementado / CI pendiente en este cambio.

La familia `punctuation-mark` aparece en los contadores por documento y variante. El lote acepta `maxPunctuationMarks`; la ingesta JSONL acepta `maxPunctuationMarksPerDocument`; gold compara `role + span UTF-16` exactos y propaga el agotamiento del presupuesto como parcialidad. Se añaden pruebas de recuento, exactitud, presupuesto e informe parcial.

Este avance conecta una señal ya extraída con su recibo/medición; no amplía por sí solo la cobertura Unicode ni las convenciones lingüísticas. Las fixtures son sintéticas. No se modifican celdas de idiomas ni las puertas: RUNTIME-30 0/30, G-DATA-30 0/30, G-EXTRACT-30 0/30 integral, interpretación BLOQUEADA.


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


## DATA-35 — candidatos regionales visibles por tag sin cobertura aprobada (2026-12-02)


## DATA-35 — ingesta de candidatos léxicos regionales no registrados (2026-12-02)

Se añade `source-regional-lexical-draft-ingestion.ts` y se conecta a `scanArea1Packages` en `scripts/ingest-own-language-data.mjs`. El flujo local lee `1/data/own-language-packs/drafts/own-regional-lexical-variation-67-v0.1.0.jsonl`, deriva los 67 tags esperados de los 30 manifiestos y valida bytes exactos, SHA-256, UTF-8, JSONL, esquema, unicidad, alias nb/nn → no, script ISO 15924 y dirección. La salida pública del CLI está sanitizada y no contiene lemas ni ejemplos.

**Corte inspeccionado del lote real de Área 1:** 67 tags presentes / 30 códigos base representados; 65 candidatos con metadata de escritura/dirección utilizable; 2 filas bloqueadas (`nb-NO`, `nn-NO`) porque omiten `languageName` y contienen `scriptCodes: [null]`. El importador conserva las dos razones (`missing-or-invalid-language-name`, `invalid-script-codes`) sin inventar metadata ni reescribir la fuente. Estado esperado: `partial-unregistered-draft`.

Todos los registros siguen siendo borradores asistidos por IA: revisión nativa/regional, derechos y privacidad pendientes; no gold ni corpus empírico. El importador no modifica `manifest.resources`, mantiene `packageIntegration: false` y `gateEffect: none`. No se incrementa DATA-30, G-DATA-30, G-EXTRACT-30 ni RUNTIME-30.

Pruebas incorporadas: 8 pruebas del contrato regional y una integración del CLI sobre staging actual; además se comprueba `not-present` cuando el archivo regional falta. **CI del commit que incorpora DATA-35: pendiente de ejecución.**


## DATA-35 — candidatos regionales recibidos, sin cobertura aprobada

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

## DATA-64 — distribución comprobable de escritos por idioma y tag (2026-12-02)

Se incorporó una segunda narración corta, compuesta de forma independiente, para cada tag del catálogo. La tabla informa presencia de muestras, no certificación de dialecto ni aprobación de G-EXTRACT-30.

| Código base | Tags cubiertos | Relatos nuevos DATA-64 | Documentos del grupo tras DATA-64 (7/tag) |
|---|---:|---:|---:|
| en | 5 | 5 | 35 |
| zh | 9 | 9 | 63 |
| es | 5 | 5 | 35 |
| fr | 4 | 4 | 28 |
| de | 4 | 4 | 28 |
| ru | 3 | 3 | 21 |
| ja | 2 | 2 | 14 |
| pt | 3 | 3 | 21 |
| it | 3 | 3 | 21 |
| ar | 5 | 5 | 35 |
| ko | 3 | 3 | 21 |
| nl | 3 | 3 | 21 |
| hi | 2 | 2 | 14 |
| bn | 3 | 3 | 21 |
| ur | 3 | 3 | 21 |
| tr | 2 | 2 | 14 |
| pl | 2 | 2 | 14 |
| sv | 3 | 3 | 21 |
| fa | 3 | 3 | 21 |
| id | 2 | 2 | 14 |
| vi | 2 | 2 | 14 |
| el | 3 | 3 | 21 |
| he | 2 | 2 | 14 |
| uk | 2 | 2 | 14 |
| ro | 3 | 3 | 21 |
| cs | 2 | 2 | 14 |
| th | 2 | 2 | 14 |
| da | 2 | 2 | 14 |
| no | 6 | 6 | 42 |
| ta | 4 | 4 | 28 |
| **Total** | **97** | **97** | **679** |

Los 679 documentos son el total de los dos shards combinados: 210 documentos de tags base y 469 de tags regionales. La familia literaria cuenta 485 documentos y la dialogal 194. Cada tag tiene siete escritos: dos relatos breves, dos diálogos, descripción, carta y narración larga de tres párrafos.

**Procedencia:** contenido original con asistencia de IA, `humanAuthored:false`, `goldStatus:not-gold`, sin material de terceros. Esta tabla no eleva RUNTIME-30, G-DATA-30 ni G-EXTRACT-30; no autoriza a iniciar interpretación.

### DATA-64 — validación de adquisición tras incorporar el segundo relato corto

CI [46835260976](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46835260976) confirma 30/30 idiomas base y 97/97 tags con siete escritos cada uno. El programa procesó 679/679 escritos completos (210 base + 469 regionales), 0 parciales, 173.579 unidades, 0 discrepancias de escritura y 0 de dirección. La señal de relatos cortos queda en 194 documentos, dos por tag. Área 2 build/typecheck success, suite 1.024/1.024 y auditoría QA success. El workflow general permanece failure por el build independiente de Área 3; sus tests e integración fueron omitidos. No se elevan puertas empíricas ni se inicia interpretación.

## DATA-65 — segunda descripción original por idioma y variante (2026-12-02)

Cada tag recibió una segunda descripción nueva, independiente de la primera. La tabla presenta el tamaño de cada grupo de idioma base después de DATA-65. Cada tag del grupo aporta ocho escritos al corpus.

| Código base | Tags | Descripciones nuevas | Documentos del grupo (8/tag) |
|---|---:|---:|---:|
| en | 5 | 5 | 40 |
| zh | 9 | 9 | 72 |
| es | 5 | 5 | 40 |
| fr | 4 | 4 | 32 |
| de | 4 | 4 | 32 |
| ru | 3 | 3 | 24 |
| ja | 2 | 2 | 16 |
| pt | 3 | 3 | 24 |
| it | 3 | 3 | 24 |
| ar | 5 | 5 | 40 |
| ko | 3 | 3 | 24 |
| nl | 3 | 3 | 24 |
| hi | 2 | 2 | 16 |
| bn | 3 | 3 | 24 |
| ur | 3 | 3 | 24 |
| tr | 2 | 2 | 16 |
| pl | 2 | 2 | 16 |
| sv | 3 | 3 | 24 |
| fa | 3 | 3 | 24 |
| id | 2 | 2 | 16 |
| vi | 2 | 2 | 16 |
| el | 3 | 3 | 24 |
| he | 2 | 2 | 16 |
| uk | 2 | 2 | 16 |
| ro | 3 | 3 | 24 |
| cs | 2 | 2 | 16 |
| th | 2 | 2 | 16 |
| da | 2 | 2 | 16 |
| no | 6 | 6 | 48 |
| ta | 4 | 4 | 32 |
| **Total** | **97** | **97** | **776** |

El corpus combinado contiene 240 documentos base y 536 regionales. Los 582 documentos de la familia literaria y los 194 dialogales son escritos originales asistidos por IA, no gold ni corpus humano. La matriz refleja presencia de datos, no calidad dialectal ni aprobación de puertas empíricas.

### DATA-65 — adquisición y descripción validadas

CI [46836175508](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46836175508) confirmó 30 idiomas y 97 tags con ocho documentos por tag: 776/776 completos (240 base + 536 regionales), 0 parciales, 188.640 unidades procesadas y 0 discrepancias de escritura/dirección. El informe contiene 194 narraciones cortas, 194 descripciones y 194 diálogos, dos por tag. Área 2: typecheck/build success, suite **1.025/1.025 pass** y auditoría QA success. El workflow global falla por el build independiente de Área 3; no se elevan los gates empíricos ni se inicia interpretación.

## DATA-66 — segunda carta original por idioma y variante (2026-12-02)

Cada uno de los 97 tags recibió una segunda carta original, independiente de su primera muestra epistolar. La columna de documentos muestra el tamaño final de cada grupo de idioma base; todos sus tags tienen nueve documentos cada uno.

| Código base | Tags | Cartas nuevas | Documentos del grupo (9/tag) |
|---|---:|---:|---:|
| en | 5 | 5 | 45 |
| zh | 9 | 9 | 81 |
| es | 5 | 5 | 45 |
| fr | 4 | 4 | 36 |
| de | 4 | 4 | 36 |
| ru | 3 | 3 | 27 |
| ja | 2 | 2 | 18 |
| pt | 3 | 3 | 27 |
| it | 3 | 3 | 27 |
| ar | 5 | 5 | 45 |
| ko | 3 | 3 | 27 |
| nl | 3 | 3 | 27 |
| hi | 2 | 2 | 18 |
| bn | 3 | 3 | 27 |
| ur | 3 | 3 | 27 |
| tr | 2 | 2 | 18 |
| pl | 2 | 2 | 18 |
| sv | 3 | 3 | 27 |
| fa | 3 | 3 | 27 |
| id | 2 | 2 | 18 |
| vi | 2 | 2 | 18 |
| el | 3 | 3 | 27 |
| he | 2 | 2 | 18 |
| uk | 2 | 2 | 18 |
| ro | 3 | 3 | 27 |
| cs | 2 | 2 | 18 |
| th | 2 | 2 | 18 |
| da | 2 | 2 | 18 |
| no | 6 | 6 | 54 |
| ta | 4 | 4 | 36 |
| **Total** | **97** | **97** | **873** |

El corpus combinado contiene 270 documentos base y 603 regionales. Se registran 679 documentos literarios y 194 dialogales. DATA-66 incrementa el género carta a 194 documentos, dos por tag. Todos los textos nuevos son originales asistidos por IA, no humanos/no gold y sin contenido de terceros. CI [46837540784](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46837540784) confirmó 873/873 documentos completos, 0 parciales, 201.338 unidades, 0 discrepancias de escritura/dirección, 194 cartas (dos por tag), suite Área 2 1.026/1.026 pass, typecheck/build y auditoría QA success. El workflow global falló por el build independiente de Área 3. Esta matriz representa presencia de muestras, no certificación dialectal ni aprobación de gates empíricos.


## DATA-75 — parte de incidencia original (2026-12-02)

Cada tag incorpora un parte de incidencia propio y pasa de 17 a **18 escritos**. Esta entrega acredita presencia de una muestra sintética y cobertura estructural, no certificación dialectal ni evidencia humana.

| N.º | Idioma base | Tag | Documentos previstos |
|---:|:---:|:---|---:|
| 1 | en | `en` | 18 |
| 2 | en | `en-US` | 18 |
| 3 | en | `en-GB` | 18 |
| 4 | en | `en-CA` | 18 |
| 5 | en | `en-AU` | 18 |
| 6 | zh | `zh` | 18 |
| 7 | zh | `zh-Hans` | 18 |
| 8 | zh | `zh-Hant` | 18 |
| 9 | zh | `zh-Hans-CN` | 18 |
| 10 | zh | `zh-Hant-TW` | 18 |
| 11 | zh | `zh-Hant-HK` | 18 |
| 12 | zh | `zh-CN` | 18 |
| 13 | zh | `zh-TW` | 18 |
| 14 | zh | `zh-HK` | 18 |
| 15 | es | `es` | 18 |
| 16 | es | `es-ES` | 18 |
| 17 | es | `es-MX` | 18 |
| 18 | es | `es-AR` | 18 |
| 19 | es | `es-419` | 18 |
| 20 | fr | `fr` | 18 |
| 21 | fr | `fr-FR` | 18 |
| 22 | fr | `fr-CA` | 18 |
| 23 | fr | `fr-BE` | 18 |
| 24 | de | `de` | 18 |
| 25 | de | `de-DE` | 18 |
| 26 | de | `de-AT` | 18 |
| 27 | de | `de-CH` | 18 |
| 28 | ru | `ru` | 18 |
| 29 | ru | `ru-RU` | 18 |
| 30 | ru | `ru-UA` | 18 |
| 31 | ja | `ja` | 18 |
| 32 | ja | `ja-JP` | 18 |
| 33 | pt | `pt` | 18 |
| 34 | pt | `pt-BR` | 18 |
| 35 | pt | `pt-PT` | 18 |
| 36 | it | `it` | 18 |
| 37 | it | `it-IT` | 18 |
| 38 | it | `it-CH` | 18 |
| 39 | ar | `ar` | 18 |
| 40 | ar | `ar-EG` | 18 |
| 41 | ar | `ar-SA` | 18 |
| 42 | ar | `ar-MA` | 18 |
| 43 | ar | `ar-AE` | 18 |
| 44 | ko | `ko` | 18 |
| 45 | ko | `ko-KR` | 18 |
| 46 | ko | `ko-KP` | 18 |
| 47 | nl | `nl` | 18 |
| 48 | nl | `nl-NL` | 18 |
| 49 | nl | `nl-BE` | 18 |
| 50 | hi | `hi` | 18 |
| 51 | hi | `hi-IN` | 18 |
| 52 | bn | `bn` | 18 |
| 53 | bn | `bn-BD` | 18 |
| 54 | bn | `bn-IN` | 18 |
| 55 | ur | `ur` | 18 |
| 56 | ur | `ur-PK` | 18 |
| 57 | ur | `ur-IN` | 18 |
| 58 | tr | `tr` | 18 |
| 59 | tr | `tr-TR` | 18 |
| 60 | pl | `pl` | 18 |
| 61 | pl | `pl-PL` | 18 |
| 62 | sv | `sv` | 18 |
| 63 | sv | `sv-SE` | 18 |
| 64 | sv | `sv-FI` | 18 |
| 65 | fa | `fa` | 18 |
| 66 | fa | `fa-IR` | 18 |
| 67 | fa | `fa-AF` | 18 |
| 68 | id | `id` | 18 |
| 69 | id | `id-ID` | 18 |
| 70 | vi | `vi` | 18 |
| 71 | vi | `vi-VN` | 18 |
| 72 | el | `el` | 18 |
| 73 | el | `el-GR` | 18 |
| 74 | el | `el-CY` | 18 |
| 75 | he | `he` | 18 |
| 76 | he | `he-IL` | 18 |
| 77 | uk | `uk` | 18 |
| 78 | uk | `uk-UA` | 18 |
| 79 | ro | `ro` | 18 |
| 80 | ro | `ro-RO` | 18 |
| 81 | ro | `ro-MD` | 18 |
| 82 | cs | `cs` | 18 |
| 83 | cs | `cs-CZ` | 18 |
| 84 | th | `th` | 18 |
| 85 | th | `th-TH` | 18 |
| 86 | da | `da` | 18 |
| 87 | da | `da-DK` | 18 |
| 88 | no | `no` | 18 |
| 89 | no | `no-NO` | 18 |
| 90 | no | `nb` | 18 |
| 91 | no | `nb-NO` | 18 |
| 92 | no | `nn` | 18 |
| 93 | no | `nn-NO` | 18 |
| 94 | ta | `ta` | 18 |
| 95 | ta | `ta-IN` | 18 |
| 96 | ta | `ta-LK` | 18 |
| 97 | ta | `ta-SG` | 18 |

Resumen: 30/30 idiomas base, 97/97 tags, 30 partes base y 67 partes regionales. Corpus objetivo: 1.746 documentos únicos (540 base + 1.206 regionales). Nueva familia: 97 documentos `structured-report-corpus`. Procedencia: borradores originales asistidos por IA, no humanos/no gold, sin contenido de terceros. CI DATA-75 confirmado por run [46863466377](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46863466377), commit probado `df28d86bcfc18dc44157260ec7a59746e7463677`: 1.746/1.746 documentos completos, 0 parciales, 0 discrepancias de escritura/dirección; compilación, suite Área 2, auditoría QA 30/97, suite Área 3 e integración 2→3: success.


## DATA-76 — acta de reunión original (2026-12-02)

Cada tag incorpora un acta de reunión original y pasa de 18 a **19 escritos**. La entrega añade contenido documental de agenda, acuerdos, responsables, plazos y seguimiento; no equivale a certificación dialectal ni evidencia humana.

| N.º | Idioma base | Tag | Documentos |
|---:|:---:|:---|---:|
| 1 | en | `en` | 19 |
| 2 | en | `en-US` | 19 |
| 3 | en | `en-GB` | 19 |
| 4 | en | `en-CA` | 19 |
| 5 | en | `en-AU` | 19 |
| 6 | zh | `zh` | 19 |
| 7 | zh | `zh-Hans` | 19 |
| 8 | zh | `zh-Hant` | 19 |
| 9 | zh | `zh-Hans-CN` | 19 |
| 10 | zh | `zh-Hant-TW` | 19 |
| 11 | zh | `zh-Hant-HK` | 19 |
| 12 | zh | `zh-CN` | 19 |
| 13 | zh | `zh-TW` | 19 |
| 14 | zh | `zh-HK` | 19 |
| 15 | es | `es` | 19 |
| 16 | es | `es-ES` | 19 |
| 17 | es | `es-MX` | 19 |
| 18 | es | `es-AR` | 19 |
| 19 | es | `es-419` | 19 |
| 20 | fr | `fr` | 19 |
| 21 | fr | `fr-FR` | 19 |
| 22 | fr | `fr-CA` | 19 |
| 23 | fr | `fr-BE` | 19 |
| 24 | de | `de` | 19 |
| 25 | de | `de-DE` | 19 |
| 26 | de | `de-AT` | 19 |
| 27 | de | `de-CH` | 19 |
| 28 | ru | `ru` | 19 |
| 29 | ru | `ru-RU` | 19 |
| 30 | ru | `ru-UA` | 19 |
| 31 | ja | `ja` | 19 |
| 32 | ja | `ja-JP` | 19 |
| 33 | pt | `pt` | 19 |
| 34 | pt | `pt-BR` | 19 |
| 35 | pt | `pt-PT` | 19 |
| 36 | it | `it` | 19 |
| 37 | it | `it-IT` | 19 |
| 38 | it | `it-CH` | 19 |
| 39 | ar | `ar` | 19 |
| 40 | ar | `ar-EG` | 19 |
| 41 | ar | `ar-SA` | 19 |
| 42 | ar | `ar-MA` | 19 |
| 43 | ar | `ar-AE` | 19 |
| 44 | ko | `ko` | 19 |
| 45 | ko | `ko-KR` | 19 |
| 46 | ko | `ko-KP` | 19 |
| 47 | nl | `nl` | 19 |
| 48 | nl | `nl-NL` | 19 |
| 49 | nl | `nl-BE` | 19 |
| 50 | hi | `hi` | 19 |
| 51 | hi | `hi-IN` | 19 |
| 52 | bn | `bn` | 19 |
| 53 | bn | `bn-BD` | 19 |
| 54 | bn | `bn-IN` | 19 |
| 55 | ur | `ur` | 19 |
| 56 | ur | `ur-PK` | 19 |
| 57 | ur | `ur-IN` | 19 |
| 58 | tr | `tr` | 19 |
| 59 | tr | `tr-TR` | 19 |
| 60 | pl | `pl` | 19 |
| 61 | pl | `pl-PL` | 19 |
| 62 | sv | `sv` | 19 |
| 63 | sv | `sv-SE` | 19 |
| 64 | sv | `sv-FI` | 19 |
| 65 | fa | `fa` | 19 |
| 66 | fa | `fa-IR` | 19 |
| 67 | fa | `fa-AF` | 19 |
| 68 | id | `id` | 19 |
| 69 | id | `id-ID` | 19 |
| 70 | vi | `vi` | 19 |
| 71 | vi | `vi-VN` | 19 |
| 72 | el | `el` | 19 |
| 73 | el | `el-GR` | 19 |
| 74 | el | `el-CY` | 19 |
| 75 | he | `he` | 19 |
| 76 | he | `he-IL` | 19 |
| 77 | uk | `uk` | 19 |
| 78 | uk | `uk-UA` | 19 |
| 79 | ro | `ro` | 19 |
| 80 | ro | `ro-RO` | 19 |
| 81 | ro | `ro-MD` | 19 |
| 82 | cs | `cs` | 19 |
| 83 | cs | `cs-CZ` | 19 |
| 84 | th | `th` | 19 |
| 85 | th | `th-TH` | 19 |
| 86 | da | `da` | 19 |
| 87 | da | `da-DK` | 19 |
| 88 | no | `no` | 19 |
| 89 | no | `no-NO` | 19 |
| 90 | no | `nb` | 19 |
| 91 | no | `nb-NO` | 19 |
| 92 | no | `nn` | 19 |
| 93 | no | `nn-NO` | 19 |
| 94 | ta | `ta` | 19 |
| 95 | ta | `ta-IN` | 19 |
| 96 | ta | `ta-LK` | 19 |
| 97 | ta | `ta-SG` | 19 |

Resumen: 30/30 idiomas base, 97/97 tags, 30 actas base y 67 regionales. Corpus: 1.843 escritos (570 base + 1.273 regionales). Familia nueva: 97 registros `meeting-minutes-corpus`. Procedencia sintética asistida por IA, no humana/no gold y sin terceros. CI DATA-76 confirmado: runs [46864626341](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46864626341) y [46864626417](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46864626417), ambos success.


---

## DATA-77 — aviso público original por cada tag (2026-12-02)

Se incorporan 97 avisos públicos originales en el shard DATA-77. La distribución comprobada directamente desde el JSONL es:

| Idioma base | Tags | Tags incluidos |
|---|---:|---|
| en | 5 | `en`, `en-US`, `en-GB`, `en-CA`, `en-AU` |
| zh | 9 | `zh`, `zh-Hans`, `zh-Hant`, `zh-Hans-CN`, `zh-Hant-TW`, `zh-Hant-HK`, `zh-CN`, `zh-TW`, `zh-HK` |
| es | 5 | `es`, `es-ES`, `es-MX`, `es-AR`, `es-419` |
| fr | 4 | `fr`, `fr-FR`, `fr-CA`, `fr-BE` |
| de | 4 | `de`, `de-DE`, `de-AT`, `de-CH` |
| ru | 3 | `ru`, `ru-RU`, `ru-UA` |
| ja | 2 | `ja`, `ja-JP` |
| pt | 3 | `pt`, `pt-BR`, `pt-PT` |
| it | 3 | `it`, `it-IT`, `it-CH` |
| ar | 5 | `ar`, `ar-EG`, `ar-SA`, `ar-MA`, `ar-AE` |
| ko | 3 | `ko`, `ko-KR`, `ko-KP` |
| nl | 3 | `nl`, `nl-NL`, `nl-BE` |
| hi | 2 | `hi`, `hi-IN` |
| bn | 3 | `bn`, `bn-BD`, `bn-IN` |
| ur | 3 | `ur`, `ur-PK`, `ur-IN` |
| tr | 2 | `tr`, `tr-TR` |
| pl | 2 | `pl`, `pl-PL` |
| sv | 3 | `sv`, `sv-SE`, `sv-FI` |
| fa | 3 | `fa`, `fa-IR`, `fa-AF` |
| id | 2 | `id`, `id-ID` |
| vi | 2 | `vi`, `vi-VN` |
| el | 3 | `el`, `el-GR`, `el-CY` |
| he | 2 | `he`, `he-IL` |
| uk | 2 | `uk`, `uk-UA` |
| ro | 3 | `ro`, `ro-RO`, `ro-MD` |
| cs | 2 | `cs`, `cs-CZ` |
| th | 2 | `th`, `th-TH` |
| da | 2 | `da`, `da-DK` |
| no | 6 | `no`, `no-NO`, `nb`, `nb-NO`, `nn`, `nn-NO` |
| ta | 4 | `ta`, `ta-IN`, `ta-LK`, `ta-SG` |

**Inventario esperado tras integrar DATA-77:** 1.940 escritos únicos, 600 base y 1.340 regionales; 20 por tag. La familia `public-notice-corpus` contiene 97 avisos: 30 base y 67 regionales; cada aviso consta de dos párrafos y al menos 100 puntos de código. El preparador comprueba también catálogo, IDs, source IDs, hashes de texto y metadatos de procedencia antes de adquirir los 1.940 textos.

Procedencia: originales asistidos por IA, no humanos/no gold, sin contenido de terceros ni traducción de un texto semilla. No son muestras certificadas por hablantes nativos y no habilitan gates de calidad ni la fase de interpretación. CI DATA-77 pendiente de resultado sobre el SHA corregido.
