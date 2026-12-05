# Cobertura de alineación entre diálogo y conocimiento

## Cambio 2026-12-05

La alineación de intervenciones `answer` y `disclosure` exige un `informationId` explícito. Antes, los turnos sin ese ID quedaban fuera del informe sin que el consumidor pudiera distinguir una laguna de anotación de una ausencia de adquisición.

El informe expone ahora:

- `eligibleUtterances`: total de respuestas y revelaciones elegibles.
- `unlinkedUtterances`: elegibles que carecen de ID explícito de información.
- `unlinkedUtteranceIds`: IDs de esos turnos, ordenados de forma determinista.
- `candidateUtterances`: turnos que sí pudieron evaluarse por ID explícito; no cambia su semántica previa.

La cobertura no afirma que el turno transmita información ni que el destinatario la comprenda. No se infiere equivalencia semántica por similitud textual. La suite incluye una regresión con un turno enlazado y otro no enlazado.
