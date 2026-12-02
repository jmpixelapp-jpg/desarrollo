# Continuidad de referencias indirectas — COMPRENSIÓN-30

Fecha: 2026-12-02

## API

`buildNarrativeIndirectReferenceContinuity({ evidence, work, continuity, snapshots, bindings })`

Integra las afirmaciones producidas por `validateNarrativeIndirectReferenceEvidence` con el inventario de personajes y la continuidad interdocumental revisada.

Cada binding declara explícitamente la asociación entre un `entityId` de la anotación indirecta y un `scopedCharacterId` del contexto de obra.

## Validaciones

- Los informes de evidencia, contexto y continuidad deben ser compatibles y pertenecer al mismo proyecto.
- La continuidad debe cubrir exactamente los personajes del contexto, sin duplicados.
- Cada ID upstream debe tener un único binding y apuntar a un personaje inventariado; se permiten varios IDs upstream explícitos para el mismo personaje. Los dos extremos de una afirmación no pueden colapsar al mismo personaje.
- Cada evidencia fuente y objetivo debe coincidir exactamente con el documento y revisión del personaje enlazado.
- Se conservan estados `supported` y `ambiguous` como estados de anotación upstream.
- Se propaga el estado `identity-conflict` si cualquiera de los extremos pertenece a un grupo conflictivo.
- Se distingue si los extremos están en el mismo documento o en documentos distintos.

## Límites semánticos

El módulo verifica la asociación documental de los extremos, no la verdad semántica de la relación indirecta anotada. No transforma una relación parte-todo, posesiva, de participación o de rol en una relación de identidad.

No infiere bindings por nombres, descripciones, proximidad o coincidencia de texto. No fusiona personajes, no altera grupos de continuidad y no cambia ninguna afirmación a `confirmed` o `resolved`.

Los bindings son adecuados únicamente para extremos representados por personajes del contexto actual. Relaciones con objetos, lugares, grupos u otras entidades requieren contratos específicos y no deben forzarse como personajes.

## Pruebas

Ocho grupos de pruebas sintéticas:
1. Mapeo explícito de ambos extremos y verificación documental exacta.
2. Conservación de anotaciones ambiguas.
3. Rechazo de evidencia asignada al documento incorrecto.
4. Rechazo de bindings ausentes o duplicados.
5. Propagación de conflictos de identidad sin resolver la relación.
6. Rechazo de continuidad que no cubre todos los personajes.
7. Aceptación de varios IDs upstream explícitos para un mismo personaje.
8. Rechazo de extremos que terminan asociados al mismo personaje.

Los fixtures son sintéticos y originales; no constituyen corpus auténtico ni validación lingüística humana.

## Validación

No se han ejecutado build, typecheck ni pruebas. La validación humana de comprensión sigue en 0/30 idiomas.
