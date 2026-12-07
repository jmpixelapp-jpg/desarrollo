# DATA-254 — métricas por clase para reconocimiento lingüístico

Fecha: 2026-12-07
Rama: `experiment/data30-char-ngram-language-head-20261207`

## Cambio

El evaluador del motor DATA-30 ahora calcula para cada clase observada:
- soporte real en el split evaluado;
- número de predicciones emitidas para la clase;
- precisión;
- recall;
- F1.

También informa:
- macro-F1 sobre todas las clases observadas en entrenamiento;
- balanced accuracy como promedio del recall de las clases que sí tienen soporte en el split evaluado;
- matriz de confusión completa.

El cambio incrementa la versión del motor experimental a `0.5.0-script-aware-character-ngram-classification-diagnostics`.

## Motivo

La accuracy agregada puede ocultar el colapso de clases minoritarias. El macro-F1 global tampoco explica si una clase no tiene ejemplos retenidos, si nunca se predice o si se confunde con otra. Los nuevos campos hacen visibles estos casos y permiten comparar idiomas sin ocultar el desequilibrio.

## Pruebas

Se amplía `2/tests/data30-multitask-neural-engine.test.mjs` para verificar:
- presencia de métricas por clase;
- valores finitos de precisión, recall y F1;
- conciliación del soporte con el total de ejemplos puntuados;
- balanced accuracy finita;
- evaluación sin modificar pesos.

## Estado

Código y pruebas guardados en la rama experimental. La ejecución CI correspondiente está pendiente; no se atribuye todavía una mejora de rendimiento. Estas métricas son diagnósticos de clasificación, no una prueba de comprensión o competencia lingüística.
