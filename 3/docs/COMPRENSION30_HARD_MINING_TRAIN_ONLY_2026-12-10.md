# COMPRENSIÓN-30 — minería train-only de ejemplos difíciles

Fecha: 2026-12-10  
Ámbito: exclusivamente `3/`.

## Cambios implementados

- El Elman-RNN calcula la pérdida individual sin ponderar de cada ejemplo durante cada época.
- Antes de la siguiente época, convierte esas pérdidas en pesos de dificultad por grupo exacto `tarea:clase`, usando la raíz cuadrada de la razón respecto de la pérdida media del grupo.
- Los multiplicadores se limitan a `[0.5, 2]`; la primera época usa peso neutro. La selección de ejemplos no cambia y no se elimina ningún positivo.
- La señal de dificultad se deriva únicamente de ejemplos de entrenamiento. No consulta ni modifica calibration/test y no añade pasos de forward/backward ni aumenta el presupuesto de operaciones.
- El informe del artefacto registra el método, límites, número de épocas con feedback y alcance train-only. El barrido añade un candidato sin minería con el mismo perfil base; la elección entre ambos se realiza solo en calibration.
- Se añaden pruebas de monotonicidad (más pérdida implica más peso dentro del mismo grupo), determinismo, aislamiento entre tarea/clase y rechazo de valores inválidos.
- El entrenador rechaza explícitamente `COMPRENSION30_EXTERNAL_PACKAGE`: esta ejecución solo admite el corpus original propio DATA-77. La existencia de una licencia abierta no sustituye la política vigente del repositorio.

## Validación y límites

- Las pruebas nuevas cubren tanto minería activa como ablación desactivada; CI debe ejecutarlas en el nuevo HEAD.
- No se ha ejecutado un nuevo entrenamiento completo en esta revisión; por tanto no hay métricas nuevas atribuibles a esta modificación.
- Los datos de DATA-77 siguen etiquetados mediante weak supervision. No equivalen a anotación humana gold ni prueban comprensión narrativa.
- El factor de dificultad es un mecanismo de priorización de optimización, no una fuente de hechos, relaciones o anotaciones nuevas.
- La cobertura de 30 idiomas y 97 variantes describe presencia en el catálogo/dataset; no certifica generalización por idioma o variante.

## Siguiente criterio de aceptación

Ejecutar la suite completa y el entrenamiento DATA-77 con seed fijo. Comparar contra el baseline usando el mismo split sellado, reportando por cada una de las ocho tareas precision, recall, F1, F2, balanced accuracy y soporte positivo. Rechazar cualquier cambio que mejore el recall macro a costa de colapsar precisión o una cabeza individual. Mantener `goldEvaluation=false` y `productionEligible=false` hasta disponer de evaluación humana independiente por obra.
