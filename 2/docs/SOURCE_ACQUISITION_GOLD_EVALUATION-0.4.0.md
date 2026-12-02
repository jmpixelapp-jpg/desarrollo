# DATA-42 — evaluación gold de eojeol 0.4.0

**Módulo:** `src/source-acquisition-gold-evaluation.ts`

Se añade la familia evaluable `eojeol-candidate`. El predictor obtiene spans de `textUnits.eojeolCandidates` y asigna el tipo `eojeol`. La comparación conserva la exigencia de coincidencia exacta de familia, tipo y offsets UTF-16, y calcula TP, FP, FN, precision, recall y F1 por tag de variante.

La familia comparte el estado de completitud de la capa de unidades: si `textUnits.status` es parcial, su métrica también queda parcial. Los documentos que no tengan eojeol deben disponer de cobertura vacía revisada cuando se incluyan en un corpus gold.

Las pruebas de regresión son fixtures técnicas creadas para comprobar spans exactos; no son gold humano válido ni cambian puertas. Esta evaluación mantiene `gateEffect: none`.
