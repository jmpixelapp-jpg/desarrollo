# Trazabilidad de menciones pronominales en contexto interdocumental

Versión 0.1.0 — 2026-12-02 — COMPRENSIÓN-30

## Cambio
`NarrativeCrossDocumentReferenceContextItem` expone ahora `pronounOccurrences`: las menciones exactas del candidato en el documento del pronombre, con `documentId`, `documentOrder` y evidencia íntegra (proyecto, documento, revisión, offsets y fragmento).

## Razón
Antes se verificaba internamente que existiera una mención candidata exacta, pero el informe de salida solo indicaba `candidateMentionVerified: true`. La procedencia textual de esa verificación no quedaba disponible para auditorías posteriores. El nuevo campo conserva la evidencia que sustenta la marca.

## Garantías
- Solo se incluyen ocurrencias con `exactCandidateMention` y documento igual a `pronounDocumentId`.
- La evidencia se valida contra el snapshot exacto, incluida la integridad de pares sustitutos Unicode.
- Se conserva el orden documental upstream; no se infiere cronología.
- Las menciones descriptivas de otros documentos permanecen separadas.
- `contextResolutionStatus` continúa siendo `not-confirmed`: no se resuelve correferencia ni se fusionan identidades.

## Pruebas
Se amplió la suite sintética original con comprobación del fragmento, documento, revisión y orden de la mención pronominal. Las pruebas no se han ejecutado en este entorno.
