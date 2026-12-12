# Recuperación neuronal de hechos condicionada por pregunta

**Área:** COMPRENSIÓN-30  
**Componente:** `NarrativeMemoryRetrievalEngine`  
**Versión:** 0.1.0 / `query-conditioned-bilinear-hidden-state-retrieval-v1`  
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
- `answer`: exactamente un candidato gold por pregunta.
- `sequenceIndex`: orden del hecho y de la pregunta; todos los candidatos deben preceder a la pregunta.
- `workId`, `sourceId`, idioma, variante y split: identidad y trazabilidad para impedir fuga entre obras.

Los ejemplos sintéticos deben declararse como fixtures y no pueden incluir referencias de revisores. Los ejemplos originales exigen al menos dos referencias de revisores independientes y un identificador de adjudicación; una etiqueta original sin adjudicación se rechaza. El corpus externo sigue bloqueado hasta validar un paquete completo de derechos y privacidad.

El motor entrena una matriz bilineal (q^T W f / \sqrt{d}), aplica softmax sobre los candidatos de cada pregunta y optimiza entropía cruzada. Es una cabeza separada; no modifica los pesos del RNN ni afirma que el encoder ya represente correctamente los hechos.

## Salvaguardas

- Cada pregunta exige al menos un distractor y exactamente un hecho gold.
- Se rechazan IDs de pregunta/hecho duplicados, evidencia sin identificar y hechos posteriores a la pregunta.
- Evaluación y calibración requieren obras fuera del conjunto de entrenamiento.
- Corpus externo permanece bloqueado en esta primera versión hasta integrar el paquete completo de derechos, privacidad, transcripción y anotación revisada por obra. No basta un booleano ni una URL.
- Los datos sintéticos solo se aceptan con `allowSyntheticTestData`; sirven para probar el algoritmo, nunca para afirmar comprensión.
- La recuperación permite abstenerse mediante un umbral de confianza.
- Métricas: exactitud top-1, MRR, recall@1/3/5, abstención y cobertura.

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
