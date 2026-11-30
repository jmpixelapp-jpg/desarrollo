# Auditoría del conocimiento de los personajes

**Versión:** 0.3.0  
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
- `relied-on-after-forgetting`: el personaje vuelve a apoyarse explícitamente en ese conocimiento después de un evento de olvido y sin readquisición ordenada intermedia; el hallazgo conserva evidencia del olvido y del uso.
- `acquired-before-source-knew`: el destinatario adquiere información de una fuente identificada antes de la primera adquisición registrada de esa misma información por la fuente; conserva ambos pasajes.

Son preguntas editoriales, no errores confirmados. Un personaje puede conocer algo antes de que comience el relato; la fuente debe aportar correctamente la cronología. Investigar o mencionar un rumor no equivale a creerlo. Una etiqueta fact no certifica que el dato sea verdadero.

## Validaciones y límites

Valida IDs, enumeraciones, orden temporal entero, evidencia exacta del snapshot, duplicados y un máximo de 10.000 eventos. Excluye eventos ambiguos. Agrupa por personaje, identidad de información y línea temporal. Las salidas son deterministas e inmutables.

No infiere secretos, recuerdos, quién mintió, qué sabe un personaje por implicación, ni ausencias de conocimiento. No deduce eventos faltantes ni modifica el manuscrito.

## Integración pendiente

La API pública actual de Carpeta 2 no exporta todavía un contrato tipado de eventos epistemológicos con cronología, clasificación y relaciones de fuente. El módulo es un consumidor preparado; no constituye integración extremo a extremo ni activa una capability del adaptador.


## Integridad temporal — versión 0.2.0

`chronologyOrder` es un entero seguro no negativo. Los IDs de evento son únicos en todo el lote, incluidos los eventos ambiguos que después se excluyen del análisis. Dentro de cada combinación personaje/conocimiento/línea temporal, todos los eventos que comparten un mismo orden se excluyen de comparaciones de precedencia y corrección. El informe cuenta estas entradas en `excludedUnorderedEvents`; no se usa la posición textual ni el ID para inventar precedencia.


## Olvido y readquisición — versión 0.2.1

La secuencia explícita `forgotten → used(relied-on)` genera una señal candidata `relied-on-after-forgetting` con ambos pasajes como evidencia. Un evento posterior `acquired` restablece la disponibilidad anotada y evita la señal para usos posteriores. Si existe cualquier evento con cronología empatada entre el olvido y el uso, se suprime la conclusión porque ese evento podría representar una readquisición u otro cambio de estado no ordenable.

El adaptador editorial exige la evidencia relacionada del olvido y conserva ambos fragmentos en el hallazgo. La regla solo evalúa eventos `supported` y cronología declarada; no deduce la psicología del personaje ni la recuperación espontánea de recuerdos.


## Procedencia explícita de información — versión 0.3.0

Cuando un evento `acquired` del destinatario identifica `sourceId`, la auditoría busca eventos de adquisición del mismo `knowledgeId` y `timelineId` para esa fuente. Si existe una primera adquisición de la fuente estrictamente posterior a la del destinatario, se emite `acquired-before-source-knew` con evidencia del destinatario y de la adquisición posterior de la fuente.

La regla es deliberadamente asimétrica: si la fuente no tiene ningún evento de adquisición registrado, no se infiere que desconociera la información. Tampoco se comparan identidades de conocimiento o líneas temporales distintas. Las adquisiciones empatadas o anteriores no producen señal. El resultado es una pregunta de revisión sobre procedencia, no una afirmación de que la transmisión sea imposible: puede existir conocimiento previo fuera del fragmento anotado, una fuente indirecta o una cronología incompleta.

El adaptador editorial exige identidad de la fuente, evento relacionado y ambas evidencias antes de convertir la señal en un hallazgo candidato.
