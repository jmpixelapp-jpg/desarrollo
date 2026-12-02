# Trayectorias temporales de relaciones entre personajes — COMPRENSIÓN-30

Fecha: 2026-12-02

## Implementación

Se añadió `src/narrative-character-relation-timeline.ts`, exportado desde `src/index.ts`. API: `analyzeNarrativeCharacterRelationTimelines`.

El módulo agrupa afirmaciones explícitas upstream por par dirigido `sourceEntityId → targetEntityId`, ordena sus observaciones según el orden de snapshots y posición textual, y compara el `relationId` declarado. Si dos observaciones supported consecutivas difieren, registra `relationship-change-candidate` con revisión humana requerida.

## Evidencia exigida

Cada afirmación requiere tres fragmentos exactos del mismo snapshot:
- mención del personaje fuente;
- mención del personaje objetivo;
- expresión de la relación, cuyo fragmento debe coincidir exactamente con `relationLabel`.

Se validan proyecto, documento, revisión, offsets UTF-16, límites Unicode, texto exacto e identificadores únicos.

## Límites semánticos

- El módulo no descubre personajes ni relaciones: consume anotaciones upstream explícitas.
- La orientación importa; A→B y B→A son trayectorias separadas.
- Un cambio de `relationId` es solo un candidato de cambio, no una conclusión semántica.
- La ausencia de una relación en un capítulo no implica ruptura, negación ni desaparición.
- Las afirmaciones ambiguas se conservan, pero no generan transiciones ni sustituyen la última observación supported.
- No se infieren reciprocidad, parentesco, emoción, intención, causalidad ni equivalencias multilingües.
- Agrupar por IDs upstream no demuestra que las identidades o atribuciones sean correctas.

## Pruebas

Se añadió `tests/narrative-character-relation-timeline.test.mjs` con cuatro grupos: cambio de relación, conservación de ambigüedad y ausencia, fixtures estructurales para los 30 códigos, y rechazo de evidencia incoherente.

Los fixtures son marcadores sintéticos de estructura; no son frases naturales en 30 idiomas ni anotaciones gold.

## Validación pendiente

No se ejecutaron `npm test` ni `npm run typecheck` en esta actualización. No se afirma compilación ni aprobación de pruebas. La validación semántica humana sigue en **0/30 idiomas**.
