# Adaptador del encoder recurrente para recuperación de memoria

## Propósito

`encodeNarrativeMemoryQuery` convierte fragmentos narrativos ordenados en un `NarrativeMemoryRetrievalGroup` usando directamente `NarrativeNeuralSequenceEngine.advanceMemory`. No crea vectores de características paralelos ni sustituye el encoder.

## Flujo

1. Verifica que el checkpoint cubre el par idioma/variante.
2. Inicializa un estado de memoria con una identidad de continuidad explícita.
3. Recorre cada fragmento previo exactamente una vez y en orden creciente de `sequenceIndex`.
4. Después de cada fragmento marcado como candidato, copia el estado oculto recurrente de ese punto.
5. Procesa el texto de la pregunta después de todos los fragmentos previos.
6. Emite la identidad `modelVersion` del estado final como `encoderModelVersion`, junto con idioma, variante, índices y evidencia.

Los fragmentos de contexto también actualizan el estado, aunque no se incluyan entre los candidatos. Un candidato debe tener evidencia y una etiqueta gold explícita. Se requiere exactamente un gold y al menos un distractor.

## Invariantes y límites

- Se rechaza cualquier fragmento vacío, duplicado o desordenado, así como cualquier índice igual o posterior al de la pregunta.
- El mismo `continuityId`, idioma, variante y checkpoint se conservan durante todo el flujo.
- La cabeza de recuperación sigue comprobando que todos los estados pertenecen al checkpoint indicado.
- Cada fragmento es tratado como una unidad de avance del estado; el adaptador no realiza segmentación lingüística ni extracción automática de hechos.
- El estado al final de un fragmento es una representación recurrente del prefijo procesado, no una representación aislada de la proposición. La cabeza aprende a puntuar ese estado contextual.
- Los tests actuales usan un encoder entrenado con fixtures sintéticos. Comprueban la conexión y los invariantes técnicos, no comprensión narrativa ni calidad semántica.

## Próximo experimento necesario

Antes de usar datos reales, diseñar evaluación gold independiente por obra con preguntas relacionales, distractores plausibles, hechos contradictorios y hechos distribuidos entre capítulos. Comparar contra ranking aleatorio, solapamiento léxico y encoder sin cabeza entrenada; reportar MRR, recall@k, precisión, cobertura y abstención por idioma/variante. Mantener las obras de test separadas de entrenamiento y calibración.
