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

## Memoria persistente por personaje y relaciones dirigidas

- Se incorpora un puente de memoria neuronal por personaje que consume explícitamente informes de evolución del conocimiento y snapshots de documentos; no infiere hechos nuevos ni convierte ambigüedades en certezas.
- Cada registro separa personaje, grupo de continuidad, idioma y variante; conserva estado recurrente, tracks de conocimiento/memoria, cronología y referencias de evidencia mediante offsets y hashes, no extractos de texto.
- Los snapshots incluyen fingerprints de entradas procesadas para idempotencia, cuarentena de evidencia con origen/orden ambiguo y generación CAS para evitar sobrescrituras concurrentes. Se incluyen serialización, deserialización y predicción desde memoria.
- La integración de evolución de personajes puede activar esta memoria solo si recibe un informe explícito de evolución del conocimiento y locales por documento.
- El encoder de pares de eventos pasa a versión 0.2.0 e incorpora bandas posicionales, bigramas/skip-gramas ordenados y señales de negación multilingüe. La representación conserva la dirección origen→destino y sus diferencias; está dirigida a temporalidad, causalidad y coherencia.
- Estas mejoras tienen pruebas de contrato y regresión. El entrenamiento DATA-77 ejecutado no incluye aún un entrenamiento separado del modelo de pares de relaciones ni una evaluación gold de memoria por personaje.

## Validación y límites

- Las pruebas nuevas cubren tanto minería activa como ablación desactivada; CI debe ejecutarlas en el nuevo HEAD.
- No se ha ejecutado un nuevo entrenamiento completo en esta revisión; por tanto no hay métricas nuevas atribuibles a esta modificación.
- Los datos de DATA-77 siguen etiquetados mediante weak supervision. No equivalen a anotación humana gold ni prueban comprensión narrativa.
- El factor de dificultad es un mecanismo de priorización de optimización, no una fuente de hechos, relaciones o anotaciones nuevas.
- La memoria por personaje es persistente como snapshot serializable, pero la aplicación que la invoca debe almacenar y recuperar esos snapshots con su generación; la integración no garantiza por sí sola persistencia durable en disco/DB.
- La cobertura de 30 idiomas y 97 variantes describe presencia en el catálogo/dataset; no certifica generalización por idioma o variante.

## Siguiente criterio de aceptación

Ejecutar la suite completa y el entrenamiento DATA-77 con seed fijo. Comparar contra el baseline usando el mismo split sellado, reportando por cada una de las ocho tareas precision, recall, F1, F2, balanced accuracy y soporte positivo. Rechazar cualquier cambio que mejore el recall macro a costa de colapsar precisión o una cabeza individual. Mantener `goldEvaluation=false` y `productionEligible=false` hasta disponer de evaluación humana independiente por obra.
