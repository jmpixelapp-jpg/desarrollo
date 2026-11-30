# Auditoría del conocimiento de los personajes

**Versión:** 0.2.0  
**Estado:** consumidor de eventos epistemológicos explícitos; productor e integración upstream pendientes.

## Objetivo

Revisar continuidad del conocimiento atribuido a personajes: adquisición, uso, duda, rechazo, corrección y olvido. Distinguir hechos, rumores, sospechas y engaños según etiquetas de la fuente narrativa. Este módulo no decide qué sabe realmente una persona ficticia ni comprueba la verdad objetiva de una afirmación.

## Contrato de entrada

Cada evento contiene `eventId`, `characterId`, `knowledgeId`, `timelineId`, `chronologyOrder`, `eventKind`, `epistemicKind`, estado supported/ambiguous y evidencia literal. El orden temporal es proporcionado por la fuente, no inferido de la posición del pasaje.

- Eventos: acquired, used, questioned, rejected, corrected, forgotten, unknown.
- Clasificación epistemológica: fact, rumor, suspicion, deception, unknown.
- Modo de uso: relied-on, mentioned, investigated, unknown. Es obligatorio en eventos used.
- `sourceId` opcional identifica quién comunicó la información cuando la fuente lo resuelve.

## Señales de revisión

- `used-before-first-acquisition`: el uso precede en la cronología declarada a la primera adquisición registrada.
- `relied-on-rumor`, `relied-on-suspicion`, `relied-on-deception`: el personaje aparece dependiendo explícitamente de información clasificada de ese modo.
- `epistemic-status-unclassified`: se depende de información cuyo estatus no está clasificado.
- `knowledge-correction`: la fuente marca una corrección con clasificación distinta a una referencia anterior.

Son preguntas editoriales, no errores confirmados. Un personaje puede conocer algo antes de que comience el relato; la fuente debe aportar correctamente la cronología. Investigar o mencionar un rumor no equivale a creerlo. Una etiqueta fact no certifica que el dato sea verdadero.

## Validaciones y límites

Valida IDs, enumeraciones, orden temporal entero, evidencia exacta del snapshot, duplicados y un máximo de 10.000 eventos. Excluye eventos ambiguos. Agrupa por personaje, identidad de información y línea temporal. Las salidas son deterministas e inmutables.

No infiere secretos, recuerdos, quién mintió, qué sabe un personaje por implicación, ni ausencias de conocimiento. No deduce eventos faltantes ni modifica el manuscrito.

## Integración pendiente

La API pública actual de Carpeta 2 no exporta todavía un contrato tipado de eventos epistemológicos con cronología, clasificación y relaciones de fuente. El módulo es un consumidor preparado; no constituye integración extremo a extremo ni activa una capability del adaptador.


## Integridad temporal — versión 0.2.0

`chronologyOrder` es un entero seguro no negativo. Los IDs de evento son únicos en todo el lote, incluidos los eventos ambiguos que después se excluyen del análisis. Dentro de cada combinación personaje/conocimiento/línea temporal, todos los eventos que comparten un mismo orden se excluyen de comparaciones de precedencia y corrección. El informe cuenta estas entradas en `excludedUnorderedEvents`; no se usa la posición textual ni el ID para inventar precedencia.
