# Continuidad de identidad narrativa — COMPRENSIÓN-30

Fecha: 2026-12-02

## API

`buildNarrativeIdentityContinuity({ work, review })`

Construye grupos de continuidad a partir de un `NarrativeWorkContextReport` y de un `NarrativeCrossDocumentIdentityReviewReport`.

## Reglas

- Solo las decisiones `same-entity` conectan personajes.
- Los IDs aislados por documento y revisión se conservan como miembros del grupo.
- Las decisiones `undetermined` permanecen en `unresolvedDecisionIds`; no conectan ni separan personajes.
- Las decisiones `different-entities` que contradicen una ruta de enlaces aceptados marcan el grupo como `identity-conflict`.
- Los grupos sin enlaces aceptados permanecen como `unlinked`.
- Los IDs de grupo son deterministas respecto del miembro ordenado lexicográficamente.

## Seguridad semántica

La transitividad se usa únicamente para consolidar decisiones explícitas ya revisadas. No constituye una comprobación lingüística independiente. Una contradicción dentro del componente impide clasificarlo como continuidad limpia.

El módulo no modifica ni fusiona registros fuente, no deduce identidad a partir de nombres o descripciones y no interpreta cambios de rol o relación. La autenticidad de las decisiones declaradas como humanas depende del proceso editorial externo.

## Pruebas

Seis grupos de pruebas sintéticas:
1. Conexión basada solo en decisión `same-entity` y conservación de IDs fuente.
2. Detección de contradicción `different-entities` dentro de una ruta aceptada.
3. Conservación de decisiones `undetermined` como pendientes.
4. Rechazo de personajes no inventariados.
5. Rechazo de pares duplicados.\n6. Rechazo de IDs duplicados y extremos documentales incompatibles.

Fixtures originales sintéticos; no son datos humanos ni validación lingüística.

## Validación

No se han ejecutado build, typecheck ni pruebas. La validación humana de comprensión sigue en 0/30 idiomas.
