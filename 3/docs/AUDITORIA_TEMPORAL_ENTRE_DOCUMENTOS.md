# Auditoría temporal entre documentos

**Módulo:** `src/narrative-cross-document-temporal-audit.ts`  
**Versión:** 0.1.0  
**Estado:** código, pruebas y exportación publicados; CI pendiente.

## Propósito

Incorporar enlaces temporales explícitos entre acontecimientos que pertenecen a capítulos/documentos diferentes. El contexto de obra existente mantiene deliberadamente las relaciones temporales dentro de cada documento; este módulo crea una frontera de admisión separada para las anotaciones interdocumentales.

## Contrato y salvaguardas

- Recibe un `NarrativeWorkContextReport`, snapshots exactos y anotaciones explícitas.
- Requiere dos eventos existentes de documentos distintos.
- Comprueba la evidencia de cada anotación contra el snapshot y la revisión exactos.
- Acepta únicamente `candidate` o `ambiguous`; no declara cronología confirmada.
- Reconoce `before`, `after`, `during`, `contains`, `overlaps`, `starts`, `finishes` y `equals`.
- Normaliza `before/after` a precedencia estricta para detectar ciclos contradictorios.
- No transforma relaciones de intervalo en precedencia ni deduce causalidad.
- No utiliza el orden editorial de capítulos para decidir cuándo suceden los eventos.

## Pruebas

La suite cubre admisión de relaciones entre documentos, normalización de before/after, detección de ciclos, preservación de relaciones de intervalo, rechazo de extremos inválidos, IDs duplicados, evidencia incorrecta e inmutabilidad.

**Validación de CI pendiente:** no se declara build ni pruebas aprobadas hasta obtener una ejecución real.

## Límites

Un ciclo señala anotaciones incompatibles, no cuál de ellas es falsa. La interpretación de la evidencia y la resolución de contradicciones requieren revisión humana. El módulo no infiere identidades, memoria, causalidad ni líneas temporales alternativas.
