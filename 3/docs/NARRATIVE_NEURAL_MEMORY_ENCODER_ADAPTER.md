# Adaptador del encoder recurrente para recuperación de memoria

## Propósito

`encodeNarrativeMemoryQuery` convierte fragmentos narrativos ordenados en un `NarrativeMemoryRetrievalGroup` usando directamente `NarrativeNeuralSequenceEngine.advanceMemory`. No crea un encoder paralelo ni sustituye el RNN.

## Dos representaciones comparables

- `prefix-state` (predeterminada y compatible): el vector candidato es el estado oculto al final del fragmento. Contiene el prefijo narrativo acumulado y, por tanto, mezcla el hecho con el contexto anterior.
- `transition-delta` (experimental): antes de avanzar cada fragmento candidato se copia el estado previo; después de avanzar se calcula `(estado_posterior - estado_previo) / 2`. Cada componente queda en [-1, 1]. Intenta aislar el cambio de estado inducido por el fragmento sin volver a codificarlo fuera del flujo. No garantiza una representación semántica aislada: el cambio sigue condicionado por el contexto recurrente previo.

La consulta mantiene su estado final normal. El artefacto de recuperación registra la representación candidata y rechaza mezclar prefix-state con transition-delta. La arquitectura/versionado de la cabeza cambia para impedir interpretar silenciosamente artefactos antiguos con la nueva semántica.

## Flujo e invariantes

1. Verifica cobertura de idioma/variante e inicializa continuidad explícita.
2. Consume cada fragmento anterior exactamente una vez y en orden.
3. Captura estado posterior o delta normalizado en los candidatos; los fragmentos de contexto actualizan el estado sin convertirse en candidatos.
4. Procesa la pregunta después de todos los fragmentos previos.
5. Conserva identidad exacta del checkpoint, idioma, variante, evidencia, índices y partición.
6. Requiere al menos dos candidatos, exactamente un gold, evidencia por candidato y ningún hecho posterior a la pregunta.

## Límites

- El delta es una diferencia de estados recurrentes, no extracción de proposiciones, resolución de entidades ni un embedding semántico aislado.
- Ambos modos se codifican en una pasada causal; el cambio de representación no aumenta la información que el encoder haya aprendido.
- Los tests usan fixtures sintéticos y verifican fórmula, trazabilidad, incompatibilidad entre modos y contratos técnicos. No prueban que transition-delta mejore recuperación ni comprensión narrativa.
- No hay corpus real gold humano suficiente en esta prueba; no se entrena ni publica checkpoint de producto.

## Experimento requerido

Comparar prefix-state y transition-delta con el mismo encoder congelado, mismas preguntas/candidatos, semillas y particiones por obra. Incluir ranking aleatorio y solapamiento léxico como baselines. Reportar MRR, Recall@1/3/5, precisión, cobertura y abstención; analizar por tipo de relación, distancia entre capítulos, idioma y variante. La decisión de adoptar delta requiere mejora fuera de muestra en gold humano adjudicado, sin aumento inaceptable de falsos positivos. Resultados sintéticos solo validan la implementación.
