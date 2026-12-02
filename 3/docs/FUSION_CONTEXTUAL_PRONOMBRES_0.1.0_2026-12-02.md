# Fusión contextual de referencias pronominales — COMPRENSIÓN-30

Fecha: 2026-12-02

## Implementación

Se añadió `src/narrative-pronoun-context-fusion.ts`, exportado desde `src/index.ts`, con la función `fuseNarrativePronounContexts`.

La función exige que cada `findingId` de entrada tenga exactamente un resultado en los tres informes existentes:

1. Continuidad documental: recurrencia de una aparición literal vinculada a un `entityId` upstream.
2. Contexto de acontecimientos: co-localización de una entidad candidata en la evidencia de un mismo evento/oración.
3. Puente de diálogo: coincidencia del candidato con el ID upstream de hablante o destinatario en un turno que contiene el rango del pronombre.

Para cada candidato preexistente, el informe indica qué señales coinciden y cuántas de las tres familias contextuales lo respaldan. No se crean candidatos, no se ordenan y no se calculan probabilidades.

## Semántica de los estados

- `convergent`: al menos un candidato coincide con dos o más familias de señales y los informes de eventos/diálogo no están marcados como ambiguos.
- `partial`: existe alguna coincidencia contextual, pero ninguna alcanza dos familias.
- `no-agreement`: no coincide ninguna señal. Esto no descarta candidatos.
- `ambiguous-source`: al menos el informe de eventos o el puente de diálogo declara ambigüedad.

La ambigüedad inicial del conjunto de candidatos se conserva en `candidateEntityIds` y en la salida por candidato. Una convergencia contextual no elimina esa ambigüedad ni constituye una resolución.

## Salvaguardas

Todas las salidas mantienen `resolutionStatus: not-confirmed`. La recurrencia usa IDs upstream no verificados; la co-localización no determina rol semántico; y la anotación de hablante/destinatario también procede de una fuente upstream. Las tres señales pueden compartir la misma fuente y no deben tratarse como evidencia estadísticamente independiente.

El agregador requiere correspondencia uno-a-uno de `findingId` entre los cuatro insumos y rechaza resultados ausentes, duplicados o huérfanos.

## Pruebas y límites de validación

Se añadió `tests/narrative-pronoun-context-fusion.test.mjs` con casos de convergencia, ambigüedad, ausencia de coincidencias y consistencia de IDs. Los datos del test son fixtures sintéticos.

No se ejecutó `npm test` ni `npm run typecheck` en esta actualización. La prueba añadida no constituye validación lingüística humana. La validación semántica humana de los 30 idiomas permanece en **0/30**.
