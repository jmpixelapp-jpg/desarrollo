# Evidencia de referencias indirectas — COMPRENSIÓN-30

Fecha: 2026-12-02

## Alcance

Se añadió `src/narrative-indirect-reference-evidence.ts`, exportado desde `src/index.ts`. La función pública `validateNarrativeIndirectReferenceEvidence` valida anotaciones explícitas que relacionan una entidad fuente con una entidad objetivo mediante una relación indirecta.

Tipos admitidos por el contrato:
- `part-whole`
- `member-group`
- `role-association`
- `event-participant`
- `possessive-association`
- `other-explicit`

Cada afirmación contiene IDs de entidades, ID de anotación, estado supported/ambiguous y dos evidencias textuales. Ambas evidencias se comprueban contra snapshots exactos del mismo proyecto; se verifican documento, revisión, offsets, fragmento literal y límites Unicode. Se rechazan IDs duplicados, autorrelaciones, snapshots duplicados y mezcla de proyectos.

## Límite semántico esencial

Este módulo no descubre relaciones indirectas ni decide que una relación sea verdadera. Valida que una anotación upstream explícita esté estructuralmente bien formada y que sus dos fragmentos existan exactamente en los snapshots entregados.

`status: supported` conserva el estado declarado por la fuente de anotación; no equivale a una demostración semántica del motor. Las relaciones indirectas tampoco son correferencia: no se convierten automáticamente en antecedentes de pronombres ni en identidades equivalentes.

Toda salida conserva `resolutionStatus: not-confirmed`. No se infieren relaciones a partir de proximidad, posesión, conocimiento del mundo o continuidad narrativa.

## Pruebas

Se añadió `tests/narrative-indirect-reference-evidence.test.mjs`:
- relación explícita entre dos documentos;
- fixture estructural sintético para cada uno de los 30 códigos;
- preservación de estado ambiguous;
- rechazo de evidencia alterada, proyectos mezclados, IDs duplicados y autorrelaciones;
- rechazo de offsets que dividen un par sustituto Unicode.

Los fixtures son sintéticos originales. No son ejemplos lingüísticos auténticos, corpus externos ni validación humana de relaciones indirectas.

## Estado

No se ejecutaron `npm test` ni `npm run typecheck` en esta actualización. Los resultados de CI deben consultarse en GitHub Actions; la ausencia de estados asociados a un commit no demuestra que la suite haya pasado. La validación semántica humana permanece en **0/30 idiomas**.
