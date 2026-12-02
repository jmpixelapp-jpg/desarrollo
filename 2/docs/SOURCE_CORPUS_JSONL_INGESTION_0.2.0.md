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
