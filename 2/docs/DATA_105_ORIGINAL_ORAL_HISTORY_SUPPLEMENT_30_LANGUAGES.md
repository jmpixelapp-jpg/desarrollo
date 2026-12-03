# DATA-105 — 97 relatos originales de historia oral comunitaria

**Fecha:** 3 de diciembre de 2026. **Área:** 2 — obtención y preparación de escritos en 30 idiomas y 97 tags.

## Entrega

Se incorporan 97 relatos originales de tres párrafos: 30 tags base y 67 variantes regionales. Cada texto se compuso directamente en la lengua/tag declarado, sin semilla común ni traducción encadenada. El tema general es la preservación de memorias comunitarias, pero los escenarios, fuentes, objetos y conflictos documentales varían por idioma y locale.

## Archivos y ejecución

- Datos: `data/original-written-oral-history-supplement-30/written-oral-history-supplement-data105.jsonl`
- Registro: `data/original-written-oral-history-supplement-30/registry.json`
- Preparador: `scripts/prepare-original-oral-history-supplement-97.mjs`
- Pruebas: `tests/original-oral-history-supplement-97.test.mjs`
- Comando: `npm --prefix 2 run prepare:original-oral-history-supplement-97`

El preparador valida el catálogo exacto 30/97, reparto 30+67, tres párrafos, longitud, IDs/textos únicos, procedencia y deduplicación exacta frente a DATA-30 y DATA-92–DATA-104. Cada registro debe completar `acquireSourceText` sin mismatch de escritura ni dirección. El informe agrega métricas por idioma/tag y no incluye manuscritos, superficies, IDs ni hashes de texto individuales.

## Separación y límites

Son escritos originales asistidos por IA: no son textos humanos certificados, gold ni muestras dialectales validadas por hablantes nativos. El lote se mantiene separado del DATA-30 principal, de las fuentes externas CC0, de los datos QA y del producto. No modifica gates ni inicia interpretación narrativa.

## Preflight de contenido medido

El JSONL contiene 97/97 tags únicos, 30 escritos base y 67 regionales, 97 IDs de documento y fuente únicos, y 97 textos únicos. Los 97 documentos tienen tres párrafos. Total: 55,740 puntos de código; rango de longitud documental: 183–869 puntos de código; mínimo por párrafo: 49. Desglose completo: `reports/data105-original-oral-history-content-preflight.json`.

Este preflight comprueba estructura y unicidad, no la adquisición del extractor. **Adquisición por `acquireSourceText`, deduplicación contra corpus previo y minería CJK: pendientes de CI.**
