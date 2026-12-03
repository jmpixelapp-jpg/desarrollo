# DATA-105 — relatos originales de historia oral comunitaria

Lote independiente de 97 escritos: 30 tags base y 67 variantes regionales, un escrito por tag. Cada relato se compuso directamente para el tag declarado; no se tradujo una semilla común.

- JSONL: `written-oral-history-supplement-data105.jsonl`
- Registro: `registry.json`
- Preparador: `scripts/prepare-original-oral-history-supplement-97.mjs`
- Pruebas: `tests/original-oral-history-supplement-97.test.mjs`
- Comando: `npm --prefix 2 run prepare:original-oral-history-supplement-97`

Procedencia: original asistido por IA, no humano certificado, no gold y no apto para ingesta de producto. La etiqueta regional acredita el tag objetivo del borrador, no certificación dialectal nativa. El lote no altera DATA-30 y no cambia gates.

Preflight estático medido: 97 tags/IDs/fuentes/textos únicos, 30+67 documentos, tres párrafos por escrito y 55.740 puntos de código. Informe: `../../reports/data105-original-oral-history-content-preflight.json`. Este resultado no sustituye la ejecución de `acquireSourceText`; CI sigue siendo el gate de adquisición.
