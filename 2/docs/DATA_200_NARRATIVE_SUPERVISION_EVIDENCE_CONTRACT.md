# DATA-200 — Contrato de supervisión narrativa con evidencia

**Estado:** contrato y validador implementados en código. La ejecución de pruebas y cualquier incorporación a entrenamiento requieren una ejecución local/CI verificable.

## Propósito

Definir una unidad versionada de supervisión narrativa que agrupa capítulos de una misma historia, preguntas, respuestas esperadas, estado de respondibilidad y evidencias enlazadas a revisiones concretas. Permite preparar evaluación de memoria a larga distancia sin confundir una coincidencia textual con una respuesta correcta.

## Contenido obligatorio

- Identidad de historia, idioma base, etiqueta de variante y partición train, calibration o test.
- Procedencia original/externa e identificador de licencia.
- Uno o más documentos con ID, revisión y texto completo.
- Preguntas clasificadas por tarea narrativa: identidad, relaciones, participantes, orden temporal, referencias, causalidad, consecuencias, intenciones, contradicciones, cruce documental, información insuficiente y continuación de historias.
- Evidencia con offsets UTF-16, fragmento exacto, documento y revisión.
- Distinción explícito/inferido. Las respuestas inferidas requieren al menos dos spans registrados.
- Revisión humana identificada y fechada. Las etiquetas automáticas no pueden declararse gold.

## Reglas de respondibilidad

- answerable: respuesta esperada no vacía y al menos una evidencia.
- insufficient: respuesta esperada nula y ninguna evidencia afirmativa adjunta.
- contradictory: respuesta esperada descriptiva y al menos dos evidencias.

La función `evaluateNarrativeSupervisionPredictions` recibe exclusivamente registros `test` y exige exactamente una predicción por pregunta. Reporta acierto de tipo de objetivo (respuesta/abstención/contradicción/continuación), coincidencia textual estricta, cobertura de citas y porcentaje de citas que coinciden con spans gold. Desglosa los resultados por idioma, variante y tarea. Una abstención incorrecta en pregunta respondible cuenta como fallo textual; las preguntas insuficientes no entran en el denominador textual. La validación comprueba estructura, integridad de offsets, pertenencia documental, revisiones y trazabilidad declarada. **No demuestra que el revisor haya interpretado correctamente la historia ni que la respuesta sea semánticamente cierta.** Se requiere auditoría de anotación y evaluación independiente.

## Integración y límites

El validador de dataset también impide reutilizar IDs de historia/documento y texto documental normalizado entre registros, detectando fugas entre train, calibration y test. Devuelve recuentos por partición sin promoverlos a métricas de comprensión. Este contrato produce ejemplos de supervisión/evaluación para DATA-30. No entrena por sí mismo el modelo, no resuelve pronombres, no calcula causalidad y no demuestra comprensión. Los consumidores neuronales deben filtrar explícitamente la partición, consumir solo registros revisados y conservar la procedencia. Las historias de test deben permanecer fuera de los datos de entrenamiento y de cualquier ajuste de parámetros.

## Pruebas

tests/narrative-supervision.test.mjs cubre evidencia multi-documento, offsets exactos, revisiones obsoletas, etiquetas inferidas, información insuficiente, contradicciones e idioma no admitido. Estado de ejecución: pendiente de CI/entorno Node compatible.
