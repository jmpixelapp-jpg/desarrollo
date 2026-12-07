# COMPRENSIÓN-30 — evaluación por tarea, variante exacta y abstención

**Fecha:** 7 de diciembre de 2026  
**Área:** 3 / evaluación del motor neuronal narrativo  
**Estado:** implementación propuesta; CI pendiente.

## Cambio

El método `NarrativeNeuralEngine.evaluate` acepta `abstentionThreshold` y conserva la medición de coincidencia top-label, añadiendo:
- ejemplos aceptados y abstenciones;
- cobertura y tasa de abstención;
- precisión selectiva sobre predicciones aceptadas;
- matrices por tarea, idioma, variante, idioma/variante y combinación tarea/idioma/tag exacto.

La matriz conjunta usa claves JSON `[task, language, exactVariantTag]` para no mezclar idiomas o variantes con nombres parecidos. La evaluación continúa bloqueando obras compartidas con el entrenamiento y ejemplos marcados como train.

## Pruebas

La regresión cubre tags es-ES y es-MX, métricas agregadas y por tarea/tag, threshold 0 y threshold 1, además del rechazo de umbrales fuera de rango.

## Interpretación

- `accuracy` conserva la precisión top-label sobre todos los ejemplos, aunque se abstengan.
- `coverage` indica la fracción aceptada.
- `selectiveAccuracy` mide coincidencia dentro de la fracción aceptada.
- `abstentionRate` mide la fracción que el modelo se negó a clasificar.

El umbral lo proporciona el llamador. Esta implementación no afirma haber calibrado el umbral ni sustituye una partición de calibración. Los resultados siguen dependiendo del origen de sus etiquetas: ejemplos sintéticos o weak-label no se convierten en gold ni en validación humana.
