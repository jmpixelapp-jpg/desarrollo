# DATA-34 — Evaluación gold de puntuación 0.3.0

**Módulo:** `src/source-acquisition-gold-evaluation.ts`  
**API:** `evaluateSourceAcquisitionGold(input, options?)`  
**Versión:** 0.3.0

## Familia evaluable

Se incorpora `punctuation-mark` a `SourceAcquisitionFamily` y al catálogo de familias gold. Cada predicción se registra como span UTF-16 exacto del texto fuente; su `kind` corresponde al rol tipográfico del productor, por ejemplo `separator`, `interrogative` o `sentence-terminal`.

Se comparan las marcas predichas con anotaciones gold por documento, familia, rol y span exacto. No se normalizan ni se mueven offsets. La familia vacía requiere una cobertura `reviewedEmpty` adjudicada como cualquier otra familia.

## Parcialidad

La opción `maxPunctuationMarks` permite reproducir un presupuesto agotado. Cuando el extractor devuelve parcialidad, la métrica `punctuation-mark` también queda `partial`; los falsos negativos se computan sobre las anotaciones gold no recuperadas dentro de la salida observada y no se confunden con una métrica completa.

## Límites

- Medir spans y roles no valida normas editoriales ni comprensión.
- La tabla de signos permanece parcial y de desarrollo propio.
- No hay corpus gold lingüístico incorporado por DATA-34; las regresiones son fixtures sintéticas.
- `gateEffect` permanece `none`; ninguna puerta de cobertura se modifica.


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
