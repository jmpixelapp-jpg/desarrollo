# Auditoría de memoria y continuidad de recuerdos

**Versión:** 0.3.0  
**Estado:** consumidor de eventos de memoria explícitos; productor e integración upstream pendientes.

## Objetivo

Revisar la continuidad de recuerdos atribuidos a personajes y distinguir recordar, utilizar, olvidar, corregir o disputar un recuerdo. La memoria no equivale al conocimiento: este contrato registra el contenido recordado y el origen que la fuente le atribuye.

## Contrato de entrada

Cada evento contiene `eventId`, `characterId`, `memoryId`, `timelineId`, `chronologyOrder`, estado supported/ambiguous, `eventKind`, `originKind` y evidencia literal. Puede identificar `sourceEventId`, el acontecimiento al que se refiere el recuerdo.

- Eventos: formed, recalled, used, forgotten, corrected, disputed, unknown.
- Origen: personal-experience, told-by-other, document, inference, unknown.
- Modo de uso: relied-on, mentioned, investigated, unknown. Obligatorio en recalled y used.
- Orden cronológico y etiquetas son aportados por la fuente; no se infieren de la posición textual.

## Señales de revisión

- `memory-used-before-formation`: recuerdo usado o evocado antes de la primera formación registrada, siempre que exista una formación ordenada posterior y no haya una formación empatada que pudiera preceder al uso. Si no se registra ningún evento de formación, la auditoría no presume que el recuerdo no existía antes del fragmento.
- `memory-used-after-forgetting`: uso posterior a un olvido explícito, sin una formación posterior que restablezca la disponibilidad.
- `memory-origin-unclassified`: dependencia explícita de un recuerdo cuyo origen no está clasificado.
- `memory-correction`: corrección explícita comparada con un evento anterior.
- `memory-disputed`: disputa explícita comparada con un evento anterior.

No son diagnósticos de error. El recuerdo pudo formarse antes del fragmento analizado; el olvido puede ser parcial, contextual o deliberadamente revertido. La fuente debe identificar estos cambios con precisión.

## Validación y límites

Valida identificadores, enumeraciones, orden entero, snapshot, offsets UTF-16, extractos exactos, duplicados y máximo de 10.000 eventos. Excluye eventos ambiguos, agrupa por personaje/recuerdo/línea temporal y devuelve resultados deterministas e inmutables.

No determina la verdad de los recuerdos, quién miente, ni la psicología del personaje. No infiere recuerdos por ausencia ni compara recuerdos de personajes diferentes sin una identidad de acontecimiento compartida y explícita. No modifica el manuscrito.

## Integración pendiente

Carpeta 2 todavía no expone un contrato tipado de eventos de memoria y su procedencia. Este módulo es un consumidor preparado, no una integración extremo a extremo ni una capability activada.


## Integridad temporal — versión 0.2.0

`chronologyOrder` es un entero seguro no negativo. Los IDs de evento son únicos en todo el lote, incluidos los eventos ambiguos excluidos. En cada combinación personaje/recuerdo/línea temporal, los eventos empatados en orden se excluyen de la secuencia de formación, olvido, uso, recuerdo, corrección y disputa. El informe expone su cantidad en `excludedUnorderedEvents`; no infiere precedencia usando offsets textuales o IDs.


## Integridad de evidencia Unicode — 2026-11-30

La evidencia debe comenzar y terminar en límites de caracteres Unicode completos; se rechazan rangos que dividen pares sustitutos UTF-16, aunque el extracto coincida con `slice()`. Se añadieron pruebas de regresión para verificar el rechazo antes de cualquier comparación cronológica o generación de transiciones. El contrato funcional y la versión del auditor permanecen sin cambios.


## Corrección de evidencia ausente y cronología empatada — 2026-11-30

Se ajustó la señal `memory-used-before-formation`: la ausencia total de eventos `formed` ya no genera por sí sola una incidencia. Para comparar precedencia debe existir una primera formación con orden único posterior al uso. Además, una formación con orden empatado igual o anterior al uso impide afirmar que el uso ocurrió antes de la formación. La regla mantiene la revisión cuando existe una formación posterior inequívoca y no hay una formación empatada que pueda preceder al uso.

Se añadieron pruebas para el caso sin evento de formación y para una formación empatada anterior al uso, conservando las pruebas que detectan el uso anterior a una formación inequívocamente posterior.


## Distinción entre mención, investigación y dependencia — versión 0.3.0

Las señales `memory-used-before-formation` y `memory-used-after-forgetting` ahora requieren `useMode: relied-on`. Mencionar un recuerdo o investigarlo no basta para afirmar que el personaje dependió de él. Esto evita convertir una referencia, pregunta o investigación en una contradicción de continuidad. La señal `memory-origin-unclassified` también se limita a dependencia explícita. Se añadieron pruebas para mención previa a la formación, investigación posterior al olvido y dependencia posterior al olvido.

La regla sigue consumiendo etiquetas explícitas de la fuente narrativa: no identifica automáticamente el modo de uso a partir de la prosa.
