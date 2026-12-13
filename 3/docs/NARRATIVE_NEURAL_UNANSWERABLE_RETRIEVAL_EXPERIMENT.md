# Experimento COMPRENSIÓN-30 — clase no contestable en recuperación

**Fecha:** 2026-12-13  
**Rama:** research/comprension30-unanswerable-retrieval-v2-20261213  
**Base:** 6e2938fb106ee042d12f19ac12c2b195d29cbd0d  
**Componente:** NarrativeMemoryRetrievalEngine  
**Versión objetivo:** 0.9.0

## Problema observado

La recuperación anterior requería exactamente un candidato gold por consulta. Aunque ofrecía abstención mediante un umbral manual, no podía representar supervisadamente que ninguno de los hechos anteriores respondiera la pregunta. En consecuencia, una consulta no contestable seguía obligando al clasificador a distribuir toda la probabilidad entre hechos irrelevantes; abstenerse por umbral no era equivalente a aprender la ausencia de evidencia.

## Hipótesis

Añadir una clase nula entrenable, puntuada por un vector aplicado al estado de la pregunta, permite aprender una decisión explícita «ningún candidato responde» sin introducir un modelo externo ni modificar el encoder recurrente. La pérdida multiclase sobre hechos + clase nula debe entrenar conjuntamente la matriz bilineal de hechos y el vector nulo. La calibración debe utilizar exclusivamente obras reservadas.

## Cambio implementado

- Nuevo campo opcional answerable; false requiere cero hechos gold, mientras que true u omitido requiere exactamente uno.
- Nuevo vector noAnswerWeights en el artefacto y clase nula adicional en logits, pérdida, entrenamiento, calibración e inferencia.
- La retropropagación de la cabeza incluye el gradiente de la clase nula sobre el estado de pregunta.
- El adaptador recurrente expone `answerable=false` y valida que la consulta codificada no tenga ningún candidato gold.
- La inferencia diferencia noAnswer de abstained por baja confianza; el umbral de confianza también se aplica cuando gana la clase nula.
- La evaluación separa precisión/recall no contestable de ranking MRR/recall@K en consultas contestables.
- Se incrementa la versión/arquitectura a 0.9.0 para no cargar silenciosamente checkpoints con semántica anterior.

## Archivos modificados

- 3/src/narrative-neural-memory-retrieval.ts
- 3/src/narrative-neural-memory-encoder-adapter.ts
- 3/tests/narrative-neural-memory-retrieval.test.mjs
- 3/docs/NARRATIVE_NEURAL_QUERY_CONDITIONED_MEMORY_RETRIEVAL.md
- 3/docs/NARRATIVE_NEURAL_UNANSWERABLE_RETRIEVAL_EXPERIMENT.md

## Datos y particiones

Solo fixtures sintéticos preexistentes y nuevos fixtures sintéticos de prueba, con origin=synthetic-test y allowSyntheticTestData=true. No se descargó ni procesó corpus externo, no se usaron textos de terceros y no se presentan los fixtures como gold humano. Se crean obras distintas para train, calibration y test; las consultas no contestables de cada partición tienen IDs/obras independientes.

## Configuración

- Semilla del experimento no contestable: 991301.
- Encoder dimensionalidad: 4.
- Entrenamiento: 220 épocas, tasa 0.06.
- Calibración: conjunto separado de obras sintéticas contestables y no contestables.
- Test: consultas contestables y no contestables de obras separadas.
- Condiciones reproducibles adicionales: determinismo del motor y validaciones de partición existentes.

## Métricas anteriores y posteriores

No se atribuye mejora neuronal demostrada. La versión anterior no admitía consultas no contestables en el contrato, por lo que no existe una comparación válida de exactitud sobre esa tarea. En CI del primer intento de esta línea (commit 7c87aa5, antes del ajuste final del umbral), la nueva prueba alcanzó y superó las comprobaciones del conjunto sintético: 8/8 consultas no contestables correctas, precisión y recall de no-answer ≥0,75. Falló únicamente la comprobación del umbral porque la probabilidad softmax podía redondearse a 1; se cambió la condición para abstenerse también en igualdad (confidence <= minimumConfidence). En la rama v2, el CI del commit `db62e6a` aprobó TypeScript y ambas pruebas específicas: entrenamiento/evaluación de la clase no contestable y codificación `answerable=false` a través del adaptador RNN real. La prueba de la clase nula volvió a confirmar 8/8 decisiones no contestables correctas y los mínimos de precisión/recall. La suite global siguió fallando en ocho pruebas heredadas de la rama base que no cumplen la puerta de adjudicación humana o la finalidad sintética; las dos pruebas nuevas sí pasaron. No se relajaron esas restricciones.

## Regresiones y limitaciones

- Cambio de formato de artefacto: 0.8.0 no es compatible con 0.9.0; requiere reentrenamiento/exportación.
- La clase nula solo puede aprender ausencia cuando hay ejemplos no contestables representativos y anotados.
- El vector nulo puede confundirse con baja confianza en distribuciones fuera de entrenamiento; por eso las dos salidas se miden por separado.
- Los fixtures no demuestran generalización, robustez por idioma ni calibración humana.
- No se modifican pesos del RNN en esta tanda; el cambio afecta la cabeza de recuperación.

## Decisión provisional

Conservar en rama de investigación si pasan TypeScript y pruebas. No integrar ni afirmar mejora de comprensión humana hasta comparar con evaluación humana independiente, balanceada por tipo de pregunta no contestable e idioma/variante.

## Siguiente paso técnico

Medir la nueva clase con preguntas humanas adjudicadas, incluyendo ausencia de hecho, evidencia ambigua y contradicciones no resueltas; reportar precisión/recall de no-answer, cobertura, calibración y regresión de ranking en las ocho áreas y por idioma/variante.