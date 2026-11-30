# Auditoría de causalidad narrativa

**Versión:** 0.1.0  
**Estado:** consumidor de eventos y relaciones causales tipadas; integración upstream pendiente.

## Propósito

Revisar las relaciones explícitas entre acontecimientos y sus efectos, sin confundir causa, contribución, habilitación, prevención y correlación. El módulo comprueba integridad referencial, cronología declarada y cobertura de las anotaciones.

## Contrato

Cada evento aporta `eventId`, `timelineId`, estado supported/ambiguous, `chronologyOrder` asignado por la fuente, `causeAssessment` y evidencia exacta.

`causeAssessment`:
- `causal-link-identified`: la fuente declara que existe un antecedente causal identificado.
- `no-cause-identified`: la fuente declara que no identificó antecedente.
- `independent`: la fuente clasifica el evento como independiente.
- `unknown`: no hay clasificación suficiente.

Cada vínculo aporta `linkId`, `causeEventId`, `effectEventId`, relación, estado y evidencia que respalda la relación. Relaciones: causes, contributes-to, enables, prevents, correlates-with y unknown.

## Señales

- `effect-marked-without-identified-cause`: solo con cobertura complete-document y anotación no-cause-identified.
- `causal-link-points-forward-in-time`: el evento origen tiene orden cronológico posterior al efecto; puede indicar error de fuente, cronología no lineal o efecto retrospectivo.
- `causal-link-unverified-or-unknown`: relación desconocida o evento que declara vínculo identificado sin que el vínculo causal aparezca en esta entrada.

Las relaciones correlacionales se cuentan aparte y nunca se suman como causalidad.

## Validación

Máximo 10.000 eventos, 20.000 vínculos y 2.000.000 unidades UTF-16. Valida snapshot/revisión, evidencia exacta, IDs, enumeraciones, endpoints supported, misma timelineId, autorreferencias y orden cronológico. Excluye eventos y vínculos ambiguos. Devuelve resultados inmutables y deterministas.

## Límites y responsabilidades

No se deduce causalidad de la proximidad textual, la secuencia temporal o la coaparición. Las relaciones deben venir anotadas desde la fuente narrativa. Un evento independiente no es un defecto; una correlación no demuestra causalidad; una señal es una solicitud de revisión, no un veredicto de incoherencia. Cobertura parcial impide concluir que no existe causa identificada. No se infieren motivos, plausibilidad física ni mérito literario. No modifica el manuscrito y solo debe ejecutarse tras petición explícita del usuario.

Carpeta 2 debe aportar eventos, timelineId, orden temporal, vínculos y evidencia de cada relación.
