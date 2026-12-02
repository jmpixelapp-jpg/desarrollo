# Revisión explícita de identidad entre documentos — COMPRENSIÓN-30

Fecha: 2026-12-02

## API

`auditNarrativeCrossDocumentIdentityReviews({ work, snapshots, decisions })`

Registra decisiones editoriales humanas sobre dos personajes que aparecen en documentos distintos de una misma obra.

Cada decisión incluye:
- ID único de decisión.
- IDs de personaje aislados por documento y revisión.
- Estado: `same-entity`, `different-entities` o `undetermined`.
- Identificador declarado del revisor y referencia externa de revisión.
- Evidencia textual exacta de ambos documentos.

## Integridad

- Comprueba que ambos personajes existen en el contexto compilado.
- Exige documentos diferentes.
- Exige snapshots exactos de ambas revisiones.
- Verifica offsets y fragmentos de evidencia contra el texto.
- Rechaza decisiones duplicadas y referencias incompletas.
- Ordena el resultado por ID para producir una salida determinista.

## Semántica y límites

Este módulo no decide si dos personajes son la misma persona. Solo registra una decisión explícita suministrada por el proceso humano/editorial.

`same-entity` no fusiona IDs ni modifica el contexto de obra. `different-entities` no se confunde con `undetermined`. La ausencia de una decisión no equivale a una decisión negativa.

El identificador del revisor y la referencia de revisión son trazabilidad declarada; el módulo no autentica al revisor ni valida el sistema externo de aprobación. La revisión requiere controles editoriales y auditoría fuera de este módulo.

No se infiere identidad por coincidencia de nombres, descripciones, pronombres, atributos, orden de capítulos o semejanza textual. No se crea continuidad temporal ni causal entre documentos.

## Pruebas

Cinco grupos de pruebas sintéticas:
1. Registro de identidad revisada con evidencia de ambos documentos.
2. Distinción entre identidad común, entidades distintas e indeterminación.
3. Rechazo de evidencia que no coincide con el snapshot.
4. Rechazo de pares del mismo documento y personajes inexistentes.
5. Rechazo de decisiones duplicadas y snapshots ausentes.

Los fixtures son sintéticos y estructurales; no constituyen corpus ni validación lingüística humana.

## Validación

No se ejecutaron build, typecheck ni pruebas. No se afirma que compilen o pasen. La validación humana de comprensión permanece en 0/30 idiomas.
