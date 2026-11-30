# Adaptador de hallazgos: calidad estructural del diálogo

**Versión:** 0.1.0  
**Módulo:** `src/dialogue-quality-finding-adapter.ts`  
**API:** `adaptDialogueQualityReportToEditorialFindings({ auditId, snapshot, report })`

## Propósito y frontera

Convierte señales de `auditDialogueQuality` en hallazgos editoriales. Consume intervenciones ya segmentadas y métricas léxicas/estructurales calculadas por el auditor. No vuelve a segmentar diálogos ni juzga naturalidad, intención o calidad literaria.

## Correspondencias

| Señal | Dominio/categoría | Severidad |
|---|---|---|
| `repeated-identical-utterance` | style / dialogue | info |
| `long-monologue` | style / rhythm | info |
| `question-without-linked-answer-in-scene` | plot / open-thread | info |
| `possible-voice-similarity` | style / voice | info (no convertible en esta versión) |

## Evidencia y abstención

Las tres primeras señales incluyen fragmentos localizables y se convierten en hallazgos `candidate/unreviewed`; se preservan escena, IDs de intervención, hablantes y métrica cuando exista. La evidencia se valida contra el snapshot exacto mediante `createEditorialFinding`.

La señal `possible-voice-similarity` no incluye evidencia textual (su lista `evidence` está vacía y sus `utteranceIds` también). Por ello se omite explícitamente y aumenta `skippedSignalCount`; no se inventan offsets ni fragmentos a partir de perfiles agregados. La fuente debe evolucionar su contrato para aportar muestras verificables antes de que esta señal pueda convertirse.

## Interpretación

La repetición puede ser énfasis, cita o recurso estilístico; un monólogo largo no es necesariamente un defecto; una pregunta sin respuesta enlazada en la escena puede resolverse en otro lugar. Las métricas no constituyen veredictos. La decisión editorial corresponde al usuario y el manuscrito permanece intacto.

## Pruebas y estado

La suite `tests/dialogue-quality-finding-adapter.test.mjs` cubre las señales convertibles, categorías, conservación de IDs/evidencia/métrica, severidad informativa, abstención por evidencia ausente, entradas inválidas, límites, revisión de snapshot, exclusión de coherencia global y determinismo.

La implementación y pruebas están publicadas; el estado VALIDADA queda condicionado al typecheck, build y CI del snapshot actual.
