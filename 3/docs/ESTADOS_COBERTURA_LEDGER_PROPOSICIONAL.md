# Estados fieles de cobertura en el ledger proposicional

## Problema

El ledger exige un marco proposicional como base, pero su campo `annotationState` incluía estados `entity-only` y `event-only` que eran inalcanzables. Además, cualquier combinación parcial que no coincidiera exactamente con `frame-only` terminaba etiquetada como `integrated-annotations-present`. Por ejemplo, marco + una mención de entidad, sin participantes de evento, parecía integrada.

## Cambio

El campo ahora distingue:

- `frame-only`: solo está presente el marco obligatorio.
- `frame-plus-entity-mentions`: se añade el canal de menciones de entidad.
- `frame-plus-event-participants`: se añade el canal de participantes de evento.
- `frame-plus-structural-channels`: se añade un canal estructural/de operadores sin entidad ni participante.
- `frame-plus-multiple-channels`: hay dos o más canales adicionales presentes.

La cobertura detallada por canal y `missingAnnotationChannels` sigue siendo la fuente de verdad. El nuevo estado es un resumen, no una declaración de completitud.

## Pruebas

Se añadieron regresiones para:
- marco + entidades sin participantes;
- marco solo;
- marco + participantes sin menciones de entidad;
- marco + canal estructural;
- combinaciones múltiples que aún conservan canales pendientes.

## Semántica y límites

El cambio corrige la descripción de la cobertura; no modifica ni crea anotaciones. La presencia de una mención no demuestra que sea agente, paciente o experimentante. La presencia de un participante tampoco verifica su rol. Solo `coverage.fullyAnnotatedPropositions` y los canales individuales indican la cobertura declarada, y aun esa cobertura no equivale a validación humana de calidad semántica.
