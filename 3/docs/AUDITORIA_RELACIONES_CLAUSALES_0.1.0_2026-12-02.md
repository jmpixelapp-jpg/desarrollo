# Auditoría de relaciones entre cláusulas — 0.1.0

Fecha: 2026-12-02. Ámbito: `3/`, COMPRENSIÓN-30.

## API
`auditMultilingualClauseRelations({ snapshot, frames, relations })` valida vínculos anotados entre proposiciones identificadas por marcos predicativos.

## Tipos
Coordinación, subordinación, relativa, complemento, adverbial, condicional, causal, temporal, concesiva, finalidad y otra. La dirección se conserva mediante `headPropositionId` y `dependentPropositionId`.

## Evidencia y límites
Verifica la revisión y el fragmento de la relación; el conector es opcional y, si se aporta, debe quedar dentro de esa evidencia. No deduce la función a partir del conector, ni convierte una etiqueta causal/temporal en inferencia automática.

## Pruebas
12 grupos de fixtures originales `synthetic_test`; no ejecutados.
