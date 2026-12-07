# DATA-30 — Muestreo equilibrado y cobertura explícita de clasificación

Fecha: 2026-12-07  
Rama: `work/data30-balanced-classification-sampling-20261207`

## Cambios

1. El motor construye colas deterministas round-robin por etiqueta para `language-recognition` y `regional-variant`. Las clases minoritarias se repiten de forma controlada para repartir las actualizaciones de clasificación de cada época.
2. La evaluación informa `scoredExamples`, `labelCoverage` y `unseenLabelRate`. Esto evita interpretar la precisión calculada solo sobre etiquetas conocidas como si cubriera todos los ejemplos. Las etiquetas no observadas durante el entrenamiento siguen sin puntuarse y se contabilizan explícitamente.

## Pruebas añadidas

- Reparto equitativo de actualizaciones cuando las clases tienen tamaños diferentes.
- Determinismo y ciclo de ejemplos por etiqueta.
- Rechazo de tareas no clasificadoras y cantidades de actualizaciones inválidas.
- Cobertura de etiquetas: un ejemplo de una clase ausente en entrenamiento queda excluido de la exactitud, pero incrementa `unseenLabels` y `unseenLabelRate`.

## Compatibilidad

La prueba de muestreo usa operaciones estándar de arrays y no depende de `Object.groupBy`, para no exigir una versión reciente de Node.js solo por la prueba.

## Alcance y cautelas

Estas mejoras corrigen el muestreo y la transparencia de métricas; no crean ejemplos nuevos, no cubren idiomas ausentes y no demuestran una mejora de precisión hasta ejecutar un nuevo entrenamiento y compararlo en los mismos conjuntos held-out. El sobremuestreo puede repetir ejemplos minoritarios. Se deben conservar los conteos originales, las actualizaciones efectivas y la cobertura de etiquetas.

No modifica retroactivamente el checkpoint Tatoeba ni los entrenamientos ya iniciados. Las ejecuciones nuevas usarán el cambio una vez que esté integrado.
