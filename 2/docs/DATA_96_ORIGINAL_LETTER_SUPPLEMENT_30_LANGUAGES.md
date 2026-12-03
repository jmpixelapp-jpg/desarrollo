# DATA-96 — 97 cartas comunitarias originales en 30 idiomas

**Área:** 2 — obtención y preparación de datos propios  
**Dataset:** `AREA2-DATA96-ORIGINAL-LETTER-SUPPLEMENT`  
**Fecha de creación:** 2026-12-02  
**Estado:** 97/97 cartas adquiridas técnicamente; CI de Área 2 y las integraciones confirmadas.

## Cobertura y diseño

- 30 idiomas base y 67 variantes regionales: 97 tags.
- Una carta original de dos párrafos por tag.
- Géneros `original-community-letter-1` y `original-variant-community-letter-1`.
- Forma textual: correspondencia práctica para solicitar, reportar, coordinar o agradecer acciones en bibliotecas, centros comunitarios, mercados, escuelas, transporte, parques y espacios compartidos.
- Las piezas se redactaron individualmente para cada tag, sin traducción desde un texto fuente común ni contenido textual de terceros.

## Procedencia y límites

Contenido original del proyecto asistido por IA: `humanAuthored:false`, `thirdPartyContentUsed:false`, `goldStatus:not-gold`, `productIntakeEligible:false`. No es escritura humana certificada, revisión nativa ni gold. Los tags regionales son objetivos de cobertura, no certificaciones de naturalidad dialectal.

## Archivos y ejecución

- Datos: `data/original-written-letter-supplement-30/written-letter-supplement-30-data96.jsonl`
- Registro: `data/original-written-letter-supplement-30/registry.json`
- Preparador: `scripts/prepare-original-letter-supplement-30.mjs`
- Pruebas: `tests/original-letter-supplement-30.test.mjs`
- Comando: `npm run prepare:original-letter-supplement-30`

El preparador verifica UTF-8, catálogo 30/97, reparto 30/67, unicidad de IDs y textos, dos párrafos, procedencia y ausencia de duplicados exactos contra DATA-30 (1.940 escritos), DATA-92, DATA-93, DATA-94 y DATA-95 (97 escritos cada uno; total previo esperado: 2.328). Las 97 cartas deben atravesar `acquireSourceText` con estado completo y sin discrepancias de escritura/dirección. El informe agregado no contiene texto fuente, superficies ni IDs.

## Resultados de validación CI

- [Área 2→3, ejecución 47020725970](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47020725970): `success`. Área 2: **1.084/1.084**; Área 3: **2.243/2.243**; integración 2→3: **16/16**. Las pruebas DATA-96 612 y 613 pasaron; la segunda ejecuta el preparador para los 97 tags y comprueba 97/97 completas, cero parciales, duplicación contra 2.328 documentos previos y ausencia de mismatch de escritura/dirección.
- [Integración transversal, ejecución 47020725994](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47020725994): `success`. Área 1: **1.744/1.744**; Área 2: **1.084/1.084**; Área 3: **2.243/2.243**; integración transversal: **23/23**.
- Los ocho archivos de DATA-96 permanecen en el HEAD de `main` que ejecutó ambos workflows.

## Estado de fase

DATA-96 no modifica gates ni inicia interpretación. La adquisición técnica completa significa que el extractor pudo recorrer los documentos; no equivale a comprensión semántica total, calidad nativa ni certificación humana. La CI confirmó 97/97 documentos completos, 0 parciales, 97 textos únicos, 0 discrepancias de escritura/dirección y 0 duplicados exactos frente a los 2.328 documentos anteriores. La adquisición técnica no equivale a comprensión semántica total, calidad nativa ni certificación humana.
