# Comparación de relaciones anotadas entre documentos

Versión 0.1.0 — 2026-12-02 — COMPRENSIÓN-30

## Objetivo
Comparar anotaciones de relaciones indirectas asociadas a la misma pareja de entidades, aunque aparezcan en contextos documentales distintos. La salida identifica variaciones que merecen revisión, sin afirmar que exista una contradicción semántica ni imponer una cronología.

## Implementación
Módulo: `src/narrative-reference-relation-comparison.ts`

Función pública:
`compareNarrativeReferenceRelations({ chains })`

Agrupa por pareja no ordenada de `entityId` y compara:
- tipos de relación anotados;
- dirección fuente-destino;
- estado de anotación (`supported` o `ambiguous`);
- estado de continuidad de cada extremo.

Los claims repetidos entre contextos se deduplican por `claimId`. Si el mismo ID presenta extremos o anotaciones incompatibles, se rechaza la entrada.

## Señales
- `relation-kind-variation`: la pareja tiene más de un tipo de relación anotado.
- `opposite-direction-annotations`: existen anotaciones en ambas direcciones.
- `annotation-status-variation`: coexisten estados supported y ambiguous.
- `endpoint-binding-variation`: el estado de continuidad anotado para una entidad cambia entre claims.

Todas las señales usan `annotation-variation-requires-review-not-proven-contradiction`.

## Garantías y límites
No se ordenan documentos por revisión como si fueran tiempo global. No se deduce que dos anotaciones describan el mismo hecho. Las diferencias no prueban falsedad, incompatibilidad narrativa ni contradicción. No se crean relaciones, no se resuelven identidades y no se cambia `resolutionStatus: not-confirmed`.

## Corrección adicional
Se corrigió en `narrative-reference-chain-context.ts` un salto de línea literal escapado en la interfaz de salida, que podía invalidar el archivo TypeScript. Se verificó el contenido corregido en GitHub.

## Pruebas
Se añadieron 8 grupos de pruebas con fixtures sintéticos originales para variación de tipo, dirección, estado, continuidad, caso estable, deduplicación, IDs incompatibles y evidencia no verificada. No se han ejecutado.
