# DATA-97 — 97 ensayos argumentativos originales en 30 idiomas

**Área:** 2 — obtención y preparación de datos propios  
**Dataset:** `AREA2-DATA97-ORIGINAL-ARGUMENTATIVE-ESSAY-SUPPLEMENT`  
**Fecha de creación:** 2026-12-02  
**Estado:** 97/97 ensayos adquiridos técnicamente; CI de Área 2 y las integraciones confirmadas.

## Cobertura y diseño

- 30 idiomas base y 67 variantes regionales: 97 tags.
- Un ensayo argumentativo original de dos párrafos por tag.
- Géneros `original-argumentative-essay-1` y `original-variant-argumentative-essay-1`.
- Estructura argumental: postura explícita, razones, reconocimiento de un contrapunto práctico y propuesta equilibrada.
- Temas sobre bibliotecas, espacios públicos, transporte, educación, servicios comunitarios, accesibilidad, sostenibilidad y mantenimiento.
- Los 97 textos se redactaron individualmente para sus tags, sin traducción desde una fuente común ni contenido textual de terceros.

## Procedencia y límites

Contenido original del proyecto asistido por IA: `humanAuthored:false`, `thirdPartyContentUsed:false`, `goldStatus:not-gold`, `productIntakeEligible:false`. No es escritura humana certificada, revisión nativa ni gold. Los tags regionales son objetivos de cobertura, no certificaciones de naturalidad dialectal.

## Archivos y ejecución

- Datos: `data/original-written-argumentative-essay-supplement-30/written-argumentative-essay-supplement-30-data97.jsonl`
- Registro: `data/original-written-argumentative-essay-supplement-30/registry.json`
- Preparador: `scripts/prepare-original-argumentative-essay-supplement-30.mjs`
- Pruebas: `tests/original-argumentative-essay-supplement-30.test.mjs`
- Comando: `npm run prepare:original-argumentative-essay-supplement-30`

El preparador comprueba UTF-8, catálogo 30/97, reparto 30/67, unicidad de IDs/textos, dos párrafos, procedencia y ausencia de duplicados exactos contra DATA-30 (1.940 escritos) y DATA-92 a DATA-96 (97 escritos cada uno; total previo esperado: 2.425). Las 97 piezas deben atravesar `acquireSourceText` con estado completo y sin discrepancias de escritura/dirección. El informe agregado no contiene texto fuente, superficies ni IDs.

## Resultados de validación CI

- [Área 2→3, ejecución 47021440310](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47021440310): `success`. Área 2: **1.086/1.086**; Área 3: **2.243/2.243**; integración 2→3: **16/16**. Las pruebas DATA-97 608 y 609 pasaron; la segunda ejecuta el preparador para los 97 tags y comprueba 97/97 completas, cero parciales, deduplicación contra 2.425 documentos previos y ausencia de discrepancias de escritura/dirección.
- [Integración transversal, ejecución 47021440184](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47021440184): `success`. Área 1: **1.745/1.745**; Área 2: **1.086/1.086**; Área 3: **2.243/2.243**; integración transversal: **23/23**.
- Los ocho archivos de DATA-97 permanecen en el HEAD de `main` que ejecutó ambos workflows.

## Diagnóstico de segmentación provisional

El estado `complete` certifica que el documento fue recorrido sin truncamiento y que pasó los controles declarados de escritura/dirección; **no** significa que cada palabra haya sido segmentada o reconocida. En `zh`, `ja` y `th`, el motor actual utiliza coincidencias de un léxico interno provisional y mantiene como residuos no resueltos las secuencias que no encuentra. No fuerza cortes para aparentar cobertura.

El resultado agregado por idioma informa `provisionalLexiconCandidates`, `unresolvedGraphemes`, `unresolvedGraphemesPer1000Graphemes` y `unresolvedGraphemesPercent`. Estos valores miden el comportamiento del extractor, no validan que un candidato sea una palabra correcta ni prueban comprensión lingüística. La prueba diagnóstica imprime los valores de `zh`, `ja` y `th` en el log de CI para priorizar futuras mejoras de adquisición/preparación.

## Diagnóstico medido de segmentación provisional en DATA-97

La prueba de diagnóstico imprimió estos valores por idioma en el workflow [Área 2→3, ejecución 47021999264](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47021999264). La suite de Área 2 terminó en **1.086/1.086**, sin fallos ni cancelaciones:

| Idioma | Documentos del lote | Candidatos del léxico provisional | Grafemas | Grafemas no resueltos | Porcentaje no resuelto |
|---|---:|---:|---:|---:|---:|
| Chino (zh) | 9 | 86 | 1.162 | 923 | 79,43 % |
| Japonés (ja) | 2 | 57 | 288 | 203 | 70,49 % |
| Tailandés (th) | 2 | 31 | 459 | 370 | 80,61 % |

Estos números describen únicamente el lote DATA-97 y el extractor vigente. Los candidatos son coincidencias internas provisionales; no equivalen a palabras verificadas. Los grafemas no resueltos permanecen visibles y no se fuerzan cortes. Esta es una deuda concreta de preparación léxica para esos tres idiomas; no se debe confundir con la cobertura de adquisición documental 97/97 ni con comprensión semántica.

## Estado de fase

DATA-97 no modifica gates ni inicia interpretación. La adquisición técnica significa que el extractor pudo recorrer los documentos; no equivale a comprensión semántica total, calidad nativa ni certificación humana. La CI confirmó 97/97 documentos completos, 0 parciales, 97 textos únicos, 0 discrepancias de escritura/dirección y 0 duplicados exactos frente a los 2.425 documentos anteriores. La adquisición técnica no equivale a comprensión semántica total, calidad nativa ni certificación humana.
