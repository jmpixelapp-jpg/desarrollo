# DATA-206 — identidad no ambigua de ejemplos narrativos

Fecha: 17-12-2026

## Cambio

Los identificadores compuestos de ejemplos narrativos ya no se forman concatenando `storyId`, el separador literal `::` y `questionId`. Se serializa la tupla ordenada `[storyId, questionId]` como JSON compacto. La misma codificación se utiliza en:

- `exampleId` del feed de entrenamiento;
- el índice de preguntas esperadas del evaluador;
- la asociación de predicciones con preguntas del test.

Esto evita colisiones cuando los identificadores válidos contienen el propio separador. Por ejemplo, `["alpha::beta","gamma"]` y `["alpha","beta::gamma"]` no se confunden.

## Prueba añadida

La prueba de regresión construye ambas parejas ambiguas, verifica que el feed produce IDs distintos y que el evaluador puede reconciliar una predicción independiente para cada pregunta sin colisiones.

## Alcance y límites

- Es una corrección de integridad de identidad, no una mejora de comprensión ni de calidad de respuestas.
- La prueba usa fixtures sintéticas para verificar el software; no añade ejemplos humanos adjudicados ni corpus.
- No se ha conectado todavía el feed DATA-201 a un consumidor neuronal narrativo ni se ha ejecutado entrenamiento narrativo con estos ejemplos.
- La validación final depende de la CI del commit que incluya el documento y el índice.

## Archivos

- `src/narrative-supervision.ts`
- `tests/narrative-supervision.test.mjs`
- `docs/DATA_206_COLLISION_SAFE_NARRATIVE_IDENTITIES.md`
