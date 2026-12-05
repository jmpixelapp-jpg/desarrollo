# DATA-189 — recibos de lote y cobertura ICU auxiliar 0.6.0

**Módulo:** `src/source-acquisition-batch.ts`  
**API:** `observeSourceAcquisitionBatch(input, options?)`  
**Versión:** `0.6.0`

## Cambio

Los recibos por documento y la cobertura por variante añaden cuatro observaciones del canal auxiliar `Intl.Segmenter` para zh/ja/th:

- `icuWordSegmentationStatus`: `not-applicable`, `complete`, `partial` o `unavailable`.
- `icuWordSegmenterLocale`: locale resuelto por ICU o `null`.
- `icuWordSegmentCount`: cantidad de spans word-like devueltos por ICU.
- `icuWordCandidateCount`: spans word-like que quedan completamente dentro de un `unresolved-script-run` primario.

La cobertura por tag agrega los cuatro estados en `icuWordSegmentationStatusCounts`, además de los totales de spans y candidatos. Los informes no incorporan texto fuente ni hashes adicionales.

## Separación semántica obligatoria

ICU es un canal auxiliar dependiente del runtime y de su versión de datos. Los spans son candidatos de segmentación, no anotación humana ni gold. No se añaden a `wordCandidates`, no sustituyen `unresolvedRuns`, no modifican `units`, no alteran offsets/superficies y no cambian `readyForGoldAnnotation`, los estados de adquisición ni los gates.

Para los idiomas fuera de zh/ja/th, el estado es `not-applicable`; no se interpreta como fallo. Para zh/ja/th, `complete` significa que el iterador ICU produjo spans válidos para el texto procesado, no que haya segmentado correctamente cada palabra.

## Prueba

`tests/source-acquisition-batch.test.mjs` comprueba un documento chino con ICU disponible y uno español donde el canal no aplica. Verifica que las métricas se agregan por tag, se mantienen separadas de las palabras principales y no cambian `gateEffect`.

## Límites

La disponibilidad de ICU no resuelve el problema de cobertura léxica de los idiomas CJK/Thai. El léxico interno sigue siendo pequeño y provisional; los tramos no cubiertos permanecen como `unresolved-script-run`. La revisión lingüística nativa y la validación gold siguen pendientes.
