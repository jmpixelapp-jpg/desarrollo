# Procedencia explícita en la fusión del contexto pronominal

## Problema

La fusión de continuidad documental, contexto de acontecimientos y contexto de diálogo producía indicadores por candidato, pero descartaba parte de la procedencia que permitía revisar por qué aparecía cada señal. Un informe agregado podía indicar convergencia sin devolver junto al resultado los spans exactos del pronombre y de la mención candidata, los IDs de acontecimientos y los IDs de turnos de diálogo asociados.

## Cambio

`fuseNarrativePronounContexts` conserva ahora, por referencia:

- Pronombre, rol y evidencia exacta del pronombre.
- Forma literal del candidato y evidencia exacta de su mención.
- Para continuidad: recurrencia verificada, número de documentos y formas observadas upstream.
- Para acontecimientos: indicador de co-localización y los IDs de eventos asociados al candidato.
- Para diálogo: indicador de coincidencia de participante y los IDs de utterances asociados al candidato.

Los IDs de eventos y turnos solo se adjuntan al candidato que coincide con la señal respectiva. La información no coincidente no se atribuye a otro personaje.

## Precisión de atribución de IDs de acontecimientos

El informe de contexto upstream entrega dos listas agregadas: acontecimientos que contienen el pronombre y candidatos co-localizados en el conjunto de esos acontecimientos. No proporciona una matriz evento→candidato. Por tanto, no es válido asignar todos los IDs de evento a cada candidato co-localizado cuando hay varios eventos o varios candidatos.

La fusión conserva el indicador booleano de co-localización por candidato, pero adjunta el ID únicamente cuando existe un único acontecimiento contenedor y un único candidato co-localizado. Si la relación está aplanada y no puede reconstruirse sin inventar una asociación, devuelve una lista de IDs vacía. Esta abstención pierde detalle, no altera el candidato ni confirma correferencia.

## Semántica

- `convergent` describe acuerdo entre señales contextuales; no demuestra correferencia.
- Los IDs upstream siguen sin verificación de identidad por esta función.
- Las señales pueden compartir una fuente de anotación y no son estadísticamente independientes por defecto.
- No se calcula probabilidad, no se reordena ni se elige un antecedente.
- El resultado conserva `resolutionStatus: not-confirmed`.

## Regresión

La prueba de fusión comprueba que se conservan los spans exactos del pronombre y de la mención, dos documentos de recurrencia, el ID del evento y el ID de utterance para el candidato coincidente, y que los IDs no se copian a candidatos sin esa señal.

Esta ampliación mejora auditabilidad y revisión humana del contexto; no demuestra precisión de correferencia en textos reales ni en los 30 idiomas.


## Integridad de candidatos de continuidad — 4 de diciembre de 2026

La fusión valida ahora los identificadores de cada candidato del informe de continuidad antes de construir el índice por entidad. Rechaza IDs no canónicos y duplicados dentro del mismo findingId. Antes, el constructor de `Map` podía sobrescribir silenciosamente una entrada repetida, haciendo que el resultado dependiera del último elemento y ocultando una inconsistencia upstream.

Se añadieron regresiones para ambos casos. La validación no intenta reconciliar duplicados ni elegir cuál registro prevalece: falla de forma explícita para que el productor corrija la procedencia. No cambia la semántica de convergencia ni el estado `not-confirmed`.
