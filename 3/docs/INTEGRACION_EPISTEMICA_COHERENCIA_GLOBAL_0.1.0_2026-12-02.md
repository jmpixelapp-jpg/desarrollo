# Integración epistemológica en coherencia global

Versión 0.1.0 — 2026-12-02 — COMPRENSIÓN-30

## API
`integrateNarrativeEpistemicTrajectoriesIntoGlobalCoherence({ globalCoherence, globalCoherenceProjectId, trajectories })` añade señales longitudinales de conocimiento al informe global ya generado.

## Integración sin pérdida de procedencia
El auditor global heredado valida evidencia contra un único snapshot y su informe no incluye projectId. Las trayectorias pueden abarcar varios documentos y revisiones. Por eso esta integración conserva un canal separado `epistemicSignals`, mantiene la evidencia original por documento y exige que el anfitrión declare el projectId del informe global. No inserta artificialmente evidencia interdocumental en clusters de un solo snapshot.

## Señales
Convergencia, divergencia, diferencia persistente, ambigüedad, historial insuficiente y conflicto de identidad. Solo los estados comparables generan `review-required`; los demás son `not-comparable`.

## Pruebas
Siete grupos sintéticos originales cubren integración, divergencia, diferencia persistente, ambigüedad, identidad conflictiva, mismatch de proyecto y conservación del informe base.

## Límites
No demuestra contradicciones factuales ni estados mentales. No altera el informe global base. Build, typecheck y ejecución de pruebas pendientes.
