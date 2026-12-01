# DATA-19 — Batería adversarial de Unicode y spans para las 97 variantes

**Fecha:** 2026-12-01  
**Área:** 2 — adquisición y observación de datos fuente  
**Paquete:** 0.12.67  
**Estado:** IMPLEMENTADO; BUILD DE ÁREA 2, 893/893 PRUEBAS Y AUDITOR APROBADOS  
**Procedencia:** fixtures originales de QA generados dentro del proyecto. Cero contenido de terceros.

## 1. Objetivo

Ampliar DATA-18 con una batería de casos de borde que ejercite el observador de superficie y el segmentador propio sobre **cada tag BCP 47** declarado, no solo una muestra por idioma base. La auditoría crea una sonda en memoria para cada variante y conserva únicamente métricas; no añade textos al corpus productivo ni altera el JSONL de DATA-17.

## 2. Corrección del segmentador japonés

Se identificó que U+3099 COMBINING KATAKANA-HIRAGANA VOICED SOUND MARK y U+309A SEMI-VOICED SOUND MARK faltaban de la tabla interna `EXTEND_RANGES`. Eso podía separar secuencias japonesas como `か\u3099` o `カ\u3099` en grafemas distintos.

Cambios de Área 2:
- `src/grapheme-segmentation.ts`: añade U+3099–U+309A y sus equivalentes halfwidth U+FF9E–U+FF9F como extensores de grafema.
- `src/source-surface-observations.ts`: clasifica estos caracteres como marcas combinantes/inherited en el inventario de superficie.

La modificación conserva el texto literal y sus offsets UTF-16. No normaliza ni reemplaza caracteres.

## 3. Sondas adversariales por variante

El auditor ejecuta una sonda propia por cada tag declarado. El conjunto cubre:
- secuencias combinantes específicas de las escrituras objetivo: latín, cirílico, griego, árabe, hebreo, Devanagari, bengalí, tamil, tailandés, Hangul Jamo y dakuten japoneses;
- emoji con modificador y ZWJ, secuencia familiar y pareja de indicadores regionales;
- secuencia de tecla numérica con variation selector;
- comillas ASCII, guillemets y comillas angulares japonesas, además de una apertura sin cierre;
- CRLF, separador de línea U+2028 y separador de párrafo U+2029;
- LRM/RLM y aislantes bidireccionales;
- secuencias numéricas con dígitos ASCII, arábigo-índicos y fullwidth;
- un surrogate UTF-16 aislado para verificar detección de Unicode mal formado.

Para cada variante, la auditoría exige:
1. estado `complete` y cero cola no procesada;
2. presencia de las escrituras declaradas en el fixture;
3. detección exacta del surrogate aislado;
4. conservación como grafemas únicos de las secuencias de combinación, ZWJ, pares regionales, keycap y CRLF que se ejercitan;
5. partición contigua y completa del texto mediante spans de puntos de código, grafemas y tramos de escritura;
6. spans literales válidos para saltos de línea, citas cerradas/abiertas, delimitadores y secuencias numéricas;
7. señal direccional coherente con el idioma declarado.

La rutina solo devuelve contadores y metadatos por variante. No serializa los textos de prueba.

## 4. Resultado CI reproducible

Workflow de integración cruzada sobre el paquete 0.12.67: [#46702184915](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46702184915).

- Build/typecheck de Área 2: **success**.
- Suite de Área 2: **893/893**, cero fallos.
- Auditor DATA-17/18/19: **success**.
- Sondas adversariales: **97/97 completas**, cero parciales.
- Puntos de código de las sondas: **13.907**.
- Spans comprobados en las sondas: **31.767**.
- Grafemas: **12.431**.
- Spans de cita: **291**.
- Candidatos numéricos: **291**.

El build de Área 3 falló en `src/multilingual-corpus-readiness.ts` por errores TS2345/TS18048/TS2532 en las líneas 176, 180 y 182. Por ese motivo se saltaron la suite de Área 3 y la integración 2→3 en ese workflow. Área 1 presentó además tres pruebas fallidas (320, 978 y 980). Esos errores no pertenecen al diff de DATA-19; no se modificaron las carpetas 1/ ni 3/.

Reporte íntegro por variante: `2/reports/DATA-19-adversarial-unicode-stress-97-2026-12-01.json`.

## 5. Límites explícitos

La implementación de grafemas mantiene su etiqueta de cobertura limitada de tablas internas; esta batería no certifica UAX #29 completo, Unicode Character Database completo, conformidad regional, naturalidad de idioma, morfología ni interpretación. Una sonda técnica solo demuestra cómo responde el código a ese caso concreto.

Todas las sondas son QA sintético original, no corpus humano, no gold y no observación empírica de autores. Las muestras siguen fuera del intake productivo.

## 6. Puertas P0

- G-DATA-30: **0/30**.
- G-EXTRACT-30 integral: **0/30**.
- Corpus literario/dialogal humano recibido: **0 documentos**.
- Efecto de DATA-19 sobre las puertas: `none`.
- Interpretación: **BLOQUEADA**.

## 7. Continuidad

1. Seguir añadiendo casos de borde propios por variante: marcas de escritura, orden de combinantes, secuencias mixtas, guiones, puntuación, saltos de línea, controles bidireccionales, textos extensos y límites de presupuesto.
2. Conservar la separación entre `complete`, `partial`, `malformed` y señales no reconocidas.
3. Mantener CI independiente por área: el fallo de otra carpeta no debe saltarse la suite ni el auditor de Área 2.
4. No presentar fixtures IA como escritura humana, variante regional validada o gold.
5. Continuar priorizando la recepción real de textos originales humanos internos y la revisión auténtica por idioma/variante; no inventar firmantes ni aprobaciones.


## DATA-20 — continuidad de unidades textuales

El auditor ejecuta 97 pruebas adicionales de unidades candidatas. Resultado: 97 completas, 0 parciales, 1.709 candidatos y 11 tramos desconocidos conservados; se cubren lexicón provisional zh/ja/th, eojeol coreano, sílabas vietnamitas y unidades ortográficas delimitadas por espacios en otros 25 idiomas. Ver ficha DATA_20_TEXT_UNIT_ACQUISITION_PROBES_97_VARIANTS.md y reporte ../reports/DATA-20-text-unit-probes-97-2026-12-01.json.

Este resultado no certifica cobertura léxica ni convierte unidades candidatas en palabras gold.


## DATA-21 — conservación de cola cuando se agota el presupuesto

La batería de unidades textuales prueba ahora también \`maxUnits: 1\` en las 97 variantes y exige un \`unprocessedRange\` exacto, literal y no vacío. La pasada completa permanece 97/97 complete; la pasada limitada entrega 97/97 partial esperados y 9.672 unidades UTF-16 pendientes. Reporte: \`../reports/DATA-21-text-unit-budget-97-2026-12-01.json\`.


## DATA-22 — preservación de colas en límites de tres capas

Cada una de las 97 variantes ejecuta pruebas de presupuesto para grafemas, citas y candidatos numéricos. Las tres capas devuelven \`partial\` intencional y preservan el rango pendiente literal: 14.578, 9.215 y 194 unidades UTF-16 agregadas respectivamente. No se cuentan como procesadas. Ver ficha \`DATA_22_LAYER_BUDGETS_97_VARIANTS.md\` y reporte \`../reports/DATA-22-layer-budgets-97-2026-12-01.json\`.
