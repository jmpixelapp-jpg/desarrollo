# DATA-34 — Lote de adquisición con familia de puntuación 0.2.0

**Módulo:** `src/source-acquisition-batch.ts`  
**API:** `observeSourceAcquisitionBatch(input, options?)`  
**Versión:** `SOURCE_ACQUISITION_BATCH_VERSION = 0.2.0`  
**Extractor de superficie:** 0.5.0

## Cambio funcional

El lote incorpora la familia `punctuation-mark` a `SOURCE_ACQUISITION_BATCH_FAMILIES`, los contadores por documento y las métricas agregadas por variante. Cada marca cuenta una vez y conserva su span en el resultado del observador; el recibo agregado devuelve solo cantidades, nunca el manuscrito.

La familia usa `result.punctuation.marks.length`. El estado de familia es parcial cuando `result.punctuation.status` es parcial. Un lote no puede presentar como completa esta familia si el observador agotó el presupuesto.

## Presupuesto

La opción pública nueva es `maxPunctuationMarks`, limitada por el rango publicado en `source-punctuation-observations.ts`. El valor se pasa al observador de superficie. Si se agota, el documento agrega `punctuation-mark` a `partialFamilies`, cambia `extractionStatus` a `partial` y la métrica de variante refleja ese estado.

## Contrato y límites

- Versión de lote: 0.2.0; la salida de superficie sigue declarando 0.5.0.
- No se cambia la estructura de procedencia, atestaciones ni firma Ed25519.
- No cambia `gateEffect: none`.
- Los contadores por familia miden spans recuperados; no son precisión lingüística.
- La tabla de signos es finita y propia del proyecto; no representa toda la puntuación Unicode ni todas las convenciones regionales.
- No se incorpora contenido, código funcional ni recursos de terceros.

## Pruebas

Se añaden pruebas para contar signos, reportar la familia por variante, hacer parcial el recibo al limitar marcas y rechazar un presupuesto inválido. Son fixtures de software; no son corpus humano, gold adjudicado ni evidencia de revisión lingüística.
