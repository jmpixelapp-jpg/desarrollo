# DATA-34 — Ingesta JSONL con familia de puntuación 0.2.0

**Módulo:** `src/source-corpus-jsonl-ingestion.ts`  
**API:** `ingestSourceCorpusJsonlResource(input)`  
**Versión:** 0.2.0

## Cambio funcional

La ingesta de recursos literarios, dialogales y gold incluye ahora `punctuation-mark` en los recibos por documento y en las métricas agregadas por variante. El recuento se deriva exclusivamente de `observeNarrativeSourceSurface(...).punctuation.marks`.

No se guarda ni devuelve el cuerpo del documento. La familia informa cantidades, mientras cada span exacto sigue disponible en la salida del observador que procesó la instantánea.

## Presupuesto

Se añade `maxPunctuationMarksPerDocument`. Su límite es validado contra los máximos publicados por el productor de puntuación y se transmite a la observación conjunta. Cuando se agota, cada recibo afectado presenta:

- `familyCounts["punctuation-mark"]` con las marcas efectivamente emitidas;
- `partialFamilies` con `punctuation-mark`;
- `extractionStatus: "partial"`.

La ingesta y su estado de variante no pueden quedar marcados como observados completos si una capa está parcial.

## Integridad y procedencia

Se mantienen sin cambio la verificación de bytes, byteLength, SHA-256, UTF-8, idioma/variante, titularidad del proyecto, revisión y atestaciones Ed25519. La familia nueva no altera la autenticación, el manifiesto ni la clasificación de origen.

`gateEffect` sigue siendo `none`. Tener marcas contabilizadas no aprueba el recurso ni abre G-DATA-30/G-EXTRACT-30. Los fixtures siguen sin contar como corpus humano/gold.
