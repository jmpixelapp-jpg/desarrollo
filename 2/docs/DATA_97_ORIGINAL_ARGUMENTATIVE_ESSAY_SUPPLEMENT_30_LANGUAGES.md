# DATA-97 — 97 ensayos argumentativos originales en 30 idiomas

**Área:** 2 — obtención y preparación de datos propios  
**Dataset:** `AREA2-DATA97-ORIGINAL-ARGUMENTATIVE-ESSAY-SUPPLEMENT`  
**Fecha de creación:** 2026-12-02  
**Estado inicial:** lote creado; CI pendiente de ejecución.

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

## Estado de fase

DATA-97 no modifica gates ni inicia interpretación. La adquisición técnica significa que el extractor pudo recorrer los documentos; no equivale a comprensión semántica total, calidad nativa ni certificación humana. Los resultados se añadirán después de CI.
