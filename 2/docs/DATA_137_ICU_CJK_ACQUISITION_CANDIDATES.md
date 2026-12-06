## DATA-137 — candidatos de segmentación ICU en adquisición CJK (3 de diciembre de 2026)

- `src/source-text-units.ts` expone `icuWordSegments` e `icuWordCandidates` en un canal auxiliar separado, con estado `not-applicable/complete/partial/unavailable` y locale resuelto.
- El canal auxiliar solo se calcula para zh/ja/th y solo sobre el prefijo procesado. Cada span conserva offsets UTF-16 y se comprueba contra `text.slice(start,end)`.
- `units`, `wordCandidates` y `unresolvedRuns` permanecen intactos. Los candidatos ICU no se consideran palabras confirmadas ni se agregan al léxico automáticamente.
- `scripts/audit-cjk-residual-patterns.mjs` y `scripts/mine-cjk-residual-candidates.mjs` reutilizan los mismos spans de adquisición en lugar de volver a segmentar cada documento.
- La CLI directa muestra solo conteos/estado/locale; no publica superficies. Pruebas: `tests/source-text-units.test.mjs`, `tests/cjk-residual-candidate-miner.test.mjs` y `tests/observe-source-text-cli.test.mjs`.

**Límite:** `Intl.Segmenter` depende de la versión ICU del runtime. Es una propuesta reproducible dentro de la misma ejecución, no un diccionario, análisis morfológico, revisión nativa ni certificación gold. G-DATA-30/G-EXTRACT-30 no se alteran; la interpretación que dependa de estos datos sigue sujeta a sus gates, mientras el desarrollo independiente de COMPRENSIÓN-30 continúa en paralelo.

---

