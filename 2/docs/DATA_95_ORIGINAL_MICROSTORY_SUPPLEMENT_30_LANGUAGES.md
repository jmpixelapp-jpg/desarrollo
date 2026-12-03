# DATA-95 — 97 microcrónicas originales en 30 idiomas

**Área:** 2 — obtención y preparación de datos propios  
**Dataset:** `AREA2-DATA95-ORIGINAL-MICROSTORY-SUPPLEMENT`  
**Fecha de creación:** 2026-12-02  
**Estado inicial:** lote creado; CI pendiente de ejecución.

## Cobertura y diseño

- 30 idiomas base y 67 variantes regionales: 97 tags.
- Una microcrónica original de dos párrafos por tag.
- Géneros `original-community-microstory-1` y `original-variant-community-microstory-1`.
- Forma narrativa: una interrupción cotidiana y su resolución, con escenas independientes sobre biblioteca, transporte, vecindario, mercado, escuelas, espacios comunes, talleres y servicios.
- Los textos se compusieron individualmente para cada tag, sin una fuente común de traducción ni material textual de terceros.

## Procedencia y límites

Contenido original del proyecto asistido por IA: `humanAuthored:false`, `thirdPartyContentUsed:false`, `goldStatus:not-gold`, `productIntakeEligible:false`. No es escritura humana certificada, revisión nativa ni gold. Las etiquetas regionales representan objetivos de cobertura y no certifican naturalidad dialectal.

## Archivos y ejecución

- Datos: `data/original-written-microstory-supplement-30/written-microstory-supplement-30-data95.jsonl`
- Registro: `data/original-written-microstory-supplement-30/registry.json`
- Preparador: `scripts/prepare-original-microstory-supplement-30.mjs`
- Pruebas: `tests/original-microstory-supplement-30.test.mjs`
- Comando: `npm run prepare:original-microstory-supplement-30`

El preparador verifica UTF-8, catálogo 30/97, reparto 30/67, unicidad de IDs y textos, dos párrafos, procedencia y ausencia de duplicados exactos contra DATA-30 (1.940 escritos), DATA-92, DATA-93 y DATA-94 (97 cada uno; total previo esperado: 2.231). Las 97 piezas deben atravesar `acquireSourceText` con estado completo y sin discrepancias de escritura/dirección. El informe agregado no contiene texto fuente, superficies ni IDs.

## Estado de fase

DATA-95 no modifica gates ni inicia interpretación. La adquisición técnica completa significa que el extractor pudo recorrer los documentos y no equivale a comprensión semántica total, calidad nativa ni certificación humana. Los resultados finales se añadirán después de CI.
