# Recuperación neuronal de hechos condicionada por pregunta

**Área:** COMPRENSIÓN-30  
**Componente:** `NarrativeMemoryRetrievalEngine`  
**Versión actual:** 1.0.0 / `query-conditioned-bilinear-fact-transition-retrieval-v10-query-conditioned-temporal-distance-embedding-explicit-unanswerable-null-class`  
**Estado:** cabeza entrenable implementada; validación CI y evaluación narrativa real pendientes.

## Problema

La cabeza multitarea `memory` del RNN secuencial actual predice etiquetas de clasificación para un estado oculto. No aprende a seleccionar un hecho anterior entre varios candidatos a partir de una pregunta posterior. La persistencia del estado recurrente tampoco demuestra que un hecho específico pueda recuperarse.

## Contrato de recuperación

Cada grupo de entrenamiento representa una pregunta y un conjunto de hechos candidatos:

- `queryState`: estado oculto producido por el RNN al procesar la pregunta.
- `encoderModelVersion`: identidad exacta del checkpoint recurrente que produjo query y todos los candidatos; no se permite mezclar vectores de encoders diferentes y la cabeza queda ligada a esa identidad.
- `factState`: estado oculto de cada hecho candidato, codificado por el mismo RNN y checkpoint.
- `factId`: identidad del hecho candidato, no una etiqueta textual arbitraria.
- `evidenceId` y `queryEvidenceId`: referencias opacas a la evidencia exacta de ambos extremos; no se copia texto fuente en los informes.
- `answer`: marca el hecho gold cuando la pregunta es contestable.
- `answerable`: `false` representa una pregunta sin respuesta entre los hechos previos candidatos; en ese caso ningún candidato puede marcarse gold. Si se omite, conserva la semántica histórica contestable.
- `sequenceIndex`: orden del hecho y de la pregunta; todos los candidatos deben preceder a la pregunta.
- `workId`, `sourceId`, idioma, variante y split: identidad y trazabilidad para impedir fuga entre obras.

Los ejemplos sintéticos deben declararse como fixtures y no pueden incluir referencias de revisores. Los ejemplos originales exigen al menos dos referencias de revisores independientes y un identificador de adjudicación; una etiqueta original sin adjudicación se rechaza. El corpus externo sigue bloqueado hasta validar un paquete completo de derechos y privacidad.

El motor entrena una matriz bilineal (q^T W f / \sqrt{d}), aplica softmax sobre los candidatos de cada pregunta y optimiza entropía cruzada. Es una cabeza separada; no modifica los pesos del RNN ni afirma que el encoder ya represente correctamente los hechos.

## Salvaguardas

- Cada pregunta exige al menos dos candidatos. Si es contestable, exactamente un hecho es gold; si `answerable=false`, ningún candidato es gold y se supervisa la clase nula.
- Se rechazan IDs de pregunta/hecho duplicados, evidencia sin identificar y hechos posteriores a la pregunta.
- Las identidades de obra se forman con `sourceId + workId` y excluyen idioma/variante: traducciones y variantes de una misma obra no pueden repartirse entre train, calibración y test. Se almacenan como SHA-256 UTF-8 de 256 bits, nunca como hashes cortos de 32 bits. La garantía depende de que `sourceId` y `workId` sean identificadores canónicos estables entre traducciones/variantes; no detecta alias no declarados. El evaluador rechaza cualquier identidad de entrenamiento repetida en calibración/test.
- Corpus externo permanece bloqueado en esta primera versión hasta integrar el paquete completo de derechos, privacidad, transcripción y anotación revisada por obra. No basta un booleano ni una URL.
- Los datos sintéticos solo se aceptan con `allowSyntheticTestData`; sirven para probar el algoritmo, nunca para afirmar comprensión.
- La clase nula aprendida representa «ningún candidato responde» y es distinta de la abstención por baja confianza (`minimumConfidence`).
- Métricas: exactitud de decisión (incluida detección no contestable), MRR/recall@1/3/5 sobre preguntas contestables, precisión/recall de `no-answer`, abstención por incertidumbre y cobertura.

## Integridad de particiones

La primera implementación usaba FNV-1a de 32 bits para comparar obras. Ese espacio de solo 2^32 valores no es adecuado como barrera de aislamiento experimental: las colisiones pueden hacer indistinguibles obras distintas y debilitar la detección de fuga. La versión 0.3.0 usaba SHA-256 sobre `sourceId + workId + language + variant`. La versión 0.5.0 elimina idioma y variante de la identidad para impedir fuga entre traducciones del mismo trabajo, usando `sourceId + workId`. El artefacto exige exactamente 64 dígitos hexadecimales y rechaza hashes legacy. Esto fortalece la identificación de solapamientos; no detecta por sí solo que dos IDs distintos representen la misma obra subyacente. La versión 0.4.0 añade `withCalibrationWorks(groups)`: registra SHA-256 de las obras usadas para calibración en un nuevo artefacto inmutable. La evaluación test exige que ese registro exista y rechaza cualquier obra de calibración; la evaluación de calibración solo acepta obras registradas. Esto cierra las fugas train→calibration, train→test y calibration→test a nivel de identidad registrada. No selecciona automáticamente un umbral: la política de calibración del umbral debe evaluarse por separado.

## Registro de calibración y test

El modelo entrenado inicia con `calibrationWorkHashes=[]`. Antes de evaluar test, el consumidor debe registrar el conjunto de calibración mediante `withCalibrationWorks`; el método valida checkpoint recurrente, representación, soporte y disjunción respecto a entrenamiento y devuelve un artefacto nuevo. Test rechaza cualquier identidad incluida en ese registro. Los artefactos se versionan a 0.5.0 para impedir cargar silenciosamente estructuras anteriores con una semántica de partición distinta.

## Calibración de confianza (v0.5.0, experimental)

Al registrar las obras de calibración, la cabeza ajusta una única temperatura positiva mediante búsqueda áurea determinista en espacio logarítmico (rango 0,05–20), minimizando NLL exclusivamente sobre esas obras. La temperatura se guarda en el artefacto inmutable y se aplica a probabilidades y abstención; no modifica el orden de ranking ni los pesos bilineales. El conjunto de calibración solo puede fijarse una vez.

La evaluación expone NLL, Brier multiclase y ECE de diez intervalos junto con ranking/cobertura. `accuracy` y `correct` miden top-1 sin depender del umbral; `selectiveAccuracy` mide acierto entre las consultas aceptadas y `decisionAccuracy` mide aciertos aceptados sobre todas las consultas. Así, abstenerse no se confunde con fallar el ranking. Estas métricas cuantifican calibración de confianza, no comprensión. El ajuste se valida con fixtures sintéticos para el contrato algorítmico; debe comprobarse en gold humano independiente antes de atribuir fiabilidad probabilística.

## Prueba algorítmica

Los tests construyen vectores one-hot sintéticos: el vector de la pregunta comparte una dimensión con el hecho correcto y los distractores activan otras dimensiones. Se comprueba que la cabeza aprende a recuperar el hecho correcto, que la pérdida disminuye, que se rechazan hechos futuros y fugas entre obras y que el umbral puede producir abstención.

Esto prueba la optimización de la cabeza bilineal sobre estados ya suministrados. **No** prueba extracción correcta de hechos, comprensión de preguntas, memoria del RNN ni generalización lingüística.

## Siguiente integración científica

1. Exponer una API de codificación de texto con el RNN que garantice identidad de checkpoint, idioma/variante y continuidad; la cabeza ya rechaza vectores con identidad de encoder distinta.
2. Construir pares pregunta-hecho con anotación humana independiente y evidencia exacta de ambos extremos.
3. Añadir distractores difíciles dentro de la misma obra: mismo personaje, atributo parecido, hechos temporalmente cercanos y respuestas contradictorias.
4. Particionar por obra, no por pregunta ni por capítulo; reservar calibración y test humanos independientes.
5. Comparar contra controles: recuperación lexical, RNN sin cabeza entrenada y orden aleatorio.
6. Medir resultados por tarea, idioma y variante; reportar soporte por obra y abstención, no solo promedio global.

No se debe entrenar el modelo de producto con esta cabeza hasta completar la revisión de derechos y la anotación relacional suficiente.


## Aislamiento por obra entre idiomas y variantes (v0.5.0)

La identidad de partición ya no incluye `language` ni `variant`. Una traducción, locale o variante del mismo par `sourceId/workId` comparte hash de obra y queda confinada a una sola partición. Esto evita la fuga más directa entre idiomas cuando el identificador de obra se conserva. No resuelve alias: el protocolo de anotación debe mantener `sourceId` y `workId` estables para todas las ediciones de una misma obra.


## Identidad canónica entre fuentes, ediciones y traducciones (v0.6.0)

La identidad de partición admite `canonicalWorkId`, un identificador estable y revisado que debe compartirse entre traducciones y ediciones de una misma obra aunque procedan de catálogos distintos. Cuando existe, tiene prioridad sobre el par local `sourceId + workId`; por tanto, un cambio de fuente, release, idioma o variante no permite que esa misma obra aparezca en train y test.

Si no se proporciona `canonicalWorkId`, se conserva la identidad local `sourceId + workId` para evitar colisiones entre IDs locales coincidentes. Esta alternativa no detecta alias ni copias de la misma obra registradas con IDs distintos. El motor no intenta inferir identidades a partir de títulos, texto o similitud: la canonicalización debe venir de metadatos revisados. La versión 0.6.0 invalida artefactos previos para que no se mezclen semánticas de partición.


## Disyunción de evidencia por candidato (v0.7.0)

Cada candidato de una pregunta debe tener un `evidenceId` propio, distinto del de los demás candidatos y distinto de `queryEvidenceId`. Esto impide que dos IDs de hecho reutilicen accidentalmente el mismo fragmento de evidencia o que la respuesta se filtre mediante la identidad compartida entre evidencia de consulta y candidato. La regla es de integridad de supervisión, no un mecanismo de extracción semántica: los IDs siguen siendo opacos y deben apuntar a spans revisados independientes. El cambio no altera la función bilineal ni los pesos; invalida artefactos anteriores por versionado para mantener explícito el contrato de entrenamiento.


## Gradientes de recuperación en la frontera del encoder (v0.7.1)

La cabeza expone ahora `differentiateTrainingGroup(group)`, que calcula la derivada exacta de la entropía cruzada con respecto al estado de la pregunta y al estado de cada candidato. Devuelve `queryStateGradient` y gradientes de `factState` asociados a sus `factId`, además de la pérdida observada.

- Solo acepta grupos del split `train`; rechaza explícitamente calibration/test para impedir usar etiquetas de evaluación como señal de entrenamiento.
- Comprueba dimensiones, representación de estados y versión exacta del checkpoint recurrente.
- Incluye la temperatura calibrada en la derivada de logits.
- No muta la cabeza, el encoder ni el grupo; los vectores devueltos son semillas para una futura cinta BPTT del encoder.
- La prueba automatizada compara las derivadas analíticas de query y fact con diferencias finitas centrales.

**Límite actual:** esta API entrega gradientes en la frontera de los estados ocultos, pero todavía no conserva la cinta de activaciones necesaria para propagarlos a los pesos recurrentes. Por tanto, aún no existe entrenamiento conjunto de retrieval→RNN ni se debe afirmar que la recuperación ya modifica los pesos del encoder. El paso posterior es conectar estos gradientes con una cinta BPTT por fragmento que respete continuidad, orden temporal y límites de ventana.


## Aislamiento de obra con alias completos (v0.8.0)

La identidad de cada grupo ahora registra siempre el alias local `sourceId + workId` y, cuando se proporciona un `canonicalWorkId` revisado, registra además el alias canónico. Train, calibration y test comparan ambos hashes SHA-256. Esto evita una fuga mixta en la que una partición declare el identificador canónico y otra lo omita, siempre que conserven el mismo par local de fuente/obra. Si los catálogos y los IDs locales también difieren, el identificador canónico debe estar presente y coincidir en todas las particiones; el motor no infiere alias por similitud.

El artefacto cambia a v0.8.0 porque los hashes de entrenamiento/calibración ahora contienen todos los alias declarados. Los artefactos v0.7.0 no se cargan bajo la nueva semántica: no se puede reconstruir retrospectivamente un alias que el artefacto antiguo no guardó.


## Clase explícita no contestable (v0.9.0, experimental)

La versión 0.9.0 añade `answerable?: boolean` al grupo. `answerable=false` exige cero candidatos gold; `true` u omitido exige exactamente uno. El artefacto incorpora `noAnswerWeights`, un vector entrenable que puntúa la clase nula a partir del estado de la pregunta. El entrenamiento y la calibración aplican softmax sobre hechos + clase nula y optimizan entropía cruzada sobre la clase correcta.

La inferencia devuelve `noAnswer`, `noAnswerProbability` y `selectedFactId=null` cuando la clase nula supera a los hechos y el nivel de confianza supera el umbral. Esto no se confunde con `abstained`: esa bandera indica que el modelo no contesta por baja confianza según `minimumConfidence`, incluso si la clase nula es la hipótesis principal. La evaluación informa número de preguntas contestables/no contestables y precisión/recall de la clase nula. MRR y recall@K se calculan solo sobre las preguntas contestables, evitando que la métrica de ranking penalice artificialmente una pregunta sin hecho gold. El error de calibración (ECE) usa la clase argmax antes del umbral de abstención; la exactitud de decisión/cobertura se informa aparte, después de aplicar dicho umbral.

No se incorpora una prueba de entrenamiento ni evaluación para esta clase en esta rama: la validación requeriría ejemplos etiquetados y el protocolo vigente prohíbe introducir datos sintéticos. La implementación permanece experimental y sin evidencia empírica de detección no contestable. No se afirmará mejora hasta disponer de consultas humanas originales, con doble revisión independiente y adjudicación, autorizadas para cada uso y separadas por obra entre entrenamiento, calibración y test.


## Distancia temporal condicionada por consulta (v1.0.0, experimental)

La cabeza 0.9.0 validaba que cada hecho candidato precediera a la pregunta y utilizaba `sequenceIndex` para evaluar el rendimiento por distancia, pero el score bilineal no dependía de esa distancia. Por tanto, con estados ocultos idénticos, un hecho reciente y uno remoto recibían la misma puntuación.

La versión 1.0.0 añade nueve embeddings vectoriales aprendibles, uno por bucket logarítmico de distancia de secuencia:

- 1
- 2
- 3–4
- 5–8
- 9–16
- 17–32
- 33–64
- 65–128
- 129+

El score pasa a ser `(qᵀWf + qᵀE_bucket(gap)) / sqrt(hiddenSize)`. La representación temporal se condiciona por el estado de la consulta; no se aplica una penalización fija de recencia. Los embeddings empiezan en cero para preservar exactamente la puntuación de la cabeza 0.9.0 antes de entrenar. El entrenamiento actualiza los vectores con el gradiente de entropía cruzada; `differentiateTrainingGroup()` propaga también el término temporal a `queryStateGradient`, de modo que puede participar en BPTT conjunto.

La misma función de puntuación se usa en entrenamiento, calibración, inferencia y evaluación. La distancia se mide en unidades de `sequenceIndex` aportadas por el adaptador, no en tokens, palabras, capítulos ni tiempo transcurrido. El artefacto almacena la matriz de nueve embeddings y valida sus dimensiones/valores. La versión 1.0.0 invalida los artefactos 0.9.0 para no cargar cabezas sin esta representación.

### Pruebas y límites

La regresión automatizada usa exclusivamente fixtures sintéticos para comprobar que los embeddings se actualizan, que una modificación de distancia cambia la probabilidad con los estados ocultos fijos, que el gradiente analítico de consulta coincide con diferencias finitas y que los artefactos se serializan/rechazan según versión. Estas pruebas verifican el contrato matemático y el software; no son datos de entrenamiento, calibración, gold ni evidencia de comprensión.

No hay todavía comparación de rendimiento con gold humano independiente, ni evidencia de que la nueva representación mejore la recuperación en narraciones reales. La aceptación sigue en cero hasta disponer de preguntas y hechos adjudicados de forma independiente, particionados por obra y evaluados por distancia, tarea, idioma y variante. Debe compararse la versión anterior y la nueva con idénticos splits y condiciones, incluyendo resultados por bandas de distancia y regresiones en preguntas no contestables.

## Gradiente en el estado anterior al fragmento (BPTT retrieval, 2026-12-13)

La representación `transition-delta` del adaptador es `(h_after - h_before) / 2`, donde `h_before` es exactamente el estado entregado a `advanceMemory` antes de procesar el fragmento. La rutina de inferencia inserta internamente el prefijo idioma/variante al comenzar la obra y un token de límite antes de cada fragmento posterior. Por tanto, esos tokens también forman parte de la transición medida.

El primer fragmento resta el estado inicial constante cero, anterior al prefijo lingüístico; ese término negativo no tiene parámetros recurrentes entrenables y no debe sembrarse después del prefijo. Para cada fragmento posterior, `h_before` es el estado final del fragmento anterior, anterior al token de límite. La semilla negativa debe colocarse en ese estado, no después del token de límite. La semilla positiva permanece en el estado final del texto del candidato.

La interfaz del encoder admite `startStateGradient` con la semántica exacta del estado suministrado a `advanceMemory`. BPTT la coloca en el último paso del fragmento anterior (antes del token de límite); el puente conjunto omite el término negativo del primer fragmento y lo aplica a candidatos posteriores. Se conserva el horizonte BPTT completo explícito y se invalidan las cabezas tras actualizar el encoder.

Las regresiones cubren el estado previo al límite de un fragmento posterior, rechazan una semilla inicial sin estado entrenable y prueban la pasada conjunta retrieval→encoder. Los fixtures son sintéticos y solo verifican software; no constituyen gold ni evidencia de comprensión.


## Separación entre calibración y gradientes retrieval→encoder

La calibración de temperatura se ajusta exclusivamente con obras reservadas y se aplica a confianza durante inferencia/evaluación. No forma parte de la función de pérdida de entrenamiento usada para actualizar el encoder recurrente. Por ello, `differentiateTrainingGroup()` deriva la cross-entropy de logits sin temperatura (la misma escala usada por `NarrativeMemoryRetrievalEngine.train()`). Una temperatura calibrada no puede cambiar la magnitud del gradiente ni la pérdida propagada al RNN. La regresión compara los gradientes de la misma consulta antes y después de registrar calibración, usando un artefacto de prueba con temperatura no unitaria. Esto es un control de aislamiento experimental; no demuestra mejora de recuperación.


## Evaluación de recuperación por idioma y variante exactos

El evaluador y el informe de reconstrucción posterior a BPTT incluyen ahora `testMetricsByLanguageVariant`. Agrupan exclusivamente las consultas reales del split solicitado por la pareja exacta `language/variant`, en orden determinista, y publican soporte y métricas completas por pareja. Los IDs de consulta deben ser únicos en toda la partición, también entre locales. No se crean filas para idiomas/variantes ausentes: la ausencia de consultas reservadas queda como brecha de cobertura, no como una métrica inventada. El desglose no demuestra rendimiento en las 97 variantes hasta que existan consultas gold independientes para ellas.
