# Auditoría de diálogos y conocimiento compartido

**Versión:** 0.2.0  
**Estado:** consumidor de intervenciones y anotaciones explícitas; integración upstream pendiente.

## Objetivo

Revisar intercambios conversacionales, enlaces explícitos entre preguntas y respuestas y declaraciones de conocimiento del destinatario. No reemplaza el análisis lingüístico ni interpreta semánticamente las conversaciones.

## Contrato de entrada

Cada intervención incluye ID, hablante, destinatario, línea temporal, orden cronológico, clasificación de fuente, tipo de intervención y evidencia exacta. Puede incluir un informationId, un linkedQuestionId y recipientKnowledgeBefore.

Tipos: question, answer, disclosure, secret, denial, correction, reference, unknown.

El estado de conocimiento del destinatario antes de la intervención solo puede ser known, not-yet-known o unknown. Para respuestas se exige un enlace explícito a la pregunta que la fuente considera contestada.

## Señales

- Una referencia o respuesta dirigida a alguien cuyo estado previo se etiqueta explícitamente not-yet-known.
- Una respuesta cuyo enlace a la pregunta no aparece en el lote actual.
- Una respuesta anterior a la pregunta enlazada.
- Participantes de respuesta y pregunta incompatibles con el intercambio indicado por la fuente.

Un enlace fuera del lote no prueba que la pregunta no exista en el libro: puede estar en otro capítulo o documento. La respuesta semántica a la pregunta no se puntúa en este módulo.

## Límites y salvaguardas

Valida identificadores, participantes, enumeraciones, cronología, snapshot, offsets UTF-16, extractos exactos, duplicados y máximo de 10.000 intervenciones. Excluye eventos ambiguos, produce salida ordenada e inmutable y nunca modifica el manuscrito.

No infiere quién conoce un secreto, cuándo lo adquirió, si alguien miente, ni si una respuesta es pertinente. Solo marca desconocimiento cuando la fuente lo declara antes de la intervención. Mentiras, secretos, evasivas, ironía, narradores no fiables y malentendidos pueden ser deliberados. No empareja preguntas y respuestas por mera proximidad.

## Integración pendiente

Carpeta 2 todavía no exporta un productor tipado completo de turnos conversacionales, participantes, enlaces pregunta-respuesta y estados epistémicos del destinatario. Este módulo es un consumidor preparado, no una integración extremo a extremo ni una capability activada.


## Integridad de cronología e identidad — versión 0.2.0

- `chronologyOrder` debe ser un entero seguro no negativo.
- La unicidad de `utteranceId` se valida en el lote completo, incluso para intervenciones ambiguas que después se excluyen del análisis.
- Una respuesta con orden estrictamente menor que su pregunta enlazada se marca como `answer-precedes-question`.
- Si ambos órdenes son iguales, se marca `answer-question-order-unresolved`: el empate no demuestra que la respuesta preceda a la pregunta. La evidencia de ambas intervenciones se conserva.
- La comprobación de participantes es independiente de la precedencia temporal.
- Una revelación a un destinatario anotado como `not-yet-known` puede ser una revelación intencional. El hallazgo sigue siendo informativo y candidato, no un error confirmado.


## Validación de la corrección de cronología de diálogos — snapshot `e3e04e5fc2f94d6217deca2ceed609818f462b9f`

- Área 3 #46494638476: **success**, typecheck y build correctos, **958/958 pruebas aprobadas**, 0 fallos y 0 omitidas.
- Integración 2→3 #46494638502: **success**.
- Matriz global 1→2→3 #46494638480: seguía en ejecución al registrar esta evidencia; no se declara aprobada.
- Los commits posteriores solo ajustaron la expectativa de una prueba y el nombre descriptivo de esa prueba; dispararon nuevas ejecuciones para el snapshot actualizado.
