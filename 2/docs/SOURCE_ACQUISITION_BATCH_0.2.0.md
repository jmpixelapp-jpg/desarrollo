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


## DATA-34 — validación posterior al merge (2026-12-02)

Commit integrado en `main`: `874932223b305a3733e95682601fbfc0aea5b31f`. Paquete 0.12.85; lote 0.2.0; ingesta JSONL 0.2.0; evaluador gold 0.3.0.

**Resultados verificados en CI del commit integrado:**
- Typecheck/build de Áreas 1, 2 y 3: success.
- Suite de Área 2: **942/942 aprobadas, 0 fallidas**.
- Auditoría de paquetes originales de idiomas y verificación de muestras base: success.
- Ingesta local de recursos originales en Área 2: success.
- Auditoría de QA sintético (30 idiomas / 97 variantes): success; sus muestras siguen siendo sintéticas/no empíricas.
- Integración real Área 2 → Área 3: **16/16 aprobadas**.
- Integración cruzada Área 1 → Área 2 → Área 3: **23/23 aprobadas**.
- La suite de Área 3 queda **1413/1414**: un único fallo externo a esta carpeta en `3/tests/narrative-temporal-relation-candidates.test.mjs`, test `classifies explicit simultaneity markers for all 30 target languages`, marcador `ta` (tailandés), esperado 1 y actual 0. No se modificó Área 3 en DATA-34.

Workflows: [Área 2–3 #46783889830](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46783889830) y [contratos cruzados #46783889798](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46783889798). Ambos workflows aparecen globalmente `failure` exclusivamente por esa prueba de Área 3; sus etapas de Área 2 y las integraciones indicadas finalizaron en success.

**Puertas y evidencia empírica sin cambio:** RUNTIME-30 0/30 aceptados; G-DATA-30 0/30; G-EXTRACT-30 integral 0/30; corpus humano literario/dialogal recibido 0; interpretación BLOQUEADA. DATA-34 traza signos ya extraídos; no convierte fixtures sintéticas en corpus humano/gold ni valida normas de puntuación por variante.
