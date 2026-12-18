# COMPRENSIÓN-30 — endurecimiento del enrutamiento de checkpoints

Fecha: 2026-12-18  
Área exclusiva: `3/`  
Rama: `comprension30/production-checkpoint-routing-20261218`

## Hallazgo

El selector `selectNarrativeNeuralSequenceEngineForDocument` podía preferir checkpoints cuyo contador de procedencia incluyera `external-corpus`. También aceptaba checkpoints sintéticos o sin procedencia verificable si coincidían con el idioma/variante solicitados. Esto contradecía el contrato de inferencia segura del Área 3: los artefactos experimentales no deben convertirse automáticamente en modelos de documentos.

## Implementación

Se cambió el selector para que opere en modo fail-closed:

- requiere una instancia válida de `NarrativeNeuralSequenceEngine`;
- requiere coincidencia exacta de idioma y variante entrenados;
- exige al menos un ejemplo `project-original`;
- rechaza cualquier conteo externo o sintético;
- rechaza cualquier origen adicional distinto de `project-original`;
- si hay varios artefactos admisibles, elige el de mayor número de ejemplos y usa el identificador del modelo como desempate determinista;
- si no hay candidato limpio, devuelve `undefined` y la capa llamante debe abstenerse.

No se alteran pesos, datos, corpus, umbrales ni resultados de entrenamiento.

## Pruebas añadidas

`3/tests/narrative-neural-sequence-engine-selection.test.mjs` cubre:

1. solo checkpoints sintéticos, externos heredados o sin procedencia: abstención;
2. contaminación externa, sintética u origen desconocido: exclusión del artefacto contaminado;
3. selección del checkpoint limpio de mayor cobertura;
4. variante ausente, no entrenada o idioma no cubierto: abstención.

Las fixtures sintéticas se etiquetan exclusivamente como `synthetic-test` y se usan solo en pruebas. No se presentan como corpus real, datos humanos ni evaluación gold.

## Límites explícitos

- Esta corrección no mejora por sí misma la comprensión semántica o causal del RNN.
- No se ejecutó entrenamiento neuronal ni se generó un checkpoint nuevo.
- No se reportan mejoras de precisión o comprensión.
- La CI debe completar compilación y pruebas antes de considerar validado el cambio.
- La rama de trabajo no modifica `1/` ni `2/`; no incorpora materiales externos ni texto de corpus.

## Siguiente trabajo técnico

Continuar con la auditoría de recuperación narrativa y su separación entre evidencia positiva, evidencia contradictoria y ausencia de evidencia. Cualquier ampliación debe preservar particiones por obra, calibración separada, procedencia y abstención conservadora.

## Segunda corrección: aislamiento de identidad y procedencia en memoria débil

La auditoría posterior encontró dos riesgos de contaminación en el generador de consultas de memoria:

1. La agrupación por obra no incluía el origen. Si dos registros compartían identificadores de fuente/obra pero diferían en procedencia, podían terminar en un mismo grupo.
2. El pool de distractores estaba segmentado por fuente, partición, idioma y variante, pero no por origen. Un distractor de procedencia externa podía entrar en una consulta interna o viceversa.
3. Los identificadores de consulta no incluían idioma ni variante; la misma obra/secuencia en dos variantes podía producir IDs idénticos.

Corrección aplicada en `narrative-neural-weak-memory-retrieval.ts`:

- La clave de agrupación incorpora `origin`.
- Los pools de distractores incorporan `origin`, por lo que solo comparten distractores registros de la misma procedencia, fuente, partición y pareja lingüística exacta.
- Los IDs de consulta, evidencia y fragmento incorporan origen, fuente, obra, partición, idioma, variante y secuencia con componentes codificados para evitar colisiones por delimitadores.

Pruebas nuevas:

- Colisión deliberada de identificadores entre fuente externa e interna: se comprueba que ninguna recuperación mezcla obras de distinto origen.
- Una misma obra y secuencia representadas en `es-ES` y `es-MX`: se comprueba que los IDs generados son únicos.

Estas pruebas validan aislamiento de datos, no comprensión semántica. Las etiquetas siguen siendo débiles y el generador continúa marcado como no-gold y no apto para producción.

## Tercera corrección: procedencia de cada fragmento candidato en entrenamiento de memoria

La auditoría del límite entre generador y entrenador encontró una brecha: el generador segmentaba sus pools por origen y colección, pero el contrato de entrenamiento conjunto solo conservaba `sourceWorkId` y `sourceSplit` por fragmento. Por tanto, el entrenador no podía verificar de forma independiente que un distractor de otra obra perteneciera a la misma procedencia y colección que la consulta.

Cambios:

- Cada fragmento producido por el generador conserva ahora `sourceOrigin` y `sourceId`, además de obra y partición.
- El entrenador rechaza distractores de otra obra si no declaran origen y colección de forma explícita.
- El entrenador rechaza fragmentos cuya procedencia o colección difiera de la consulta.
- La identidad usada para detectar fugas entre train/calibration/test ahora es la tupla codificada `(origin, sourceId, workId)`, no solo `workId`. Esto evita falsos cruces cuando distintas colecciones reutilizan un identificador de obra.
- La evidencia positiva sigue obligada a proceder de la misma obra que la consulta.
- Se añadieron regresiones para procedencia ausente, distractor de origen externo, distractor interno con procedencia explícita y colisión de identificadores de obra entre colecciones.

Límite: estas validaciones aseguran integridad y aislamiento de los registros suministrados. No demuestran que la etiqueta débil identifique la evidencia semánticamente correcta, ni convierten los datos en gold. No se ejecutó entrenamiento neuronal en esta tanda.

## Cuarta corrección: identidad de origen completa y obligatoria por candidato

La revisión del contrato reveló que, aunque `sourceOrigin` y `sourceId` ya eran obligatorios, `sourceWorkId` y `sourceSplit` seguían siendo opcionales y se completaban implícitamente con los valores de la consulta. Ese fallback ocultaba metadatos ausentes y podía atribuir al fragmento una obra/partición que el productor no había declarado.

Cambios:

- Los cuatro campos de identidad del fragmento son ahora obligatorios: `sourceOrigin`, `sourceId`, `sourceWorkId` y `sourceSplit`.
- La partición del fragmento debe coincidir explícitamente con la partición de la consulta.
- Se elimina la inferencia silenciosa de obra y partición a partir de la consulta.
- Las fixtures de entrenamiento sintético y de supervisión débil declaran los cuatro campos; los distractores cross-work declaran su propia obra.
- La regresión de metadatos incompletos elimina expresamente los cuatro campos y comprueba que el contrato los rechaza.

Esto cierra un hueco de trazabilidad del conjunto de entrenamiento; no valida semánticamente que un distractor sea irrelevante ni que una etiqueta débil sea correcta. La suite CI de esta revisión debe completarse antes de considerar validada la tanda.

## Quinta tanda: cierre del ciclo entre adaptación de memoria y ocho cabezas narrativas

La ejecución DATA-77 completó el entrenamiento, calibración, evaluación y verificación de procedencia con 1.940 escritos originales, 7.304 ejemplos de entrenamiento, 3.352 de calibración, 18.296 de evaluación y cero ejemplos externos. La evaluación siguió siendo diagnóstica y basada en etiquetas débiles, no gold humano ni holdout independiente final.

El diagnóstico no permite afirmar comprensión narrativa: la exactitud global de 81,30 % está dominada por clases negativas. En test, el recall positivo fue 0 % para memoria, 1,18 % para coherencia, 7,35 % para temporalidad, 5,06 % para eventos y 21,74 % para causalidad. La referencia fue la tarea más fuerte (recall positivo 61,87 %); el diálogo obtuvo 36,46 %. Ninguna tarea fue validada por anotación humana independiente y el artefacto siguió marcado no apto para producción.

La evaluación también detectó una ruptura de ciclo de vida: la adaptación de recuperación modificaba los pesos recurrentes después de entrenar las ocho cabezas, declarando correctamente `classificationHeads: invalidated-requires-retraining`. Sin embargo, el pipeline seguía publicando las métricas previas a la adaptación y el checkpoint de clasificación anterior. Eso no demostraba que las ocho cabezas fueran compatibles con el codificador finalmente adaptado.

Correcciones implementadas:

- La identidad `encoderModelVersion` ahora depende de la arquitectura y pesos recurrentes, no de los pesos de clasificación ni de los umbrales de decisión. Así, recalibrar o reentrenar cabezas no invalida estados recurrentes ni artefactos de recuperación cuando el codificador no cambia.
- Se añadió `retrainClassificationHeads`: congela el codificador adaptado por BPTT, reconstruye los ocho clasificadores sobre sus estados recurrentes, conserva el conjunto exacto de obras de entrenamiento, exige cobertura binaria por tarea y aplica clipping global a los gradientes de las cabezas.
- El pipeline DATA-77 ahora reentrena las ocho cabezas después de la adaptación de memoria, recalibra umbrales sólo con calibration y vuelve a evaluar en test.
- El artefacto de recuperación se valida contra la identidad del codificador, independientemente de si el checkpoint también contiene cabezas compatibles.
- CI exige el estado `retrained-on-memory-adapted-encoder` y compatibilidad de las cabezas antes de aceptar el informe.
- Se añadieron regresiones para verificar que el reentrenamiento restaura predicción en las ocho tareas sin cambiar la identidad del codificador, y que el artefacto de recuperación sigue siendo cargable.

Esta corrección cierra la incompatibilidad estructural, no garantiza mejora de las métricas. El nuevo ciclo completo debe demostrar sus resultados tras el reentrenamiento. La validación de esta quinta tanda está en curso; no se declara aún aprobada.

No se habilita producción: los datos siguen teniendo etiquetas débiles, sin gold humano independiente. Tampoco se incorporan corpus externos ni se modifica DATA-30/RUNTIME-30.


## Sexta tanda: diagnóstico del gate de publicación DATA-77 y trazabilidad de pesos

La primera ejecución posterior al refit completó el entrenamiento de las ocho cabezas, la adaptación BPTT del encoder de memoria, el refit de cabezas sobre el encoder adaptado, la calibración y la evaluación de test. Sin embargo, el job terminó en fallo en el paso final de validación del informe agregado, por lo que el resultado no se considera una ejecución publicada ni una aprobación del pipeline.

Datos que sí aparecen en los logs del job fallido (solo diagnóstico de ingeniería; etiquetas débiles):
- 1.940 escritos de proyecto, 7.304 ejemplos train, 3.352 calibration y 18.296 test; 0 ejemplos externos.
- El recuperador procesó 298 consultas train, 126 calibration y 789 test; 101 consultas train respondibles y 596 pares/estados supervisados para la actualización del encoder.
- La adaptación recurrente terminó y las ocho cabezas se reentrenaron sobre el encoder adaptado: headsCompatible=true, 7.304 ejemplos, 2 épocas.
- En recuperación, test mostró balanced accuracy 0,5694, answerableTop1Accuracy 0,8785, MRR 0,9393 y no-answer recall 0,9309; la calibración elevó la abstención, con answerable recall 0,2564. Estos valores son métricas de concordancia con weak labels y no prueban comprensión semántica.
- La evaluación por tareas mantuvo déficits severos: memoria recall positivo 0; coherencia 0,0118; temporal 0,0703; causal 0,1130. Referencia obtuvo 0,5978, pero tampoco es gold humano.

El fallo ocurrió en el guard final de contrato del informe (DATA-77-only training report failed provenance, split, continuity-eligibility, or optimizer-telemetry checks), no en type-check, build ni suite de Área 3 (3.089/3.089 en ese job). La condición exacta que falló no quedó identificada por el mensaje genérico. La inspección del motor confirmó que su informe interno ya expande el exponente efectivo para las ocho tareas; por tanto, no sería correcto atribuir el fallo únicamente a ese mapa.

Como endurecimiento de trazabilidad, el serializador del trainer se modificó para expandir explícitamente el exponente efectivo global o específico en cada tarea al construir classLossWeighting.exponentByTask. Este cambio es defensivo y no demuestra que fuera la causa del fallo: el próximo entrenamiento debe verificarlo. No cambia pesos, optimizador, muestreo, selección ni métricas. La ejecución del último SHA fue cancelada y no sustituye al run fallido anterior.

No se publica checkpoint de producción. El PR sigue draft y sin merge; no se modifica 1/ ni 2/, no se incorporan corpus externos y no se presenta ninguna fixture sintética como evidencia humana.


## Séptima tanda: resultados reales del ciclo DATA-77 con refit de las ocho cabezas

La ejecución DATA-77 del commit 1b1dac4378b53146d8c83bf1ec6aaa85e40ac05b terminó SUCCESS (run 50277708386) y publicó el informe agregado. Área 3 también terminó SUCCESS (3.089/3.089 pruebas). La integración Área 2–3 terminó SUCCESS; la integración transversal seguía en curso en la última comprobación. El resultado corresponde al commit de código del trainer; los commits posteriores de documentación no alteraron el código de esa ejecución.

Cobertura y procedencia:
- 1.940 escritos originales del proyecto; 7.304 train, 3.352 calibration y 18.296 test; cero ejemplos externos.
- 30/30 idiomas y 97/97 tags de variante presentes en train, calibration y test. Esta cobertura describe distribución, no competencia demostrada.
- Las ocho cabezas se reentrenaron después de la adaptación recurrente: 7.304 ejemplos, dos épocas, encoder version 0.7.0@ab185e2ac894260b y headsCompatible=true.
- El artefacto y el informe mantienen goldEvaluation=false y productionEligible=false.

Comparación pareada de clasificación, mismo test y mismo candidato inicial antes/después de adaptar memoria y reentrenar cabezas (métricas sobre etiquetas débiles):

| Tarea | F1 positivo antes | F1 positivo después | Recall positivo después |
|---|---:|---:|---:|
| character | 0,0658 | 0,0719 | 0,0735 |
| memory | 0,0000 | 0,0000 | 0,0000 |
| event | 0,0606 | 0,0496 | 0,0380 |
| dialogue | 0,2263 | 0,2594 | 0,6917 |
| reference | 0,4698 | 0,4617 | 0,5978 |
| temporal | 0,0989 | 0,0952 | 0,0703 |
| causal | 0,1129 | 0,1413 | 0,1130 |
| coherence | 0,0206 | 0,0195 | 0,0118 |

La adaptación no mejoró de forma general las ocho tareas. Diálogo elevó recall a costa de balanced accuracy ligeramente inferior y precisión baja; causalidad elevó precisión/F1 pero perdió recall. Evento, referencia, temporalidad y coherencia retrocedieron en F1. Memoria siguió sin detectar positivos. Ninguna tarea tiene validación gold humana independiente.

Recuperación de memoria, antes/después de BPTT en el mismo test de 789 consultas:
- NLL: 1,9482 → 0,7817.
- Exactitud de consulta: 0,4512 → 0,3726.
- Balanced accuracy: 0,4840 → 0,5694.
- Recall de consultas respondibles: 0,4892 → 0,2080.
- Top-1 respondible: 0,8985 → 0,8785; MRR: 0,9493 → 0,9393.
- Recall de no-respuesta: 0,4787 → 0,9309.

Interpretación: la adaptación separó mejor las consultas no respondibles según la etiqueta débil, pero se volvió mucho más abstencionista y perdió gran parte de las consultas respondibles. La caída de NLL y la subida de balanced accuracy no bastan para llamarlo mejora global de recuperación.

## Octava tanda: ablación de umbrales de abstención (implementada; pendiente de CI y entrenamiento)

La inspección del selector encontró que el umbral de no-respuesta se optimizaba con la media de F2 positivo y F1 negativo. Dado el intercambio observado entre recall respondible y recall de no-respuesta, se añadió una ablación diagnóstica de tres objetivos de umbral calculados exclusivamente con calibration: F2 positivo/F1 negativo (actual), balanced accuracy y macro-F1. Cada umbral se informa con métricas de calibration y test; testUsedForSelection=false y diagnosticOnly=true. El umbral de producción experimental no cambia en esta tanda: la ablación no elige una alternativa a partir del test.

La prueba de contrato comprueba que los tres umbrales son finitos, que se evalúan sobre las mismas consultas y que test no interviene en selección. El nuevo entrenamiento debe indicar si el objetivo actual produce abstención excesiva y si una alternativa elegida solo con calibration conserva mejor el equilibrio en test. No se interpretará ningún resultado de esta ablación como gold humano.
