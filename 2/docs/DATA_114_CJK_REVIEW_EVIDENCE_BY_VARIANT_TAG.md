# DATA-114 — cola de revisión CJK con evidencia separada por variante regional

**Fecha:** 3 de diciembre de 2026  
**Área:** `2/` — minería CJK y revisión del corpus  
**Estado:** implementación en rama aislada; pendiente de CI.

## Brecha que corrige

El minero CJK agrupaba la evidencia de candidatos por idioma base (`zh`, `ja`, `th`). Aunque la cola resultante conservaba train/holdout y dos canales de candidatos, no permitía saber en qué variantes regionales aparecía una superficie ni distinguir la recurrencia de `zh-Hans` de `zh-Hant`, `ja` de `ja-JP` o `th` de `th-TH`.

## Entrega técnica

`mine-cjk-residual-candidates.mjs` mantiene el resultado histórico `languages` y añade `byTag`, usando el `variantTag` de cada documento y el catálogo de objetivos 30/97. Por cada tag se calcula:

- número de documentos y reparto train/holdout/partial con la misma partición SHA-256 por `documentId`;
- candidatos de límites exactos (`exactBoundaryNgram`) y segmentos completos ICU (`icuWholeWord`) separados;
- documentos y ocurrencias de evidencia en entrenamiento y reserva para cada candidato;
- límite de candidatos independiente por tag, sin recortar el agregado por idioma.

`build-cjk-residual-review-queue.mjs` conserva ahora las vistas `languages` y `byTag`. Valida que los documentos por tag sumen el total de origen y que los subtotales por tags concilien con cada idioma base. Las superficies se pueden revisar como candidatos, pero toda fila mantiene `pending-native-linguistic-review`.

## Política de seguridad de datos

- La partición sigue siendo documental y determinista: un documento nunca aparece en train y holdout a la vez.
- No se añaden pasajes, texto completo, IDs, rutas ni hashes de origen a la cola.
- Los dos canales siguen independientes; el solapamiento se marca explícitamente y no se suma como candidato único sin deduplicación por idioma/tag.
- No hay inserción automática al léxico, no se elevan puertas y la interpretación del producto permanece bloqueada.

## Pruebas

- La regresión de inventario real comprobará los 13 tags, 415 documentos y la suma por idioma base/tag.
- La regresión de cola usa la misma superficie china en `zh-Hans` y `zh-Hant` con evidencias train/holdout diferentes; verifica que la evidencia permanezca separada.
- Se mantienen los tests previos de offsets UTF-16, límites ICU, canales independientes, filtros de candidatos y privacidad.

## Ejecución

```bash
npm --prefix 2 run mine:cjk-residual-candidates:with-review-queue
npm --prefix 2 test
```

## Criterios de aceptación

1. `byTag` debe incluir los 13 tags registrados de zh/ja/th, aunque un tag no tenga candidato elegible.
2. Los documentos de `byTag` deben sumar 415; sus subtotales deben coincidir con los 283 zh, 66 ja y 66 th.
3. Para cada candidato, train/holdout debe permanecer dentro de los documentos disponibles de su tag.
4. La cola por idioma y la cola por tag deben mantenerse independientes y conciliables.
5. `approvedLexiconInsertions = 0` y `automaticLexiconInsertion = false`.

Los textos origen son escritos propios asistidos por IA, no corpus humano certificado ni gold. La recurrencia por tag es una pista de revisión, no prueba de palabra válida, naturalidad dialectal ni morfología.