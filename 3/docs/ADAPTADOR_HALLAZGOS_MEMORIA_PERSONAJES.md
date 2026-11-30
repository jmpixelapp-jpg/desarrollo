# Adaptador de hallazgos: memoria de personajes

**Versión:** 0.2.0  
**Módulo:** `src/character-memory-finding-adapter.ts`  
**API:** `adaptCharacterMemoryReportToEditorialFindings({ auditId, snapshot, report })`

## Propósito y frontera

Convierte las señales de `auditCharacterMemoryContinuity` en hallazgos editoriales. Consume eventos de memoria, identidad del recuerdo, origen y cronología ya anotados por la fuente narrativa. No vuelve a extraer recuerdos del texto ni determina su verdad, exactitud o significado psicológico.

Todos los hallazgos se emiten como `candidate/unreviewed`. No se promueven a observaciones confirmadas de coherencia global y no se modifica el manuscrito.

## Correspondencias

| Razón de origen | Dominio/categoría | Severidad |
|---|---|---|
| `memory-used-before-formation` | continuity / temporal-continuity | major |
| `memory-used-after-forgetting` | continuity / character-continuity | moderate |
| `memory-origin-unclassified` | omission / missing-information | minor |
| `memory-correction` | continuity / character-continuity | info |
| `memory-disputed` | plot / other | info |

La severidad expresa prioridad inicial de revisión, no probabilidad ni veredicto.

## Evidencia y validación

Se preservan personaje, memoryId, timelineId, eventId, relatedEventId cuando exista, eventKind y originKind. Se incluye evidencia relacionada cuando el productor la entrega. Para corrección, disputa y uso posterior a olvido, la referencia relacionada y su evidencia son obligatorias; una referencia parcial o malformada se omite como elemento inválido.

`createEditorialFinding` valida todas las evidencias contra el proyecto, documento, revisión, offsets UTF-16 y extractos exactos del snapshot recibido. La lista de revisión está limitada a 10.000 elementos.

## Interpretación y límites

- Usar un recuerdo antes de la primera formación registrada puede indicar una fuente previa no anotada.
- Usarlo después de un olvido registrado puede tener una recuperación o nueva formación omitida.
- El origen desconocido es una carencia de anotación, no una contradicción.
- Corregir o disputar un recuerdo no determina quién tiene razón, quién miente ni por qué.
- El adaptador no infiere memoria, olvido psicológico, verdad, causalidad ni engaño.
- La decisión editorial corresponde al usuario.

## Pruebas y estado

La suite `tests/character-memory-finding-adapter.test.mjs` cubre las cinco correspondencias, categorías/severidades, conservación de IDs y evidencias, interpretación no concluyente, referencias relacionadas incompletas, entradas inválidas, límites, validación de revisiones, exclusión de coherencia global, determinismo e inmutabilidad.

La implementación y las pruebas están publicadas. El estado VALIDADA queda condicionado al typecheck, build y CI del snapshot actual.


## Contrato fuente 0.2.0

Los eventos empatados en `chronologyOrder` se excluyen de la progresión de formación, olvido, uso y corrección. El adaptador no vuelve a ordenar ni reconstruye las relaciones temporales omitidas. El conteo se entrega en `report.excludedUnorderedEvents`.
