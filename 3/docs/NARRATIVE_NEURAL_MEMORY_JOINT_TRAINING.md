# COMPRENSIÓN-30 — entrenamiento conjunto de recuperación y memoria recurrente

## Objetivo

La cabeza bilineal de recuperación recibe estados ocultos producidos por el RNN. Antes de este cambio, la cabeza aprendía sus pesos, pero su pérdida no podía actualizar el encoder. Esta implementación conecta explícitamente la pérdida de recuperación con los pesos de entrada, recurrentes, sesgos y compuertas de persistencia del Elman-RNN.

## Flujo implementado

1. `NarrativeMemoryRetrievalEngine.differentiateTrainingGroup()` calcula la entropía cruzada y sus gradientes exactos respecto a `queryState` y cada `factState`.
2. `trainNarrativeMemoryEncoderFromRetrieval()` valida que cada grupo pertenezca a `train`, que use el checkpoint actual y que tenga adjudicación humana cuando el origen es `project-original`.
3. El adaptador registra una huella SHA-256 de la secuencia fuente exacta: IDs, textos, índices, etiquetas/evidencias de candidatos, contexto, pregunta, idioma/variante y continuidad. El llamador aporta esa secuencia ordenada para BPTT; el orquestador recalcula la huella y rechaza cualquier diferencia antes de actualizar pesos. También valida IDs de hechos, índices temporales y correspondencia con los candidatos etiquetados.
4. Para `prefix-state`, el gradiente del hecho se aplica al estado al final de su fragmento.
5. Para `transition-delta`, como el estado candidato es `(after-before)/2`, el gradiente se divide por dos: positivo en el estado posterior y negativo en el anterior. El estado inicial cero es constante y no recibe actualización.
6. `NarrativeNeuralSequenceEngine.applyTrainingStateGradients()` reconstruye el flujo con los mismos tokens de idioma/variante, conserva la cinta de activaciones y ejecuta BPTT inverso a través de todos los tokens del flujo, dentro del horizonte BPTT configurado en el checkpoint.
7. Los gradientes de todas las secuencias se acumulan, se promedian por pregunta (no por cantidad de estados candidatos, que puede variar entre preguntas), se recortan conjuntamente por norma L2 y actualizan los pesos del encoder. El ajuste devuelve un nuevo checkpoint y un informe auditable.

La norma de clipping se calcula sobre el gradiente medio del lote, no sobre la suma sin normalizar. Así, repetir una misma consulta o dividir/acumular un lote equivalente no cambia la magnitud efectiva de la actualización ni activa clipping solo por aumentar el tamaño del lote. Una prueba de regresión compara un ejemplo frente a ocho copias idénticas bajo clipping activo.

## Barreras contra contaminación

- Solo se admiten grupos `split=train`; calibración y test se rechazan antes de derivar gradientes.
- El grupo, la cabeza y el encoder deben declarar el mismo `encoderModelVersion`.
- El entrenamiento real exige `origin=project-original` y `annotation.status=human-adjudicated`; fixtures sintéticos solo se permiten con `allowSyntheticTestData=true` en pruebas.
- Se conserva el orden causal de los fragmentos y se exige que la pregunta sea el último segmento.
- Cada candidato etiquetado debe corresponder a un fragmento fuente único con el mismo `factId`, evidencia, etiqueta y `sequenceIndex`.
- La secuencia reconstruida debe coincidir byte por byte (tras la serialización canónica) con la huella SHA-256 producida por el adaptador; no se puede aplicar el gradiente a texto alternativo.
- No se permite truncar silenciosamente la cinta: si el flujo excede el horizonte BPTT del checkpoint, se rechaza el ejemplo.
- Hay límite agregado de operaciones, límite de tamaño del lote y clipping global.
- Los pesos se actualizan en un nuevo artefacto inmutable; el checkpoint anterior no se muta.

## Invalidación de la cabeza

Después de cualquier actualización del encoder cambia `memoryModelVersion`. La cabeza bilineal anterior queda deliberadamente obsoleta y no puede usarse con los estados nuevos. Es obligatorio volver a codificar los grupos de train/calibration/test con el nuevo encoder, entrenar otra cabeza de recuperación y recalibrarla usando exclusivamente el split calibration. No se deben reutilizar los vectores antiguos ni recalibrar con test.

## Límites y evaluación necesaria

Esta implementación hace que la pérdida de recuperación pueda cambiar realmente los pesos recurrentes. No demuestra por sí sola que la comprensión narrativa haya mejorado. Los tests sintéticos comprueban que la ruta de gradiente actualiza los pesos, que ambos tipos de representación se propagan correctamente y que las particiones protegidas se rechazan.

Antes de considerar una mejora real se necesita un conjunto autorizado de preguntas-eventos adjudicadas por humanos, evaluación independiente por obra y por idioma/variante, comparación con el encoder anterior bajo las mismas condiciones y medición de las ocho capacidades. Los textos sintéticos no son datos gold ni pueden convertirse en entrenamiento de producción. La adquisición humana de idiomas/variantes sigue dependiendo de sus paquetes originales revisados.


## Invalidación de cabezas multitarea tras ajuste del encoder

El encoder secuencial también contiene ocho cabezas de clasificación (personaje, memoria, acontecimiento, diálogo, referencia, temporalidad, causalidad y coherencia). Un paso de BPTT impulsado por recuperación modifica su espacio oculto y, por tanto, invalida las ocho cabezas aunque sus matrices sigan presentes en el artefacto.

El checkpoint ajustado ahora declara `headCompatibility: "requires-retraining"`. Mientras permanezca ese estado, `predictFromMemoryState` se abstiene en las ocho tareas en lugar de emitir predicciones con cabezas obsoletas. El informe de entrenamiento conjunto marca explícitamente `multitaskHeadsInvalidated: true`.

La cabeza de recuperación anterior también se invalida por `encoderModelVersion`. Para volver a servir predicciones hay que volver a entrenar las ocho cabezas con etiquetas autorizadas sobre el nuevo encoder y entrenar/calibrar la cabeza de recuperación con vectores recodificados. La conservación física de matrices antiguas es solo compatibilidad del formato; no significa que estén habilitadas.


## Comprobación numérica de BPTT

La prueba de integración compara por diferencias finitas centrales la derivada de la pérdida media de recuperación respecto a un sesgo recurrente con la actualización producida por el optimizador. La prueba incluye lotes con distinto número de candidatos por pregunta, para detectar normalizaciones erróneas por cantidad de estados supervisados. Se ejecuta para `prefix-state` y `transition-delta`. También verifica que las ocho cabezas multitarea quedan en abstención, que no se pueden calibrar mientras estén obsoletas y que el selector de checkpoints no las recomienda.


## Integridad de la secuencia fuente

El grupo de recuperación incorpora `sourceSequenceHash`, calculado por `hashNarrativeMemorySourceSequence()`. La huella vincula los estados de recuperación a los textos e IDs originales que los generaron, incluida la pregunta posterior y las etiquetas de los candidatos. El orquestador de BPTT exige la huella y la vuelve a calcular a partir de la secuencia aportada. Si cambia un texto, ID, índice, etiqueta, evidencia, idioma, variante, continuidad o pregunta, se rechaza la actualización. Los grupos históricos sin huella pueden seguir sirviendo para recuperación heredada, pero no pueden alimentar el nuevo entrenamiento conjunto.


## Reconstrucción de las ocho cabezas multitarea

La actualización por BPTT cambia el espacio recurrente y marca `headCompatibility: "requires-retraining"`. Ya existe el método `retrainInvalidatedTaskHeads()` para completar la fase siguiente:

1. Solo acepta ejemplos con `split=train`; las filas de `calibration` o `test` se rechazan.
2. Requiere que estén presentes las ocho tareas y las mismas dos clases de cada cabeza previa. No cambia la ontología de etiquetas.
3. Reconstruye una sola secuencia recurrente por obra/edición/idioma/variante/continuidad, en orden de capítulos y spans; los ejemplos que comparten span reutilizan el mismo estado final.
4. Codifica cada fragmento con el encoder actualizado y mantiene congelados sus pesos durante esta fase.
5. Reentrena cada cabeza con entropía cruzada ponderada por clase y clipping L2 por cabeza. Se rechaza el resultado si la pérdida train no disminuye.
6. Actualiza la cobertura por tarea/idioma/variante y añade las obras usadas al registro de entrenamiento para bloquear su entrada posterior en calibration/test.
7. El artefacto pasa a `headCompatibility: "requires-calibration"`. No puede servir predicciones ni ser seleccionado como checkpoint activo hasta ejecutar `calibrateDecisionThresholds()` únicamente con el split `calibration`.

Los fixtures sintéticos requieren el opt-in `allowSyntheticTestData=true` y solo se usan en pruebas. No se aceptan como datos reales ni como gold humano. Los datos originales admitidos mantienen sus controles de procedencia y, cuando son externos, la revisión de derechos del paquete.

## Separación de identidades del encoder y del checkpoint

`encoderModelVersion` identifica únicamente arquitectura recurrente, tokenización/condicionamiento y pesos del RNN. La cabeza de recuperación se vincula a esta identidad porque solo depende de los vectores que genera el encoder. Reentrenar o calibrar las ocho cabezas no cambia los vectores recurrentes, por lo que no invalida la cabeza de recuperación.

`memoryModelVersion` conserva la identidad exacta del checkpoint completo, incluyendo cabezas y umbrales de calibración. Los estados persistentes se vinculan a esta versión estricta y deben reconstruirse si cambian las cabezas o la calibración. Esto evita mezclar estados y predictores de artefactos distintos.

## Secuencia operativa resultante

`train retrieval groups → differentiate retrieval loss → BPTT encoder → re-encode retrieval splits → retrain retrieval head → retrainInvalidatedTaskHeads(train) → calibrateDecisionThresholds(calibration) → evaluate(test)`

Cada paso debe producir artefactos inmutables versionados. La evaluación test queda al final y nunca produce gradientes ni ajusta umbrales. La integración automatizada cubre contratos y pruebas de software; no sustituye una comparación de comprensión con preguntas/eventos originales adjudicados por personas.


## Aislamiento persistente de calibración y test para las ocho tareas

La calibración de las ocho cabezas registra `decisionCalibrationWorkHashes` en el artefacto. El conjunto es inmutable después de registrarse: una segunda calibración solo puede reutilizar exactamente las mismas obras. `evaluate(..., "calibration")` verifica pertenencia al conjunto registrado y `evaluate(..., "test")` rechaza cualquier obra que aparezca en él, además de bloquear la intersección con train.

Cuando BPTT modifica el encoder, se eliminan los umbrales y hashes de calibración anteriores junto con las cabezas obsoletas. Tras reentrenar las cabezas también se eliminan; solo una nueva calibración puede volver a habilitar predicciones. Los artefactos históricos que contienen umbrales pero no conservan el conjunto de obras se cargan con esos umbrales descartados y `headCompatibility: "requires-calibration"`, de modo que no se confía en una calibración cuyo aislamiento ya no puede probarse.

La prueba de regresión intenta evaluar en test las mismas obras usadas para calibrar y confirma el rechazo. También comprueba que una calibración no puede cambiar silenciosamente su conjunto de obras.


## Reconstrucción automatizada de la cabeza de recuperación

`rebuildNarrativeMemoryRetrievalAfterEncoderUpdate()` automatiza la renovación de recuperación posterior a BPTT. Recibe solicitudes fuente, no vectores antiguos, para las tres particiones:

- `train`: se vuelven a codificar todas las consultas con el `encoderModelVersion` actualizado y se entrena una cabeza nueva.
- `calibration`: se vuelve a codificar de forma independiente y solo ajusta la temperatura de la cabeza nueva.
- `test`: se codifica por último y se evalúa una única vez, sin gradientes ni ajuste de parámetros.

El orquestador exige etiquetas de partición correctas, IDs de consulta únicos entre las tres listas y huellas de fuente recién calculadas. La propia cabeza valida que las identidades de obra sean disjuntas entre train/calibration/test. Devuelve el artefacto de recuperación, la versión exacta del encoder, el recuento de consultas, la temperatura calibrada y las métricas del test. No expone los vectores antiguos ni permite reutilizarlos.


## Versiones de identidad y hashes resistentes a colisiones

El encoder secuencial se versionó a **0.15.0 / arquitectura v12**. Los hashes de obras que protegen train/calibration/test para las ocho cabezas usan SHA-256 de 256 bits y conservan identidad local solo como `sourceId + workId`; no se usa `workId` aislado porque puede ser local a un catálogo. Los artefactos con el formato anterior se rechazan por versión; sus hashes antiguos no se reinterpretan como SHA-256.

La cabeza de recuperación pasa a **0.8.0**. Cada grupo conserva siempre el alias SHA-256 de `sourceId + workId` y agrega el alias SHA-256 de `canonicalWorkId` cuando existe. Ambos alias se incorporan a los manifiestos de train/calibration/test. Así, un registro con ID canónico y otro sin él siguen colisionando en el alias local si comparten fuente/obra; cuando la edición/catálogo local también cambia, todos los manifiestos deben proporcionar el mismo canonicalWorkId revisado. No se infiere equivalencia entre IDs diferentes por texto o similitud.

La reconstrucción `rebuildNarrativeMemoryRetrievalAfterEncoderUpdate()` preevalúa IDs de consulta y ambos alias de obra para las tres particiones antes de codificar cualquier dato. Además, no codifica la partición test hasta que la cabeza ha sido entrenada en train y calibrada en calibration. Este orden evita incluso incorporar accidentalmente datos de test al paso de preparación antes de congelar el resto del pipeline.


## Ciclo post-BPTT de extremo a extremo

`completeNarrativeNeuralPostEncoderUpdate()` ensambla las tres etapas del encoder actualizado con la reconstrucción de recuperación, y aplica una barrera común a las seis particiones:

1. Preevalúa los conjuntos de ejemplos de las ocho cabezas y las tres solicitudes de recuperación. Comprueba IDs únicos, splits declarados, cobertura de las ocho tareas y hashes de obra.
2. Registra aliases globales de obra entre ambos subsistemas: `workId`, `sourceId + workId` y, para recuperación cuando exista, `canonicalWorkId`. No permite que una obra aparezca en particiones distintas aunque la fuga cruce de las ocho cabezas al subsistema retrieval.
3. Reentrena las ocho cabezas usando solo task-head train y congela los pesos recurrentes.
4. Calibra las ocho cabezas usando solo task-head calibration; exige ambas clases en las ocho tareas y deja registrados los hashes de obras.
5. Reconstruye la cabeza de recuperación usando retrieval train y luego retrieval calibration. El helper no codifica la partición test hasta congelar ambos pasos.
6. Evalúa retrieval test y, al final, task-head test. Ninguna evaluación modifica parámetros ni umbrales.

Devuelve el encoder con las ocho cabezas calibradas, la cabeza de recuperación compatible con su `encoderModelVersion`, métricas de test separadas y trazabilidad del entrenamiento. Si cualquier alias de obra se cruza entre modalidades o particiones, la operación aborta antes del primer ajuste. La función no crea datos ni elude los requisitos de procedencia: los fixtures sintéticos siguen siendo exclusivos de pruebas.


## Canonicalización de obra en las ocho cabezas multitarea (v0.13.0)

`NarrativeNeuralProvenance` incorpora `canonicalWorkId` opcional y revisado. Las obras del encoder secuencial se registran mediante SHA-256 de `workId`, `sourceId + workId` y, cuando existe, `canonicalWorkId`. Los mismos aliases se guardan para task-head calibration y se bloquean contra test. Esto cierra el caso de una traducción/edición en otro catálogo con distinto ID local cuando ambas particiones declaran el canonical ID; también cierra omisiones mixtas si el par fuente/obra sigue siendo el mismo.

El ciclo `completeNarrativeNeuralPostEncoderUpdate()` incorpora esos aliases de procedencia al preflight cruzado de las ocho tareas y retrieval, antes de cualquier actualización. Los artefactos secuenciales 0.12.0 se rechazan porque sus ledgers no incluían los aliases canónicos.


## Motor neuronal MLP de referencia (v0.4.0)

El motor no secuencial `NarrativeNeuralEngine` comparte el contrato `NarrativeNeuralProvenance`. También fue alineado con el mismo aislamiento: sus artefactos v0.4.0 almacenan SHA-256 de `sourceId + workId` y, cuando existe, `canonicalWorkId`. Un `workId` aislado no se considera global porque puede repetirse legítimamente entre catálogos. La evaluación rechaza los aliases que aparezcan en entrenamiento y conserva la separación de obras.

Su arquitectura pasa a `unicode-ordered-ngram-mlp-multitask-sha256-source-scoped-canonical-work-isolation-v4`; los artefactos v0.3.0 anteriores se rechazan porque incluían un alias local sin namespace que podía producir falsos positivos de fuga. Se añadieron regresiones para IDs locales coincidentes en fuentes distintas, canonical IDs compartidos y metadatos no canónicos.


## Puerta obligatoria de adjudicación humana para las ocho tareas

El contrato `NarrativeNeuralExample` incorpora metadatos opcionales `annotation` con estados `human-adjudicated`, `weak-label` y `synthetic-fixture`. La opción opcional existe para que los pipelines heredados puedan representar datos débiles sin afirmarlos como gold; no basta para usarlos en el ciclo post-BPTT.

Las etapas `retrainInvalidatedTaskHeads()`, `calibrateDecisionThresholds()` y `evaluate()` aplican reglas distintas por origen:

- Para `project-original` y `external-corpus`, train, calibration y test requieren `annotation.status="human-adjudicated"`, al menos dos referencias de revisores independientes (sin duplicados) y un `adjudicationId` no vacío. Los ejemplos externos también pasan la revisión de derechos/paquete.
- Para `synthetic-test`, el reentrenamiento y la calibración solo aceptan datos cuando el llamador opta explícitamente por `allowSyntheticTestData=true` y marca `annotation.status="synthetic-fixture"`. Los fixtures no pueden incluir referencias de revisores ni `adjudicationId`; de ese modo no pueden presentarse como evidencia humana.
- Las etiquetas `weak-label` no se aceptan para reentrenar/calibrar/evaluar las ocho cabezas del ciclo. Pueden seguir existiendo en otros pipelines de desarrollo, pero no cuentan como gold.

`completeNarrativeNeuralPostEncoderUpdate()` prevalida los seis conjuntos (task-head train/calibration/test y retrieval train/calibration/test), incluidos splits/finalidades, IDs, aliases de obra y adjudicación, antes del primer paso de optimización. Los métodos de retraining, calibration y evaluación vuelven a validar la misma condición en sus fronteras públicas.

El repositorio contiene textos semilla asistidos con titularidad/revisión lingüística humana pendiente y prompts originales de elicitación que todavía no contienen respuestas humanas. Ninguno de esos materiales se puede elevar a gold por este código. Los fixtures de pruebas solo verifican las barreras. Hasta recibir anotaciones humanas originales con consentimiento/procedencia y adjudicación documentada, el ciclo real permanece bloqueado deliberadamente.


## Ledger de adjudicación del reentrenamiento

El checkpoint y el informe de `retrainInvalidatedTaskHeads()` guardan la política `two-independent-reviewers-v1`, el número de ejemplos human-adjudicated, el número de fixtures sintéticos y un SHA-256 de compromiso del ledger de anotaciones. El artefacto no serializa referencias de revisores ni IDs individuales de adjudicación; conserva solo el digest para correlación con el ledger privado de origen. Ese digest es una huella de integridad, no un mecanismo de anonimización.

Un lote de reentrenamiento no puede mezclar fixtures sintéticos con ejemplos originales adjudicados. Los metadatos de checkpoints que declaren simultáneamente ejemplos humanos y fixtures se rechazan. Para fixtures se persiste cero ejemplos adjudicados y para una ejecución real se exige que todos los ejemplos estén adjudicados.

## Diagnóstico de etiquetas débiles externas (sin promoción a gold)

El pipeline de paquetes externos puede entrenar con anotaciones de fuente verificadas como auxiliares, pero sus particiones calibration y test no se pueden pasar por la evaluación human-gold. NarrativeNeuralSequenceEngine.evaluateWeakLabels() ofrece un diagnóstico separado que exige origen external-corpus, derechos revisados y annotationProvenance.status débil/de fuente.

El informe marca explícitamente labelQuality: weak-label y productionEligible: false. Compara predicciones con las etiquetas suministradas por la fuente, desglosa resultados por tarea y pareja idioma/variante y enumera sus limitaciones. No actualiza pesos, no ajusta umbrales y no convierte esas etiquetas en adjudicación humana. El pipeline declara thresholdCalibration: not-performed-weak-labels-are-not-human-gold; por tanto, la salida no debe describirse como calibración probabilística ni como validación de comprensión.

La calibración de umbrales y la evaluación gold permanecen reservadas a datos con anotación humana adjudicada, dos revisores independientes y un identificador de adjudicación verificable. Las métricas weak-label son evidencia auxiliar de acuerdo con la fuente, no una medida de verdad narrativa. La partición externa mantiene obras completas disjuntas y estratifica por el par idioma/variante solo cuando existen varias obras para ese par; nunca usa texto ni etiquetas para asignar. Los pares no representados en entrenamiento y las cabezas sin soporte local cuentan como abstenciones en los diagnósticos, con cobertura reportada por separado.


## Invariancia de clipping en el reentrenamiento de las ocho cabezas

El reentrenamiento de cada cabeza optimiza una pérdida media por tarea. El clipping global de esa cabeza debe aplicarse a la norma del gradiente medio, no a la suma de gradientes antes de dividir por el número de ejemplos. La implementación normaliza la norma por el tamaño del subconjunto de la tarea antes de decidir el clipping; la actualización conserva el mismo promedio.

La regresión de software compara el reentrenamiento con el lote original y con una duplicación exacta de sus ejemplos (IDs de fixture distintos, misma señal y procedencia). Con clipping activo, las ocho matrices y sesgos deben coincidir dentro de tolerancia numérica. Los fixtures sintéticos solo prueban invariancia matemática del optimizador: no son datos de entrenamiento ni evaluación narrativa.

Esta corrección no acredita mejora de comprensión, no modifica las anotaciones, no habilita datos no adjudicados y no altera calibración/test.


## Ampliación explícita del horizonte completo de BPTT

El ajuste retrieval→RNN acepta ahora `bpttTokens` como override explícito para una actualización. Por defecto conserva el horizonte del checkpoint; una ampliación solo se admite entre el horizonte actual y 2.048 tokens. No existe truncamiento por ventanas ni detach del estado: se conserva la cinta de activaciones completa y la retropropagación atraviesa todos los tokens de la secuencia.

El nuevo horizonte queda persistido en `artifact.bpttTokens`, `training.bpttTokens` y en el informe de la actualización. Como el horizonte forma parte de `encoderModelVersion`, el checkpoint resultante recibe una identidad distinta y obliga a recodificar los vectores de recuperación. Se mantienen el límite agregado de operaciones, la separación por obra, el hash de secuencia y las barreras de train/adjudicación.

La regresión usa un fixture sintético únicamente para contrato de software: confirma que la secuencia larga falla sin override, que un valor fuera del límite falla, y que la ampliación explícita produce un checkpoint con horizonte coherente y BPTT completo. No constituye entrenamiento ni evaluación narrativa.


La configuración del orquestador `trainNarrativeMemoryEncoderFromRetrieval()` expone el mismo override `bpttTokens` y lo transmite al motor. Así, el caller de alto nivel puede solicitar una ampliación explícita sin invocar una API interna ni perder la persistencia del horizonte en el checkpoint.
