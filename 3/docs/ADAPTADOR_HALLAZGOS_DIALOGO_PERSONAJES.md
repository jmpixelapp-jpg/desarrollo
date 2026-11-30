# Adaptador de hallazgos: diálogo de personajes

**Versión:** 0.1.0  
**Módulo:** `src/character-dialogue-finding-adapter.ts`  
**API:** `adaptCharacterDialogueReportToEditorialFindings({ auditId, snapshot, report })`

## Propósito y frontera

Convierte las señales de `auditCharacterDialogue` en hallazgos editoriales. Consume intervenciones, participantes, enlaces entre pregunta/respuesta y conocimiento previo ya anotados. No segmenta diálogos, no atribuye voces y no interpreta semánticamente las intervenciones.

Todos los hallazgos son `candidate/unreviewed`; no se convierten automáticamente en errores confirmados ni observaciones globales.

## Correspondencias

| Razón | Dominio/categoría | Severidad |
|---|---|---|
| `recipient-did-not-yet-know-information` | continuity / character-continuity | info |
| `answer-linked-question-not-in-input` | omission / missing-information | minor |
| `answer-precedes-question` | continuity / temporal-continuity | moderate |
| `answer-participants-do-not-match` | continuity / character-continuity | moderate |

## Evidencia y procedencia

Se conservan utteranceId, hablante, destinatario, informationId y relatedUtteranceId cuando existan. Las señales de pregunta/respuesta comparadas dentro del lote conservan evidencia de ambas intervenciones. Una pregunta enlazada que no aparece en el lote no tiene evidencia relacionada disponible; se conserva su ID, pero no se inventa un fragmento.

`createEditorialFinding` valida la evidencia primaria y relacionada contra el proyecto, documento, revisión, offsets UTF-16 y extractos exactos del snapshot. La colección está limitada a 10.000 señales.

## Interpretación

- Revelar información a quien aún no la conoce puede ser una acción narrativa deliberada.
- Una pregunta ausente del lote puede estar en otro capítulo o documento.
- Una respuesta anterior a la pregunta puede reflejar cronología no lineal o anotación incompleta.
- Participantes diferentes pueden ser deliberados si la respuesta se dirige a un tercero.
- No se evalúa si la respuesta contesta semánticamente la pregunta ni se infieren secretos, mentiras, intención o naturalidad.

## Pruebas y estado

La suite `tests/character-dialogue-finding-adapter.test.mjs` cubre las cuatro correspondencias, categorías/severidades, IDs y evidencia, pregunta fuera del lote, requisitos de evidencia relacionada, entradas inválidas, límites, revisión de snapshot, exclusión de coherencia global, determinismo e inmutabilidad.

La implementación y las pruebas están publicadas; el estado VALIDADA queda condicionado al typecheck, build y CI del snapshot actual.
