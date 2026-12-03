# Inmutabilidad de snapshots narrativos y correcciones de tipado — 2026-12-03

## Hallazgo de CI
La ejecución #4609 completó correctamente compilación y pruebas de Áreas 1 y 2 y 1.115 pruebas previas de Área 3, pero el typecheck de Área 3 falló en callbacks `every(id => ...)` de dos módulos: TypeScript infería `id` como `any` después de `Array.isArray`.

## Correcciones publicadas
- `narrative-character-state-synthesis.ts`: se tipó el elemento validado como `unknown` y se mejoró el snapshot para copiar y congelar cada faceta, sus `itemIds`, `sourceCharacterIds` y `evidence`.
- `narrative-character-timeline-comparison.ts`: se tiparon del mismo modo los identificadores validados para eliminar el segundo error TS7006.
- `narrative-character-state-synthesis.test.mjs`: nueva regresión verifica que el informe no comparta referencias mutables con la entrada y que las estructuras expuestas estén congeladas.

## Commits
- Snapshot inmutable: `37f55b5cc98d91b88beacd6b6139400f4501f9df`
- Prueba: `bb03cf91ec8df1af0bb3a3636b7476081ba992af`
- Tipado de síntesis: `075c8b767e71540435c54775d0cf461ebcdafa4e`
- Tipado de comparación temporal: `a41ddcbccdd599cf13a0e1196d607878bf6cbfca`

## Estado
La corrección de tipado responde a los dos errores exactos del log de CI. La nueva ejecución para el HEAD actualizado aún no está disponible en el momento de documentar; no se afirma que el typecheck ni las pruebas nuevas estén aprobadas.

## Alcance
La inmutabilidad protege la integridad del informe después de su construcción. No añade inferencia psicológica ni comprensión lingüística por sí misma. La evidencia y los estados de las facetas siguen dependiendo de anotaciones upstream.
