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

## Entrenamiento real DATA-77 (run 48538993420)

- 1.940 documentos originales; 1.231 ejemplos consumidos; 1.496 calibration; 10.368 test; 0 ejemplos externos.
- Configuración seleccionada: tokenSize 24, hiddenSize 16, maxTokens 96, 3 épocas, LR 0,025, seed 3012026, exponente global 1,5, minería activada.
- Pérdida de entrenamiento no negativa: 0,6890.
- Minería: razón de pérdida por tarea/clase, raíz cuadrada, pesos 0,5–2, dos rondas de feedback train-only.

### Evaluación reservada (weak labels; no gold humano)

| Tarea | Recall positivo | Precisión positiva | F2 positivo | Soporte positivo |
|---|---:|---:|---:|---:|
| Personajes | 14,0% | 8,8% | 12,5% | 57 |
| Memoria | 27,4% | 6,4% | 16,6% | 73 |
| Acontecimientos | 32,8% | 9,9% | 22,4% | 134 |
| Diálogo | 69,9% | 13,1% | 37,4% | 166 |
| Referencias | 81,6% | 44,0% | 69,7% | 483 |
| Temporalidad | 57,3% | 15,3% | 37,0% | 213 |
| Causalidad | 15,2% | 8,5% | 13,1% | 105 |
| Coherencia | 9,9% | 8,3% | 9,6% | 141 |
| **Macro** | **38,5%** | **14,3%** | **27,3%** | **1.372** |

La precisión es baja y personajes, causalidad y coherencia siguen siendo los límites principales. No se interpreta este resultado como comprensión narrativa certificada.

### Cobertura 30 idiomas / 97 variantes

- Presencia de entrenamiento: 30/30 idiomas y 97/97 variantes.
- En evaluación hay 97 grupos idioma/variante con 24–144 ejemplos cada uno.
- En las 776 celdas tarea×variante, 382 no tienen positivos y 689 tienen menos de cinco. La cobertura nominal no demuestra generalización fiable por tarea y variante.

### Ablación de minería (calibration; perfil base idéntico)

- Sin minería: macro balanced-F1 51,36%; balanced accuracy 55,01%; F2 positivo 39,69%; recall positivo 53,61%.
- Con minería: macro balanced-F1 51,71%; balanced accuracy 55,23%; F2 positivo 39,54%; recall positivo 53,10%.
- Resultado mixto: mejora pequeña de F1/BA y caída pequeña de F2/recall. No se atribuye a la minería una mejora aislada de recuperación positiva.

### CI verificada en el HEAD de código

- Área 3: 3.084/3.084 pruebas, 0 fallos.
- Entrenamiento DATA-77: 3.084/3.084 pruebas, 0 fallos; entrenamiento y auditoría de procedencia SUCCESS.
- Integración Área 2→3: 1.445/1.445 pruebas de Área 2, 3.084/3.084 de Área 3 y 19/19 de integración.
- Integración transversal 1–2–3: Área 1 2.445/2.445; Área 2 1.445/1.445; Área 3 3.084/3.084; integración 9/9; contratos 34/34; cero fallos.

### Límites

- `goldEvaluation=false` y `productionEligible=false`.
- DATA-77 usa weak supervision, no anotación humana gold.
- La memoria por personaje produce snapshots serializables; la aplicación invocadora debe persistirlos y recuperar su generación. La integración no garantiza por sí sola persistencia durable en disco/DB.
- El encoder de pares de relaciones tiene pruebas de características dirigidas, pero todavía no se ha ejecutado un entrenamiento separado de pares de eventos.
- El entrenamiento principal usa ventanas con contexto y 96 tokens; la inferencia de memoria puede recorrer documentos completos por fragmentos, pero eso no prueba aprendizaje de historias completas.
- El puente de memoria y el encoder de relaciones no han sido evaluados con un conjunto gold independiente.

## Siguiente criterio de aceptación

Ejecutar la suite completa y el entrenamiento DATA-77 con seed fijo. Comparar contra el baseline usando el mismo split sellado, reportando por cada una de las ocho tareas precision, recall, F1, F2, balanced accuracy y soporte positivo. Rechazar cualquier cambio que mejore el recall macro a costa de colapsar precisión o una cabeza individual. Mantener `goldEvaluation=false` y `productionEligible=false` hasta disponer de evaluación humana independiente por obra.

## Iteración adicional — selección de negativos difíciles y entrenamiento externo

Fecha: 2026-12-11.

- El limitador train-only mantiene los positivos y el máximo 3:1 por tarea y pareja exacta idioma/variante, con reparto por obra.
- Nueva versión `deterministic-task-locale-hard-negative-round-robin-3-to-1-v2`: dentro de cada obra prioriza negativos cuyo texto activa una señal narrativa de la misma tarea. Son contraejemplos difíciles: contienen una pista superficial, pero están etiquetados como ausencia. Se conservan determinismo, cuotas por locale/obra y aislamiento de calibration/test.
- La puntuación de negativos difíciles se inyecta como callback, se valida como finita/no negativa y puede omitirse para mantener el orden uniforme anterior. Las pruebas nuevas cubren prioridad, determinismo y rechazo de puntuaciones inválidas.
- El script multitarea activa esta selección usando el detector de señales existente. Esto no convierte las etiquetas débiles en gold; la próxima ejecución debe confirmar si reduce falsos positivos y no perjudica recall.
- Commit de implementación: `01f9bdb`; pruebas: `079a297`; integración del entrenador: `5f3b6c2`. La ejecución CI específica para estos commits todavía debe completarse.

### Entrenamiento externo más reciente anterior al cambio v2

- Run 48735686749: SUCCESS; 2.469 ejemplos externos, 33 obras, todos en train; DATA-77 test independiente con 10.368 ejemplos; calibration 1.496; 811 ventanas débiles adicionales; 4.057 ejemplos consumidos por el RNN.
- Configuración seleccionada: 3 épocas; perfil de recuperación dirigido (personajes 1,75; memoria 2,0; acontecimientos 1,75; diálogo 0,65; referencias 0,75; temporalidad 1,5; causalidad 2,0; coherencia 2,0).
- Resultados de evaluación weak-label: personajes P 19,44% / R 12,28%; memoria 4,60% / 45,21%; acontecimientos 10,09% / 44,03%; diálogo 12,47% / 95,78%; referencias 36,90% / 97,10%; temporalidad 14,95% / 63,85%; causalidad 11,78% / 43,12%; coherencia 8,45% / 34,04%.
- La recuperación dirigida mejora algunas cabezas pero deja precisión baja y sacrifica mucho recall de personajes. No es producción ni comprensión narrativa certificada. El muestreo v2 debe evaluarse en el siguiente entrenamiento contra el mismo holdout, sin ajustar con test.
## Corrección de la puntuación de negativos difíciles — v3

Durante la revisión del primer callback v2 se detectó que reutilizaba el detector exacto de etiqueta débil de la tarea objetivo. Como los ejemplos negativos se definen precisamente por no activar ese detector, la puntuación resultaba cero para todos y no priorizaba realmente ningún negativo. Esa versión no debe considerarse una mejora efectiva.

La versión v3 corrige el problema: puntúa cada negativo por la presencia de señales de las otras siete tareas, excluyendo la tarea objetivo. Así selecciona contextos narrativos con señales cercanas o competidoras (por ejemplo, tiempo, eventos y referencias en un negativo de memoria) sin convertirlos en positivos ni cambiar sus etiquetas. La función rechaza ejemplos que sí contienen la señal de la tarea objetivo y está cubierta por pruebas específicas. Se mantiene el cap 3:1, el balance idioma/variante/obra y el aislamiento train-only.

- Implementación del score: `6d2ad88`.
- Integración del score en el entrenador: `5e253f4`.
- Prueba del score cruzado: `2fc92ec`.
- Versión del muestreador: `deterministic-task-locale-cross-task-hard-negative-round-robin-3-to-1-v3`.
- Los workflows iniciados antes de estos commits no validan v3. Se necesita CI y un nuevo entrenamiento sobre el HEAD actualizado.