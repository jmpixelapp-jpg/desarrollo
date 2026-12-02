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
