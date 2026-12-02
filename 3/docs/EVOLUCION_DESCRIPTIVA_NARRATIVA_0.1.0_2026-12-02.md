# Evolución descriptiva narrativa interdocumental — COMPRENSIÓN-30

Fecha: 2026-12-02

## API

`buildNarrativeDescriptiveEvolution({ trail, work, continuity, snapshots, bindings })`

Organiza las observaciones descriptivas ya anotadas por documento y las presenta bajo grupos de continuidad. Cada vínculo `entityId → continuityGroupId` debe ser explícito. La aparición debe corresponder al documento y revisión de al menos un personaje del grupo.

## Estados

- `candidate-evolution`: dos o más observaciones candidatas sin ambigüedad registrada.
- `ambiguous-evolution`: existe al menos una observación ambigua.
- `insufficient-observations`: menos de dos observaciones.
- `resolutionStatus: not-confirmed`: ninguna de estas etiquetas confirma que las descripciones pertenezcan al mismo personaje o indiquen un cambio real.

Los grupos con `identity-conflict` se conservan y se identifican como conflictivos; no se convierten en continuidad aceptada.

## Integridad

- Revalida la evidencia descriptiva contra el snapshot exacto.
- Comprueba proyecto, revisión, pertenencia documental y bindings.
- Rechaza IDs y bindings duplicados.
- Conserva orden documental y offsets originales.
- No deduce rasgos, alias, cambios físicos, psicológicos, roles ni identidad.
- Los perfiles históricos referidos upstream no se revalidan en este módulo.

## Pruebas

Ocho grupos sintéticos originales: evolución candidata, ambigüedad, observación insuficiente, evidencia alterada, documento fuera del grupo, binding duplicado, conflicto de identidad y deduplicación de una mención ambigua asignada a dos entidades del mismo grupo.

## Validación pendiente

No se han ejecutado build, typecheck ni pruebas. Los fixtures no constituyen corpus auténtico ni evaluación lingüística. La comprensión validada por humanos permanece en 0/30 idiomas.