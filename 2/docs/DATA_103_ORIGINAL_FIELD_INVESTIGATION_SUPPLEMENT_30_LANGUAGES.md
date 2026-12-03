# DATA-103 — 30 escritos originales de investigación de campo

**Fecha:** 3 de diciembre de 2026. **Área:** 2 — obtención y preparación de datos.

## Contenido

Se incorporan 30 escritos originales, uno por cada idioma base del catálogo: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no y ta. Cada documento contiene tres párrafos: observación de una incidencia, comprobación y registro de resultados. Cada texto se compuso directamente en su idioma; no es traducción de una semilla común.

## Archivos y ejecución

- Datos: data/original-written-field-investigation-supplement-30/written-field-investigation-supplement-data103.jsonl
- Registro: data/original-written-field-investigation-supplement-30/registry.json
- Preparador: scripts/prepare-original-field-investigation-supplement-30.mjs
- Pruebas: tests/original-field-investigation-supplement-30.test.mjs
- Informe: reports/data103-original-field-investigation-acquisition.json
- Comando: npm --prefix 2 run prepare:original-field-investigation-supplement-30

## Validación

El preparador exige exactamente 30 idiomas base, IDs y textos únicos, tres párrafos por texto, longitud mínima por párrafo, coincidencia de escritura/dirección y deduplicación exacta contra DATA-30 y DATA-92 a DATA-102. Cada escrito atraviesa acquireSourceText; los parciales y desajustes provocan fallo. El informe agrega métricas globales y por idioma sin texto fuente, superficies, IDs ni spans.

## Procedencia y límites

Los textos son originales del proyecto asistidos por IA; no son escritura humana certificada, revisión nativa ni gold. La adquisición completa acredita el recorrido técnico, no comprensión semántica ni naturalidad nativa. DATA-103 permanece como suplemento separado, no eleva gates y no inicia interpretación narrativa.

**Estado inicial:** los archivos y pruebas se incorporan en esta rama; la adquisición y CI aún deben ejecutarse.