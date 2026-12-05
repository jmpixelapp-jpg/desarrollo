# Auditoría de causalidad narrativa

**Versión:** 0.2.0  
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
- `causal-cycle-detected`: el grafo dirigido de vínculos supported `causes`, `contributes-to`, `enables` y `prevents` contiene un ciclo. La señal incluye los eventos y evidencias de los vínculos implicados; se emite como candidato de revisión, no como prueba automática de error (puede existir ficción temporal no lineal o una anotación especializada).

Las relaciones correlacionales se cuentan aparte y nunca se suman como causalidad. La detección de ciclos usa únicamente vínculos causales supported, nunca correlaciones ni vínculos ambiguos.

## Validación

Máximo 10.000 eventos, 20.000 vínculos y 2.000.000 unidades UTF-16. Valida snapshot/revisión, evidencia exacta, IDs, enumeraciones, endpoints supported, misma timelineId, autorreferencias y orden cronológico. El grafo causal se recorre de forma determinista para detectar ciclos dirigidos. Excluye eventos y vínculos ambiguos. Devuelve resultados inmutables y deterministas.

## Límites y responsabilidades

No se deduce causalidad de la proximidad textual, la secuencia temporal o la coaparición. Las relaciones deben venir anotadas desde la fuente narrativa. Un evento independiente no es un defecto; una correlación no demuestra causalidad; una señal es una solicitud de revisión, no un veredicto de incoherencia. Cobertura parcial impide concluir que no existe causa identificada. No se infieren motivos, plausibilidad física ni mérito literario. No modifica el manuscrito y solo debe ejecutarse tras petición explícita del usuario.

Carpeta 2 debe aportar eventos, timelineId, orden temporal, vínculos y evidencia de cada relación.


## Unicidad de identificadores antes del filtrado de ambigüedad — 2026-12-05

Los identificadores de eventos y vínculos se validan ahora en el conjunto completo de entrada, antes de excluir elementos marcados como ambiguos. Un duplicado no puede quedar oculto porque una de sus apariciones se haya excluido del grafo causal. Se añadieron regresiones para ambos casos. La exclusión de elementos ambiguos y el grafo de causalidad supported conservan su comportamiento.
