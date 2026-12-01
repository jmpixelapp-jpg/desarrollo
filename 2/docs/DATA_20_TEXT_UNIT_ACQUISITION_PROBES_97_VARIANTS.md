# DATA-20 — Auditoría de unidades textuales y tramos no resueltos por variante

**Fecha:** 2026-12-01  
**Área:** 2 — adquisición de señales textuales  
**Paquete:** 0.12.68  
**Estado:** IMPLEMENTADO; BUILD ÁREA 2, SUITE Y AUDITOR APROBADOS  
**Procedencia:** fixtures QA originales creados dentro del proyecto; no se usan corpus ni herramientas lingüísticas de terceros.

## 1. Objetivo

Añadir un control de adquisición que observe cómo el extractor propio de unidades textuales se comporta por cada uno de los 97 tags BCP 47. El objetivo no es afirmar que haya un diccionario completo, sino comprobar que el sistema elige la estrategia declarada, conserva todos los spans y no convierte secuencias desconocidas en palabras inventadas.

## 2. Qué se mide por variante

El auditor ejecuta una entrada QA para cada tag y exige:
- resultado `complete`;
- reconstrucción exacta del texto mediante las unidades devueltas;
- spans UTF-16 contiguos, sin huecos ni solapamientos;
- estrategia correcta para el idioma base;
- clase de candidato adecuada;
- conservación exacta de los tramos que el léxico provisional no reconoce.

Los textos de prueba para zh/ja/th son sintéticos y en escritura sin espacios. Coreano usa una sonda de eojeol y vietnamita una sonda de sílabas ortográficas. Los otros idiomas usan el primer texto neutral QA del idioma base para comprobar candidatos ortográficos delimitados por espacios. Los tags regionales reutilizan la sonda de base; esto no valida dialectos.

## 3. Resultados exigidos para las escrituras sin espacios

### Chino — 9 variantes

Entrada QA: `我爱猫，他在山中。`

Candidatos reconocidos por la semilla interna: `我`, `爱`, `猫`, `他`, `在`. El tramo `山中` debe permanecer como `unresolved-script-run`. No se divide a la fuerza ni se elimina.

### Japonés — 2 variantes

Entrada QA: `私は猫です。山中の物語。`

Candidatos reconocidos por la semilla interna: `私`, `は`, `猫`, `です`, `の`, `物語`. El tramo `山中` debe quedar sin resolver como unidad íntegra.

### Tailandés — 2 variantes

Entrada QA: `ฉันรักแมว`

La semilla interna debe reconocer `ฉัน`, `รัก`, `แมว`. La prueba no declara que el léxico cubra tailandés completo ni que los límites sean lingüísticamente gold.

## 4. Otras estrategias

- Coreano — 3 variantes: conserva `고양이` y `집` como candidatos de unidad ortográfica/eojeol; no los presenta como análisis morfológico.
- Vietnamita — 2 variantes: conserva `Tôi`, `yêu`, `mèo` como candidatos silábicos; no los afirma como palabras léxicas confirmadas.
- Otros 25 idiomas — 79 variantes: candidatos ortográficos delimitados por espacios, no lemas ni palabras confirmadas.

## 5. Resultado CI del paquete 0.12.68

Workflow cruzado [#46703475239](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46703475239):

- Build/typecheck Área 2: **success**.
- Suite Área 2: **893/893**.
- Auditor QA: **success**.
- Sondas de unidades: **97/97 complete**, **0 partial**.
- Candidatos de unidad: **1.709**.
- Tramos no resueltos preservados: **11**.
- Spans de unidad comprobados: **3.607**.

El workflow global concluyó failure debido a tareas externas:
- Área 3: build falla por errores TS2345/TS18048/TS2532 en `src/multilingual-corpus-readiness.ts` (líneas 176, 180 y 182); su suite y la integración 2→3 se saltaron.
- Área 1: tres pruebas fallidas (320, 978 y 980).

No se modificó código de las carpetas 1/ o 3/. El CI independiente de Área 2 permitió validar su compilación, suite y auditor sin ocultarlos por los fallos externos.

Reporte completo con 97 filas: `2/reports/DATA-20-text-unit-probes-97-2026-12-01.json`.

## 6. Límites

El léxico chino/japonés/tailandés es una semilla pequeña de uso provisional. Los candidatos reconocidos no son vocabulario certificado, análisis morfológico, cobertura dialectal ni palabras aprobadas. Los unresolved son una salida deliberada de abstención para evitar inventar segmentaciones. Ningún texto de esta batería es escritura humana, corpus empírico o gold.

## 7. Puertas P0

- G-DATA-30: **0/30**.
- G-EXTRACT-30 integral: **0/30**.
- Corpus literario/dialogal humano recibido: **0 documentos**.
- Efecto de estas pruebas: `gateEffect: none`.
- Interpretación: **BLOQUEADA**.

## 8. Continuidad

1. Mantener las 97 pruebas en CI.
2. Ampliar casos sintéticos internos con combinantes, puntuación, mezcla de escrituras y variantes de espacios por idioma.
3. Ampliar el léxico interno solo como borrador provisional, con procedencia y revisión explícitas; nunca promover sus coincidencias a gold por una prueba técnica.
4. Medir tasas de cobertura y unresolved por variante sobre originales humanos cuando estén disponibles; conservar las limitaciones por separado.
5. No usar servicios, datasets, diccionarios funcionales ni herramientas de terceros. Todo desarrollo y contenido QA se crea dentro del proyecto.


## DATA-21 — segunda pasada con presupuesto limitado

Se ejecuta una segunda pasada por cada uno de los 97 tags con \`maxUnits: 1\`. Requiere \`partial\` intencional, una sola unidad, offset de cola igual al final de la unidad y conservación literal del resto del texto. Resultado CI #46704554145: 97/97 partial esperados; cola pendiente 9.672 unidades UTF-16; 97 spans del prefijo comprobados. La pasada completa sigue en 97/97 complete.

Reporte: \`../reports/DATA-21-text-unit-budget-97-2026-12-01.json\`; ficha: \`DATA_21_TEXT_UNIT_BUDGET_97_VARIANTS.md\`. Los estados parciales son pruebas de límite, no fallos ni nueva cobertura lingüística.


## DATA-22 — presupuestos de otras capas de adquisición

Además del presupuesto de unidades textuales, DATA-22 prueba el agotamiento de \`maxGraphemes\`, \`maxQuoteMarks\` y \`maxCandidates\` por cada variante. Los tres deben informar cola literal exacta. CI: 97/97 partial intencionales por capa; colas agregadas 14.578 (grafemas), 9.215 (citas) y 194 (números) unidades UTF-16. Ver \`DATA_22_LAYER_BUDGETS_97_VARIANTS.md\` y \`../reports/DATA-22-layer-budgets-97-2026-12-01.json\`.
