# Adaptador de orden editorial para evolución de conocimiento

**Módulo:** `src/narrative-knowledge-editorial-order-adapter.ts`

## Integración

Convierte el `NarrativeWorkDocumentOrderReport` ya validado al contrato `NarrativeKnowledgeEvolutionDocumentOrder` que consume la evolución longitudinal de conocimiento y memoria.

## Controles

- Exige el mismo proyecto.
- Exige orden editorial completo; rechaza documentos sin posición.
- Comprueba cobertura exacta del inventario, IDs únicos y revisiones vigentes.
- Conserva las posiciones editoriales declaradas sin derivarlas de nombres, fechas o cronología narrativa.
- Devuelve un array y entradas inmutables, directamente utilizable como `documentOrders` en `buildNarrativeProjectCharacterKnowledgeContext`.

## Pruebas y límites

Las pruebas cubren adaptación, orden parcial, proyecto distinto, revisión obsoleta y entradas duplicadas/ausentes/ajenas. No ejecuta por sí mismo la evaluación epistemológica: elimina una fuente de divergencia entre dos contratos de orden que antes debían introducirse manualmente.