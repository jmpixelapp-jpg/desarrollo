# Puente de candidatos verbales a marcos predicativos anotados 0.1.0

Fecha: 2026-12-02  
Ámbito: `3/` — COMPRENSIÓN-30

## Propósito
Alinear coincidencias léxicas verbales con spans de predicado aportados mediante anotaciones explícitas. Para cada solapamiento, expone los participantes y roles que ya estaban registrados en el marco, junto con su procedencia.

## API
`bridgeMultilingualVerbalCandidatesToFrames({ snapshot, annotations })`

La función valida las anotaciones mediante `auditMultilingualPredicateFrames`, genera candidatos con el inventario superficial existente y compara sus spans con `predicateEvidence`.

## Estados y límites
Los tipos de coincidencia distinguen span exacto, contención y solapamiento parcial. El estado `annotation-alignment-only-not-predicate-validation` impide interpretar el alineamiento como validación gramatical. Los participantes y roles se copian, no se deducen. Se conservan todas las coincidencias cuando hay solapamientos múltiples.

## Procedencia
Las anotaciones mantienen `human-authored` o `synthetic-test`. Las pruebas de este módulo usan exclusivamente ejemplos sintéticos originales.

## Pruebas
9 pruebas sintéticas escritas; no ejecutadas.
