# Adaptador de hallazgos: conocimiento de personajes

**Versión:** 0.2.0  
**Módulo:** `src/character-knowledge-finding-adapter.ts`  
**API:** `adaptCharacterKnowledgeReportToEditorialFindings({ auditId, snapshot, report })`

## Propósito y frontera

Convierte los elementos de revisión de `auditCharacterKnowledgeProgression` en hallazgos editoriales. Consume eventos de conocimiento, clasificación epistemológica y cronología ya anotados por la fuente narrativa. No decide qué sabe realmente un personaje, no verifica la verdad objetiva de la información y no vuelve a extraer eventos.

Todos los hallazgos permanecen `candidate/unreviewed`; no se promueven a coherencia global confirmada ni se modifica el manuscrito.

## Correspondencias

| Señal de origen | Dominio/categoría | Severidad |
|---|---|---|
| `used-before-first-acquisition` | continuity / temporal-continuity | major |
| `relied-on-rumor` | plot / other | info |
| `relied-on-suspicion` | plot / other | info |
| `relied-on-deception` | plot / other | info |
| `epistemic-status-unclassified` | omission / missing-information | minor |
| `knowledge-correction` | continuity / character-continuity | info |

## Evidencia y procedencia

Se preservan personaje, elemento de conocimiento, línea temporal, evento actual, evento relacionado y clasificación epistemológica. Si existe `relatedEvidence`, se incorpora junto a la evidencia principal; ambas se validan contra el mismo snapshot mediante `createEditorialFinding`, con proyecto, documento, revisión, offsets UTF-16 y extractos exactos.

Se omiten señales desconocidas o malformadas. La colección de revisión está limitada a 10.000 elementos.

## Criterios de interpretación

- Usar información antes de la primera adquisición registrada es una señal temporal, pero puede existir una fuente previa omitida.
- Apoyarse en rumores, sospechas o engaños no demuestra que el personaje los considere hechos verdaderos.
- La etiqueta `fact` no verifica verdad objetiva ni fiabilidad del narrador.
- Una corrección puede representar aprendizaje, rectificación o cambio de información; no demuestra por sí misma un error de continuidad.

## Pruebas y estado

La suite `tests/character-knowledge-finding-adapter.test.mjs` cubre las seis correspondencias, categorías y severidades, preservación de eventos/evidencia relacionada, incertidumbre epistemológica, entradas inválidas, límites, validación de ambas evidencias, exclusión de candidatos de coherencia global, determinismo e inmutabilidad.

La implementación y pruebas están publicadas; el estado VALIDADA queda condicionado al typecheck, build y CI del snapshot completo.


## Contrato fuente 0.2.0

Los eventos empatados en `chronologyOrder` se excluyen de comparaciones de precedencia y corrección en la auditoría fuente. El adaptador solo convierte las señales restantes y no reconstruye relaciones temporales omitidas. La cantidad de eventos excluidos se informa en `report.excludedUnorderedEvents`.
