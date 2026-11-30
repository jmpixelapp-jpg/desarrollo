# Adaptador de hallazgos: flujo conversacional

**Versión:** 0.1.0  
**Módulo:** `src/conversation-flow-finding-adapter.ts`  
**API:** `adaptConversationFlowReportToEditorialFindings({ auditId, snapshot, report })`

## Propósito y frontera

Convierte señales de `auditConversationFlow` en hallazgos editoriales. Consume turnos, funciones conversacionales, temas, IDs de información, conocimiento previo y evidencia ya anotados. No segmenta ni interpreta de nuevo el diálogo.

Todos los resultados son `candidate/unreviewed`; no se promueven automáticamente a defectos confirmados y no se modifica el manuscrito.

## Correspondencias

| Señal | Dominio/categoría | Severidad |
|---|---|---|
| `known-information-repeated` | style / dialogue | info |
| `exposition-concentration` | style / rhythm | info |
| `unmarked-topic-shift` | structure / transition | minor |
| `consecutive-repetition-functions` | style / dialogue | info |

## Evidencia y procedencia

Se preservan escena, IDs de turno, hablantes, IDs de información y evidencias textuales. Cada evidencia se valida contra el proyecto, documento, revisión, offsets UTF-16 y extracto del snapshot exacto. Se omiten señales desconocidas, malformadas o sin IDs/evidencia suficiente. Límite: 10.000 señales.

## Interpretación

Repetir información conocida puede ser recordatorio, énfasis o ironía; una secuencia expositiva puede ser necesaria; un cambio de tema solo se marca cuando la fuente lo clasifica expresamente como no marcado; y repetir funciones puede ser un recurso dramático. El adaptador no infiere intención, emoción, naturalidad, pertinencia semántica ni causalidad. La decisión editorial corresponde al usuario.

## Pruebas y estado

La suite `tests/conversation-flow-finding-adapter.test.mjs` cubre cuatro correspondencias, categorías, IDs y evidencia, interpretación no concluyente, entradas malformadas, límites, validación de revisión, exclusión de coherencia global, determinismo e inmutabilidad.

La implementación y las pruebas están publicadas; el estado VALIDADA queda condicionado al typecheck, build y CI del snapshot actual.
