# Síntesis multidimensional del estado de personajes — 0.1.0

Fecha: 2026-12-02. Ámbito exclusivo: `3/`, COMPRENSIÓN-30.

## Función
`synthesizeNarrativeCharacterState({ evolution })` reúne en checkpoints las facetas de conocimiento, decisiones, acciones e impactos. Agrupa por continuidad de identidad ya revisada, `timelineId`, documento y revisión. Los tipos permanecen separados.

## Enlaces entre dimensiones
Solo genera `same-exact-evidence-across-facet-kinds` cuando dos o más tipos distintos comparten proyecto, documento, revisión, offsets y excerpt idénticos. Es una coincidencia de soporte textual, no una relación causal ni semántica.

## Límites
La ausencia de una dimensión no significa ausencia del estado correspondiente. Las facetas sin timeline se contabilizan fuera de los tracks. No infiere intención, motivación, cronología intradocumental, aprendizaje, olvido ni evolución psicológica. No traduce ni compara etiquetas.

## Pruebas
Ocho grupos de pruebas sintéticas originales con procedencia `synthetic_test`; no ejecutados.

Comprensión lingüística validada: **0/30 idiomas**. La arquitectura de anotaciones no equivale a validación lingüística.
