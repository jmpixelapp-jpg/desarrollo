# DATA-96 — 97 cartas comunitarias originales en 30 idiomas

**Área:** 2 — obtención y preparación de datos propios  
**Dataset:** `AREA2-DATA96-ORIGINAL-LETTER-SUPPLEMENT`  
**Fecha de creación:** 2026-12-02  
**Estado inicial:** lote creado; CI pendiente de ejecución.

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

## Estado de fase

DATA-96 no modifica gates ni inicia interpretación. La adquisición técnica completa significa que el extractor pudo recorrer los documentos; no equivale a comprensión semántica total, calidad nativa ni certificación humana. Los resultados se añadirán después de CI.
