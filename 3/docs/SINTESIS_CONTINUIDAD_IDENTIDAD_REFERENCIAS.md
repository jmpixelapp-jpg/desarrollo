# Integridad de identidad en la síntesis de continuidad narrativa

## Alcance

La síntesis de continuidad integra informes ya auditados de cronología, conocimiento, estados de personajes, coherencia epistémica, causalidad, referencias y evolución de identidad. No vuelve a interpretar el manuscrito ni confirma por sí sola una identidad.

## Correcciones de integridad

La indexación de `memberScopedCharacterIds` ahora rechaza:

- Identificadores scoped vacíos o inválidos.
- Listas `memberScopedCharacterIds` que no sean arrays.
- Un mismo identificador scoped repetido dentro de un grupo.
- Un identificador scoped asignado a más de un grupo.

Al integrar afirmaciones indirectas, la síntesis contrasta el estado declarado del extremo relacionado con el índice de identidad:

- `reviewed-continuity` exige que el `scopedCharacterId` esté indexado y que su `continuityGroupId` coincida exactamente.
- `unlinked` se rechaza si el identificador ya pertenece a un grupo indexado.
- `identity-conflict` se conserva como conflicto para revisión; no se transforma en identidad confirmada.

Los claims siguen en `not-confirmed`. Esta validación comprueba consistencia entre informes y no resuelve pronombres ni identidad por sí misma.

## Pruebas

Se añaden regresiones sintéticas para discrepancia de grupo, declaración `unlinked` incompatible y duplicación de identificadores scoped dentro de un mismo grupo. Son pruebas de contrato, no gold humano ni validación de comprensión lingüística.

## Integridad del par de evidencia indirecta

La síntesis también comprueba que el extremo declarado como coincidente corresponda al documento de la evidencia del mismo extremo, que el extremo relacionado corresponda a la otra evidencia, que la revisión del extremo relacionado coincida con su evidencia y que `evidenceDocumentRelation` refleje si ambos documentos son iguales o distintos. Se rechazan endpoints incompletos o inconsistentes. Estas comprobaciones verifican procedencia estructural; no resuelven la relación ni confirman identidad.

Se añadió una regresión sintética que altera el documento de una de las evidencias sin modificar el endpoint declarado.
