# Persistencia neuronal privada de COMPRENSIÓN-30

## Diseño

La implementación está integrada en el workflow `comprension30-neural-training.yml` y se valida en la suite completa del Área 3.

El modelo secuencial de ocho cabezas se guarda como un paquete cifrado con AES-256-GCM. El paquete incluye el artefacto de clasificación, los artefactos de memoria/recuperación disponibles y metadatos de versión, huella del modelo, configuración, procedencia del conjunto, commit y puntuación de calibración. El índice conserva hasta cinco versiones para permitir fallback cuando una versión nueva está dañada. Tras escribir atómicamente el índice actualizado, elimina archivos fuera de esas cinco versiones; si el índice previo está dañado, conserva los archivos existentes.

La clave nunca se almacena en el repositorio ni en los artefactos. **El repositorio es público. El workflow separa ahora entrenamiento efímero y persistencia:** las ejecuciones públicas pueden entrenar en el runner, pero no reciben `COMPRENSION30_CHECKPOINT_KEY`, no restauran ni publican checkpoints y solo publican el informe agregado. Los pesos en claro y los artefactos de memoria se escriben en un directorio temporal externo al repositorio con permisos privados y se eliminan al finalizar. La persistencia solo se activa cuando la API confirma `private: true` y existe una clave válida. No se considera suficiente cifrar un artefacto que cualquier lector del repositorio público pueda descargar: el cifrado protege la confidencialidad del contenido, pero no la privacidad de acceso al archivo ni sus metadatos.

## Activación

1. Cambiar el repositorio a **Private**.
2. Generar una clave aleatoria de 32 bytes, por ejemplo con `openssl rand -hex 32`.
3. Guardarla en GitHub como secreto de repositorio `COMPRENSION30_CHECKPOINT_KEY`.
4. No escribirla en archivos, commits, logs, variables públicas ni mensajes de CI.
5. Ejecutar el workflow `comprension30-neural-training.yml`.

Si el repositorio sigue siendo público o falta el secreto, el workflow puede ejecutar un ciclo de entrenamiento efímero desde pesos iniciales, calibrar y evaluar DATA-77, y publicar únicamente métricas agregadas. No restaura ni guarda pesos, no puede continuar el aprendizaje desde otra ejecución y debe informar `weightsPersisted=false`. En un repositorio público el paso que consulta la privacidad no recibe la clave; los pasos de entrenamiento/verificación solo reciben la clave si la persistencia privada quedó habilitada.

## Ciclo de cada ejecución

1. Si la persistencia privada está habilitada, buscar entre las últimas 100 ejecuciones exitosas el artefacto cifrado anterior no expirado.
2. Descargar únicamente el archivo cifrado. Si la ejecución es efímera, omitir por completo restauración y publicación de pesos.
3. Verificar su clave, hash SHA-256, autenticidad GCM, formato y compatibilidad de arquitectura.
4. Continuar el entrenamiento de las ocho cabezas desde los pesos previos si dimensiones y etiquetas coinciden.
5. Calibrar y comparar el candidato con el checkpoint anterior usando exclusivamente calibration.
6. Retener el checkpoint previo si el candidato empeora el objetivo de calibración.
7. Cifrar y publicar la nueva versión; mantener las versiones anteriores para fallback.
8. Eliminar el directorio temporal con pesos en claro al finalizar.

La partición test no participa en la selección ni en la decisión de rollback.

## Límites actuales

- Los artefactos de GitHub Actions tienen una retención configurada de 90 días en este workflow; no constituyen almacenamiento permanente. Una ejecución posterior restaura la versión cifrada más reciente que siga disponible.
- El guard consulta la visibilidad real en cada ejecución. En repositorios públicos solo permite entrenamiento efímero; no pasa secretos a los pasos posteriores ni restaura/publica checkpoints. En repositorios privados, la persistencia sigue requiriendo `COMPRENSION30_CHECKPOINT_KEY`.
- Para retención duradera más allá del límite de Actions debe implementarse un backend privado de objetos (por ejemplo, almacenamiento S3-compatible o Supabase Storage) con autenticación de servidor; esa integración no está configurada ni verificada todavía.
- El runner de GitHub es efímero. La persistencia entre ejecuciones depende de que el secreto esté configurado y de que el artefacto cifrado no haya expirado.
- La adaptación del recuperador de memoria se vuelve a entrenar desde el encoder de clasificación en cada ciclo; los artefactos de memoria sí se incluyen en el paquete cifrado, pero esta primera integración de warm-start continúa específicamente el modelo de clasificación de ocho cabezas.
- Los pesos no son elegibles para producción por el hecho de persistir. La supervisión DATA-77 continúa siendo débil y la evaluación gold independiente sigue siendo falsa.
- Si la clave cambia o se pierde, los checkpoints anteriores no se pueden recuperar. No se debe rotar la clave sin descifrar y volver a cifrar las versiones conservadas.

## Verificación

La suite incorpora pruebas de cifrado/descifrado, rechazo de claves incorrectas, detección de manipulación, fallback a una versión anterior, aislamiento del repositorio y continuación de BPTT desde un artefacto anterior.


## Experimento de ponderación de clases — 2026-12-18

El informe DATA-77 de la ejecución #5210 mostró recall positivo extremadamente bajo en varias cabezas pese a la exactitud global elevada. La configuración de entrenamiento usaba exponente global 0.5, mientras que el motor declara 0.85 como valor global predeterminado. El PR prueba 0.85 de forma global, mantiene desactivados los overrides por tarea que habían reducido F1 balanceado y exactitud balanceada, y conserva la selección de contexto exclusivamente en calibration. El test se usa después solo para evaluación diagnóstica; no selecciona el exponente. La comparación se hará contra el informe #5210 con los mismos datos y particiones. Ninguna métrica de etiquetas débiles se considera gold humano. El informe registra baseline 0.5, experimento 0.85, selección en calibration y `testUsedForSelection=false`; la descripción de ponderación refleja el exponente realmente aplicado.


### Resultado de la comparación 0.5 vs 0.85

La ejecución #5215 completó el experimento 0.85 sobre DATA-77. En calibration, F2 positivo macro subió de 0.1998 a 0.2336 y recall positivo macro de 0.2211 a 0.2689, pero exactitud balanceada macro bajó de 0.5492 a 0.5469 y F1 balanceado macro de 0.5396 a 0.5359. El test diagnóstico también mostró una caída de exactitud balanceada macro (0.5176 a 0.5109) y F1 macro (0.5034 a 0.4924), aunque el recall positivo aumentó de 0.1763 a 0.1923. En recuperación de memoria aumentó el recall de consultas respondibles (0.2080 a 0.6173), pero cayó el recall de abstención (0.9309 a 0.5798) y el MRR (0.9393 a 0.7454). La ganancia de recall no compensó la regresión de los resguardos de calibración; por ello se rechaza 0.85 y se restaura 0.5. El workflow siguiente valida que el exponente seleccionado vuelva a 0.5 y que la decisión quede registrada como calibration-only. El test solo se registra como diagnóstico y no se usa para elegir el exponente. Todas estas cifras siguen siendo concordancia con etiquetas débiles, no gold humano.


## Ajuste de calibración de recuperación de memoria — 2026-12-18

La ejecución #5220 mostró una regresión de cobertura: el umbral de abstención elevó el recall de consultas sin respuesta en test a 0.9309, pero redujo el recall de consultas respondibles a 0.2080 (baseline: 0.4892). Se sustituye la maximización libre de la media F2/F1 por una selección exclusivamente en calibration que exige recall de consultas respondibles >= 0.5 y, dentro de los umbrales factibles, maximiza exactitud balanceada. Los empates favorecen recall respondible y luego recall de abstención. El test sigue siendo diagnóstico y nunca participa en la selección. La prueba de regresión exige el suelo de recall en calibración. La evidencia continúa siendo weak-label, no gold humano.


### Resultado del suelo de recall — ejecución #5222

El entrenamiento y la suite completa terminaron, pero la validación del informe falló porque el script proyectaba un subconjunto de los campos del módulo de memoria y omitía thresholdPolicy y minimumAnswerableRecall. La corrección del umbral sí se ejecutó: en calibration el recall respondible fue 0.9744 (baseline 1.0000) y el recall sin respuesta 0.1034 (baseline 0.0805). En test el recall respondible fue 0.8985 (baseline 0.9068), el recall sin respuesta 0.1383 (baseline 0.1330) y la exactitud balanceada 0.5184 (baseline 0.5199). La mejora de abstención fue marginal y la exactitud balanceada no mejoró; no se considera una mejora demostrada. Se corrige la proyección del informe antes de repetir la ejecución. La selección sigue siendo solo de calibration; test es diagnóstico y las etiquetas son débiles.


### Cabeza neuronal independiente de respondibilidad de consulta

Tras el umbral simple con suelo de recall, el test seguía mostrando una abstención demasiado débil (13,83 % de recall sin respuesta) y exactitud balanceada ligeramente inferior al baseline. La siguiente iteración incorpora una cabeza logística entrenable a nivel de consulta, ajustada solo con consultas train. Sus cuatro características son la mejor puntuación de candidato, la segunda mejor, el margen entre ambas y la media. La cabeza aprende la respondibilidad de la consulta; el umbral se calibra en calibration con el suelo de recall 0,5. La recuperación de candidatos conserva su ranking separado. El artefacto valida y persiste pesos, normalización, procedencia y versión de características. Test permanece diagnóstico. No se interpreta como gold ni como comprensión demostrada.


### Selección y rollback del codificador de memoria — ejecución #5229

La cabeza logística de consulta se entrenó con 298 consultas train-only (500 épocas; BCE final 0.60945). La calibración mostró exactitud balanceada 0.77011 para el candidato BPTT frente a 0.79885 para el baseline. El candidato no alcanzó la mejora mínima de 0.005 y fue rechazado usando solo calibration. El test, reservado para diagnóstico, mostró 0.71173 de exactitud balanceada para el candidato frente a 0.77887 para el baseline; estos valores no participaron en la decisión. El runtime conserva el codificador de ocho cabezas compatible y el nuevo head de respondibilidad entrenado solo con train; el artefacto registra pairScorer=sequence-memory-classifier y verifica que la puntuación reproduce la posterior de la cabeza original corregida por pesos de clase. La ejecución #5229 completó entrenamiento, validación de procedencia y publicación del informe. La ejecución #5230 repitió la suite completa y el entrenamiento, pasó la prueba de paridad entre el scorer del runtime y la posterior de memoria corregida por pesos de clase, y volvió a publicar el informe con éxito. No publicó checkpoint cifrado porque falta el secreto COMPRENSION30_CHECKPOINT_KEY. Los resultados son weak-label, no gold humano.


### Representación léxica residual entrenable — experimento #5232

El codificador conserva los rasgos Unicode hash/ngram deterministas y añade una tabla residual de 256 buckets por dimensión de entrada. La asignación de token a bucket es determinista y dependiente de la semilla del modelo. La tabla se inicializa a cero en checkpoints legacy, por lo que su carga conserva exactamente la representación anterior; el entrenamiento nuevo la actualiza mediante BPTT: dL/dx = W_input^T·delta. Los gradientes de todos los tokens que comparten bucket se acumulan antes del clipping L2 global y la actualización SGD. La tabla se incluye en el artefacto, en la identidad del modelo y en la inferencia; su forma y finitud se validan al recuperar checkpoints. El entrenamiento de clasificación registra cuántos buckets distintos recibieron actualizaciones. El adaptador de memoria reutiliza los residuos guardados al procesar sus secuencias.

La suite completa de pruebas de COMPRENSIÓN-30 pasó en #5232, incluyendo una nueva prueba de actualización real de residuos, round-trip del artefacto, igualdad de inferencia tras recuperación, continuación desde el artefacto y rechazo de dimensiones incompatibles. El entrenamiento DATA-77 de #5232 seguía en curso al redactar esta nota; no se atribuyen aún métricas de calidad al cambio. El presupuesto de cómputo se ajustó en el commit siguiente para incluir el coste adicional del gradiente léxico: por token, hiddenSize × (2 × tokenSize + hiddenSize).


Resultados de DATA-77 de #5232 (primer entrenamiento completo con residuales léxicos): el motor consumió 913 ejemplos por tarea, 2 épocas, loss final 0.489576 y exactitud train weak-label 0.88513. Estas métricas son in-sample y no prueban generalización. El experimento de recuperación conjunta entrenó 596 pares a partir de 298 consultas train (101 respondibles, 197 no respondibles), 8 épocas; la pérdida pasó de 0.69366 a 0.45492. El candidato obtuvo balanced accuracy de calibración 0.78161 frente a 0.78073 del baseline: la ganancia +0.000884 no alcanzó el mínimo exigido de +0.005 y se rechazó. En el test reservado el candidato obtuvo 0.72452 frente a 0.77673 del baseline; test no participó en selección. Se conservó el baseline y las cabezas clasificadoras compatibles. Etiquetas weak-label, no gold humano. Informe agregado de 95.078 bytes, expiración 2027-01-01. El checkpoint cifrado fue omitido por falta de COMPRENSION30_CHECKPOINT_KEY.


### Resultado verificable de embeddings en DATA-77 — ejecución #5235

El informe agregado confirma que los 256/256 buckets léxicos fueron actualizados y quedaron no nulos; los gradientes participaron en clipping global. Configuración seleccionada: tokenSize=24, hiddenSize=16, maxTokens=50, 2 épocas; el presupuesto corregido estimó 747.929.600 operaciones para el modelo y 1.495.859.200 para la selección de dos candidatos, por debajo del límite 1.500.000.000. Loss train=0.489617 y accuracy train weak-label=0.885131.

La evaluación por documento (2.287 ejemplos por tarea) expone la limitación central: accuracy agregada 0.786948, pero media de balanced accuracy por tarea 0.513990 y media de macro-F1 0.489679. Recall positivo: character 0.0735, memory 0.0000, event 0.0633, dialogue 0.6408, reference 0.6061, temporal 0.0735, causal 0.1739 y coherence 0.0118. Por tanto, la exactitud agregada está dominada por clases negativas y no demuestra comprensión. Memory no muestra señal positiva fiable; coherence y temporal tienen recall positivo extremadamente bajo. Las etiquetas son weak-label y las tasas no son gold humano.

El experimento de recuperación conjunta mantuvo la decisión de #5232: candidateCalibration balanced accuracy=0.781609 frente a baseline=0.780725 (+0.000884, inferior al margen de +0.005); en test candidate=0.721196 frente a baseline=0.780211. El test se mantuvo fuera de la selección y el baseline fue conservado. Esta ejecución no publicó checkpoint cifrado: falta configurar COMPRENSION30_CHECKPOINT_KEY.


### BPTT léxico en recuperación conjunta — ejecución #5239

La adaptación de recuperación actualiza ahora también la tabla de embeddings residuales, no sólo los pesos de entrada y recurrentes. Para cada token, el gradiente léxico se calcula como W_input^T·delta; los tokens que colisionan en el mismo bucket se acumulan y el gradiente residual se incluye en la norma L2 global antes de actualizar con encoderLearningRate. El adaptador guarda la tabla resultante en el artefacto y su fingerprint. La suite completa de #5239 pasó, incluyendo una prueba de que los residuos se modifican, serializan y recuperan. El informe DATA-77 registró 256 buckets actualizados en el adaptador de recuperación (298 consultas train, 596 estados supervisados, BPTT de 256 tokens); la norma media fue 0.35312 y la máxima 1.03856, sin pasos recortados con el límite 5. Estos valores demuestran actualización y estabilidad numérica del experimento, no mejora de comprensión. El checkpoint cifrado sigue sin publicarse por falta de COMPRENSION30_CHECKPOINT_KEY.

## Comparación simétrica de checkpoints (2026-12-18)

La selección del checkpoint anterior frente a un candidato nuevo debe comparar modelos bajo el mismo protocolo. No es válido evaluar al candidato con umbrales recién calibrados y al checkpoint restaurado con umbrales históricos: ese diseño confunde cambios de umbral/distribución con cambios de calidad de los pesos.

El entrenador ahora recalibra las ocho cabezas del checkpoint restaurado con la misma partición `calibration` y la misma referencia de prevalencia original DATA-77 que utiliza para el candidato. Después compara las métricas calibradas con el mismo `scoreNarrativeNeuralCalibration`. Si conserva el checkpoint anterior, conserva sus pesos originales y usa la copia recalibrada para la inferencia de esa versión; el test continúa excluido de la selección. El informe registra el método, partición, umbrales, score y la métrica pre-umbral del checkpoint anterior.

La prueba de regresión verifica que un artefacto restaurado puede recalibrarse con la partición permitida y que reproduce los umbrales obtenidos al calibrar el mismo baseline en memoria. Esta corrección metodológica requiere pasar la suite y una nueva ejecución del workflow antes de considerarse validada operacionalmente.

## Selección conservadora del recuperador de memoria (2026-12-18)

Se corrigió una condición fail-open en la selección del adaptador BPTT de memoria. Antes, si la partición de calibración no contenía simultáneamente consultas respondibles y no respondibles, `!selectionEligible` hacía que el candidato se aceptara automáticamente. Una partición de una sola clase no demuestra mejora ni permite comparar la abstención de forma equilibrada.

Ahora el candidato solo puede sustituir al baseline cuando la calibración contiene ambas clases y mejora la exactitud balanceada al menos 0,005. En caso contrario se conserva el codificador y el scorer baseline. El informe registra `selectionDecisionReason` para distinguir falta de cobertura de calibración de una mejora insuficiente. La partición test no participa en la decisión.

La prueba de regresión usa deliberadamente una calibración de una sola clase y exige que el baseline sea retenido. Esto es una salvaguarda de selección; no demuestra que la recuperación de memoria haya mejorado en narraciones reales.

### Coherencia del informe tras rollback (2026-12-18)

La salida de entrenamiento distingue ahora entre el codificador candidato que sí recibió gradientes BPTT y el codificador que finalmente fue seleccionado. Si calibration no permite aceptar el candidato, el runtime devuelve el baseline y el informe declara `classificationHeads: preserved-compatible`; solo declara `invalidated-requires-retraining` cuando el candidato adaptado es realmente el seleccionado. El informe separa `candidateNoAnswerThreshold` de `finalNoAnswerThreshold`, que representa el umbral del artefacto efectivamente seleccionado. Esto evita reportar como activo un umbral o un estado de cabezas que pertenecen a un candidato descartado.

### Regresión de restauración del baseline — 2026-12-18

Se corrigió una expectativa obsoleta en la prueba de integración del recuperador conjunto. Cuando calibration no contiene ambas clases, el candidato recurrente se descarta y el artefacto seleccionado usa el baseline `sequence-memory-classifier`; por tanto, sus ocho cabezas deben permanecer compatibles también después de serializar y restaurar el par codificador/recuperador. La prueba ahora verifica explícitamente la predicción de la cabeza de memoria tras la restauración y el tipo de scorer seleccionado. El caso alternativo en el que el candidato BPTT sí se selecciona continúa exigiendo cabezas invalidadas hasta su reentrenamiento.

### Orden verificable de spans dentro de un capítulo — 2026-12-18

La reconstrucción de continuidad ahora rechaza un capítulo que mezcle spans con `sequenceOffset` explícito y spans sin offset. En ese escenario no existe un orden total verificable: ordenar por inserción cuando falta el offset y por posición de origen cuando existe puede mezclar criterios, y los spans sin offset no pueden participar de forma segura en el contexto previo de un span indexado. Se exige que todos los spans del capítulo usen offsets explícitos o que todos usen el orden de entrada heredado. La nueva prueba de regresión verifica el rechazo antes de construir los ejemplos de BPTT.

### Reconstrucción de contexto en capítulos sin offsets — 2026-12-18

La reconstrucción de continuidad ahora incluye también los spans anteriores del mismo capítulo cuando todos sus fragmentos carecen de `sequenceOffset`. En ese caso utiliza el orden de inserción como contrato heredado y conserva la validación que rechaza mezclar offsets explícitos e implícitos dentro de un capítulo. La prueba de regresión comprueba que la profundidad de contexto del último span incluye todos los fragmentos anteriores. Este cambio corrige la disponibilidad de contexto para BPTT; no demuestra por sí mismo que el modelo haya aprendido relaciones narrativas ni sustituye offsets de origen verificables.


### Identidad estable de spans repetidos — 2026-12-18

La metadata de continuidad admite ahora `sequenceSpanId`, una identidad estable de origen que permite distinguir apariciones diferentes de un mismo texto cuando no hay offsets de origen. La agrupación prioriza esa identidad; los ejemplos de distintas cabezas que apuntan al mismo span pueden compartirla, mientras que dos apariciones repetidas deben recibir IDs distintos. Si no existe ID ni offset, se conserva el comportamiento heredado de agrupación por texto, por lo que la distinción de repeticiones no puede recuperarse retroactivamente. El campo no genera posiciones ni evidencia: debe proceder de la segmentación autorizada de la fuente.


### Métrica de elegibilidad de continuidad — 2026-12-18

El informe de entrenamiento calcula `continuityExamplesWithPrior` mediante la misma reconstrucción de spans que utiliza BPTT. Así se reconocen los spans con orden de inserción e identidad `sequenceSpanId`, y se evita que la métrica de elegibilidad diverja del contexto realmente entregado al codificador. Las anotaciones de varias tareas que comparten un span reciben el mismo historial previo. Esta métrica cuenta ejemplos supervisados con contexto anterior; no mide por sí sola aprendizaje ni comprensión.

### Unicidad de posiciones de origen y alcance real de BPTT — 2026-12-18

La reconstrucción de continuidad rechaza ahora que dos spans narrativos distintos declaren el mismo `sequenceOffset` dentro del mismo capítulo. Las anotaciones multitarea del mismo span siguen compartiendo una única identidad y posición; dos spans distintos requieren posiciones de origen distintas. Esto impide que el orden de inserción oculte colisiones de offsets y cambie silenciosamente qué texto se considera anterior.

Alcance del entrenamiento: el motor reconstruye el prefijo narrativo disponible para cada ejemplo supervisado, lo tokeniza y ejecuta BPTT sobre esa secuencia acotada. El estado recurrente se inicializa de nuevo para cada ejemplo; no se mantiene un estado oculto continuo entre actualizaciones de párrafos consecutivos. Por tanto, esto es aprendizaje recurrente condicionado por prefijos repetidos, no entrenamiento stateful de una novela completa ni memoria ilimitada. El límite de tokens puede omitir evidencia previa y debe quedar reflejado en cobertura de contexto.

El artefacto y el informe de entrenamiento exponen esta limitación mediante `recurrentStatePolicy: "zero-per-example-with-reconstructed-prefix"`, de modo que los consumidores no tengan que inferir el régimen de estado a partir de la implementación. La prueba de entrenamiento comprueba que el campo se emite con ese valor.


### Métricas de continuidad reconstruida

El informe de entrenamiento distingue tres magnitudes que no deben confundirse:

- `continuityExamples`: número de ejemplos supervisados que declaran metadatos de continuidad narrativa.
- `continuityExamplesWithPrior`: subconjunto de esos ejemplos cuyo span actual recibe al menos un span anterior al reconstruir el prefijo de su obra/capítulo. Varias anotaciones de tareas sobre el mismo span se cuentan como ejemplos supervisados separados, porque cada una recibe su propia pérdida.
- `maximumContinuityDepth` y `meanContinuityDepth`: profundidad de spans narrativos únicos, no número de anotaciones multitarea ni longitud de memoria recurrente persistente.

Estas métricas describen el contexto textual que se reconstruye para cada ejemplo. No significan que el estado oculto sobreviva entre ejemplos: la política actual sigue siendo `zero-per-example-with-reconstructed-prefix`, con BPTT limitado a la ventana tokenizada de cada ejemplo. No deben interpretarse como entrenamiento stateful a través de una obra completa.


### Planificador determinista de spans para el siguiente régimen secuencial — 2026-12-18

Se incorpora `orderNarrativeNeuralTrainingSpans` como una capa preparatoria verificable. Agrupa las anotaciones multitarea que comparten un mismo span fuente, ordena capítulos por `sequenceIndex` y spans por `sequenceOffset` (o por orden de inserción cuando el capítulo no tiene offsets), y conserva separadas las muestras que carecen de metadatos de continuidad. Rechaza identidades de span incompatibles, offsets duplicados, contratos de orden mezclados y obras que intentan mezclar particiones o finalidades.

Este planificador no ejecuta forward recurrente, no transporta estados ocultos, no calcula gradientes entre spans y no modifica pesos. Es infraestructura de ordenación y validación, no BPTT stateful. La siguiente etapa debe integrar este plan en un bucle de entrenamiento con ventanas de gradiente entre fragmentos, pesos fijos durante cada ventana y clipping global antes de actualizar; hasta que esa etapa y sus pruebas pasen, el informe de entrenamiento debe seguir declarando `zero-per-example-with-reconstructed-prefix`.


### BPTT stateful ejecutado — 2026-12-18

La ruta `NarrativeNeuralSequenceEngine.train(..., { statefulBpttWindowSpans: 4 })` ya consume las ventanas en un bucle neuronal real. Agrupa anotaciones multitarea del mismo span, conserva el orden fuente por obra y actualiza un único encoder compartido con las ocho cabezas. El estado oculto se transporta entre spans y ventanas de una misma obra; se reinicia al cambiar de obra. La retropropagación atraviesa los tokens y spans de cada ventana, y se detiene en sus fronteras.

Los gradientes de las ocho cabezas, encoder recurrente y embeddings léxicos se acumulan y promedian por anotaciones supervisadas de la ventana, se someten a clipping L2 global y producen una actualización SGD por ventana. Tras el entrenamiento, el motor reconstruye estados con los pesos finales para mantener coherencia entre evaluación y streaming. Los tests de secuencia verifican actualización influida por spans previos, determinismo, round-trip del artefacto, orden streaming de calibration/test y rechazo de secuencias sin offsets verificables.

El workflow DATA-77 configura `statefulBpttWindowSpans: 4` en ambos candidatos. Esta implementación es entrenamiento TBPTT stateful real sobre secuencias de párrafos/turnos dentro de cada documento original; no implica memoria ilimitada ni continuidad entre documentos distintos. En cada frontera de ventana, el estado transportado se calculó antes de la actualización de pesos de esa ventana y se usa como estado detenido en la siguiente; no se retropropaga ni recalcula retrospectivamente a través de la frontera.

### Identidad criptográfica del modelo y procedencia — 2026-12-18

Cada checkpoint nuevo registra una huella SHA-256 canónica del artefacto neuronal completo (`metadata.modelSha256`) además de la huella SHA-256 del conjunto exacto de entrenamiento, que conserva el orden de los ejemplos (`dataProvenance.trainingFingerprint`). El almacén verifica la huella de los pesos antes de cifrar/escribir y vuelve a calcularla al evaluar compatibilidad en una ejecución posterior; también se recalcula la huella de entrenamiento y se rechaza el checkpoint si los pesos, los ejemplos, las obras, las variantes, el dataset o el release no coinciden. El hash corto histórico usado como identidad runtime no sustituye estas huellas criptográficas.

### Estado operacional verificado — 2026-12-18

La ejecución #5402 aprobó sintaxis y 3.130 pruebas, pero falló deliberadamente al validar el secreto ausente `COMPRENSION30_CHECKPOINT_KEY`. Por tanto, no restauró checkpoint, no ejecutó entrenamiento, no calibró ni evaluó y no publicó pesos. La ejecución #5403 vuelve a validar los cambios de huella; su resultado debe leerse desde GitHub Actions antes de declarar la suite aprobada. No hay checkpoint DATA-77 persistido confirmado en este estado.


### Verificación del fingerprint del modelo — ejecución #5407 (2026-12-18)

La primera integración de la huella SHA-256 obligatoria en el almacén hizo fallar 10 fixtures (#5405): nueve reutilizaban una huella calculada para la revisión 0.7.0 aunque guardaban revisiones distintas; el test nuevo de rechazo tampoco creaba previamente su directorio temporal. Se corrigió el constructor de fixtures para calcular la huella sobre el mismo artefacto que se persiste y se inicializó el directorio de prueba. La ejecución #5407 confirmó **3.132/3.132 pruebas aprobadas, 0 fallos** y syntax-check aprobado. Después se detuvo en la validación del secreto ausente `COMPRENSION30_CHECKPOINT_KEY`; restauración y entrenamiento fueron omitidos. No se generó ni persistió un checkpoint nuevo.


### Reglas de admisión de gold humano — 2026-12-18

El evaluador gold exige que cada ejemplo proceda de material `project-original`, con `rightsVerified: true` y `licenseId` canónico, además de partición `test` y finalidad `evaluation`. Los ejemplos sintéticos, externos o con derechos/licencia no acreditados no pueden entrar en gold. El evaluador sigue contrastando el split y las huellas de obra con el artefacto entrenado para impedir fuga train/test.

La adjudicación por una tercera persona puede corregir a ambos anotadores y elegir cualquier clase válida de la ontología de la cabeza neuronal; no se restringe a las dos etiquetas en disputa. Una clase inexistente en la cabeza continúa siendo rechazada.



### Evidencia textual obligatoria en anotaciones gold — 2026-12-18

Cada anotación humana y cada adjudicación debe incluir offsets UTF-16 `start/end` y una cita literal `quote`. El evaluador comprueba que el fragmento coincide exactamente con el texto fuente del ejemplo antes de aceptar la etiqueta. Esto hace trazable la evidencia usada y detecta citas alteradas, desplazadas o inventadas. La coincidencia literal no demuestra por sí sola que la interpretación semántica sea correcta: esa valoración sigue siendo responsabilidad de los anotadores humanos y debe auditarse.


### Endurecimiento de evidencia y alcance de cobertura — 2026-12-18

La validación de evidencia gold exige citas no vacías (no solo espacios), offsets UTF-16 enteros dentro del texto y límites que no partan pares sustitutos Unicode. La cita debe coincidir exactamente con el segmento fuente. La identidad del par de anotadores se serializa como una tupla JSON ordenada, evitando colisiones de delimitadores en IDs.

El indicador histórico `completeDocuments` tiene un alcance acotado: significa que el documento aporta al menos una etiqueta gold aceptada para cada una de las ocho tareas. El reporte ahora declara explícitamente `completionDefinition: all-eight-tasks-have-accepted-labels` y `fullTextCoverageVerified: false`. No debe interpretarse como cobertura de todos los párrafos, capítulos o spans de la obra; para certificar esa cobertura hará falta un manifiesto independiente de spans fuente esperados.


### Verificación de cobertura integral mediante manifiestos de spans gold — 2026-12-18

El evaluador humano acepta ahora un tercer argumento opcional de manifiestos de documento. Cada manifiesto identifica idioma/variante, fuente, obra, release y texto fuente completo; declara spans ordenados, no solapados y contiguos desde el offset cero hasta el final exacto del texto, con las tareas requeridas por span. Cada registro gold asociado debe declarar `continuity.sequenceSpanId` y `continuity.sequenceOffset`, y su texto debe coincidir exactamente con el segmento fuente manifestado. Una tarea repetida para el mismo span se rechaza.

La cobertura por span solo se considera satisfecha cuando todas las tareas requeridas tienen una anotación gold aceptada (consenso o adjudicación humana válida). `fullTextCoverageVerified` solo puede ser verdadero si hay manifiestos para todos los documentos evaluados, los manifiestos cubren el texto completo sin huecos y todos los spans satisfacen sus tareas requeridas. Sin manifiestos, el campo permanece falso y la evaluación anterior sigue siendo compatible. Esta verificación demuestra cobertura estructural del texto suministrado, no calidad semántica de las etiquetas ni competencia general del modelo.


### Guard de privacidad de artefactos — ejecución #5427 (2026-12-18)

Se añadió un paso obligatorio antes de restaurar checkpoints o iniciar entrenamiento. El workflow consulta `repos/$GITHUB_REPOSITORY` y exige `private: true`; si el repositorio es público, aborta antes de validar el secreto, descargar artefactos o actualizar pesos. La ejecución #5427 verificó que sintaxis y suite completa pasaron, y luego se detuvo exactamente en este guard porque `jmpixelapp-jpg/desarrollo` continúa siendo público. Este fallo es intencional y seguro: no hubo entrenamiento ni publicación de checkpoint. La suite de Área 3 también pasó en la revisión que incorpora el guard. La retención de Actions sigue siendo temporal; un backend privado duradero es trabajo pendiente.


### Ejecución efímera segura en repositorio público — corrección del workflow

El workflow ya no confunde la imposibilidad de persistir con la imposibilidad de entrenar. Si el repositorio es público, el paso de privacidad solo consulta el indicador `private` y no recibe el secreto de checkpoint. El paso de restauración se omite; la expresión de entorno del entrenador entrega una cadena vacía salvo que la persistencia privada haya quedado explícitamente habilitada. El entrenador usa el directorio temporal privado del runner, guarda allí los pesos solo durante la ejecución y el paso `always()` elimina ese directorio.

La publicación del checkpoint cifrado continúa condicionada a `steps.restore-checkpoint.outputs.enabled == 'true'`; la publicación ordinaria solo contiene `comprension30-neural-training-report.json`. El informe declara `checkpointPersistence.weightsPersisted=false` cuando el ciclo fue efímero. Esta ruta permite validar un experimento DATA-77 sin fingir warm-start ni hacer públicos los pesos; no sustituye la persistencia entre ejecuciones.

La regresión se cubre con pruebas estáticas del workflow que verifican: ausencia del secreto en el paso de repositorio público, activación de restauración solo en repositorio privado, entrega condicional de la clave al entrenador y al verificador, publicación exclusiva del informe agregado y limpieza del directorio temporal.
