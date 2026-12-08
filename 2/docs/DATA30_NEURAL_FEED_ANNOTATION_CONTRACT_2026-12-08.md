# DATA-30 — contrato de anotación y exportación al motor neuronal propio

**Área de implementación:** exclusivamente `2/`.  
**Consumidor:** contrato existente `NarrativeNeuralExample` de Área 3; no se modifica el motor ni sus archivos.  
**Estado:** validador/exportador v1 implementado; no hay aún un lote de anotaciones narrativas reales aceptadas, por lo que no se declara entrenamiento narrativo con este feed.

## Contrato

Cada fila exportada contiene `id`, `task`, `text`, `label`, `language`, `variant`, `continuity` y `provenance` con `origin`, `sourceId`, `workId`, `release`, `licenseId`, `rightsVerified`, `rightsEvidenceUrl`, `purpose` y `split`.

Se admiten ocho tareas: character, memory, event, dialogue, reference, temporal, causal y coherence. Los vocabularios de etiquetas v1 son auxiliares del proyecto, no gold universal.

## Revisión del asistente

Solo se exportan anotaciones con status accepted, method assistant-reviewed, reviewer assistant, confianza >=0,8 y justificación no vacía. Esto valida el registro declarado de revisión; no demuestra por sí solo que el contenido haya sido revisado correctamente. Cada etiqueta requiere evidencia textual exacta y offsets verificables.

Cada anotación apunta a un registro fuente existente, un segmento UTF-16 de hasta 16.384 unidades, una evidencia cuyo substring coincide exactamente, una tarea/etiqueta permitida y un idioma/variante exactos del catálogo 30/97.

## Derechos y particiones

El exportador vuelve a consultar la política de fuentes de Área 2 y exige fuente registrada y aprobada para la versión y operación de entrenamiento, licencia coincidente y evidencia HTTPS. `rightsVerified` se deriva de la aprobación de fuente, no de un campo libre de la anotación.

La partición se calcula de forma determinista por sourceId + workId: 80 % train, 10 % calibration y 10 % test. Todos los segmentos de una misma obra quedan en la misma partición. Una partición declarada distinta se rechaza.

## Salidas privadas

- `train.jsonl`: ejemplos para NarrativeNeuralEngine.train().
- `calibration.jsonl`: calibración separada.
- `test.jsonl`: evaluación fuera de entrenamiento.
- `annotation-audit.jsonl`: IDs, evidencia y revisión; contiene fragmentos y debe permanecer privado.
- `feed-report.json`: métricas agregadas, sin texto ni IDs.

La configuración recomendada (inputSize 128, hiddenSize 32, 8 épocas) se comprueba contra el presupuesto computacional declarado por el motor.

## Ejecución

`npm --prefix 2 run test:narrative-neural-feed`

`npm --prefix 2 run export:narrative-neural-feed -- --sources .private-training-corpus/mot-voa-news/v1.11/prepared-training.jsonl --annotations .private-training-corpus/assistant-review/annotations.jsonl --output-dir .private-training-corpus/narrative-neural-feed/v1`

La ausencia de anotaciones aceptadas es un bloqueo deliberado: no se fabrican etiquetas narrativas para forzar entrenamiento. Las etiquetas débiles o generadas por reglas deben declararse como tales y mantenerse fuera de conjuntos gold.


## Manifiesto de derechos por capas

El exportador externo emite también `rightsManifest` y `annotationProvenance`, compatibles con el contrato estricto del motor: capas text, underlying-work, edition y annotation; permisos, privacidad, retención, acceso, atribución, revisión por capa y attestation de propiedad de las anotaciones del proyecto. La primera versión admite solo MOT v1.11 y exige su manifiesto `mot-neural-rights-review.json`; otras fuentes quedan bloqueadas hasta contar con su propio manifiesto por capas. El manifiesto MOT usa la licencia CC BY 4.0 del release y no hace una afirmación adicional de dominio público por jurisdicción.

