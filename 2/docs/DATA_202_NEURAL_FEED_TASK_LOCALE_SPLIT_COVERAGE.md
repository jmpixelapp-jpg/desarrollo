# DATA-202 — cobertura supervisada del feed neuronal por tarea, etiqueta, locale y partición

**Fecha:** 8 de diciembre de 2026  
**Área:** exclusivamente `2/` (DATA-30)  
**Rama de trabajo:** `data30/neural-feed-task-coverage-20261208`  
**Estado:** implementación y prueba añadidas; ejecución de CI pendiente.

## Objetivo

Evitar que un conteo agregado de ejemplos, idiomas o variantes oculte que una tarea carece de ejemplos en una partición, que una etiqueta está ausente o que un locale exacto solo aparece en una partición. La presencia de 30 idiomas y 97 tags en un catálogo no demuestra supervisión efectiva ni competencia.

## Cambios

- `scripts/validate-neural-training-feed.mjs` amplía el manifiesto agregado con:
  - `byTaskSplit`: número de ejemplos por tarea y partición (`train`, `calibration`, `test`);
  - `byTaskLabel`: soporte de cada etiqueta dentro de su tarea;
  - `byTaskLanguageVariantSplit`: soporte por tarea, idioma base, variante exacta y partición.
- Se conservan los contadores anteriores y los JSONL privados por partición.
- No se cambia el esquema de los ejemplos, el contrato del motor, las fuentes, las etiquetas ni la asignación de particiones.
- Se añade una prueba que verifica los tres ejes y comprueba que la ausencia de una combinación queda ausente (no se rellena artificialmente).

## Integridad y seguridad

Los nuevos campos contienen únicamente agregados. No añaden texto fuente, fragmentos, IDs de documentos ni datos personales al manifiesto. Se mantienen las validaciones existentes de procedencia, derechos por capa, spans UTF-16, 30 idiomas/97 pares, continuidad por obra y aislamiento de particiones.

## Ejecución y límites

La prueba nueva se incorporó a `tests/validate-neural-training-feed.test.mjs`. La ejecución de Node/TypeScript y CI no se declara hasta que GitHub Actions la confirme. Esta modificación mejora la observabilidad del feed; no crea anotaciones, no aumenta el corpus, no ejecuta entrenamiento y no demuestra comprensión narrativa.

## Siguiente paso

Ejecutar CI en esta rama, revisar el manifiesto agregado generado por un feed real y utilizar los diagnósticos para priorizar anotación/licencias y adquisición por tarea y locale exacto, sin trasladar etiquetas de una fuente a tareas que no supervisa.
