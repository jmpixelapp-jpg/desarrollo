# DATA-30 — Muestreo equilibrado de etiquetas de clasificación

Fecha: 2026-12-07  
Rama: `work/data30-balanced-classification-sampling-20261207`

## Cambio

El motor ahora construye colas deterministas round-robin por etiqueta para las dos cabezas de clasificación disponibles: `language-recognition` y `regional-variant`. En cada época, la tarea de clasificación recibe el mismo número de actualizaciones que el máximo de ejemplos por tarea y reparte esas actualizaciones uniformemente entre las etiquetas observadas. Las clases pequeñas se repiten de forma determinista; no se alteran los registros originales ni sus divisiones train/dev/test.

## Pruebas añadidas

- Distribución de actualizaciones equitativa entre etiquetas con tamaños de clase desiguales.
- Determinismo y ciclo dentro de cada grupo.
- Rechazo de tareas no clasificadoras y cantidades de actualizaciones inválidas.

## Alcance y cautelas

Este cambio reduce la dominancia de clases mayoritarias durante el entrenamiento, pero no crea datos nuevos, no resuelve la falta de clases/idiomas ausentes y no demuestra mejora hasta que un nuevo entrenamiento se evalúe con los mismos conjuntos held-out. El muestreo equilibrado puede aumentar la repetición de ejemplos minoritarios; se deben reportar tanto los conteos originales como las actualizaciones efectivas por clase.

No se aplica retroactivamente al checkpoint Tatoeba ya generado. Los entrenamientos que ya estaban en curso continúan sobre su versión de código original; este cambio solo se aplicará a ejecuciones nuevas después de integrar el cambio.
