# Índice de adquisiciones para continuidad de conocimiento

**Área:** COMPRENSIÓN-30  
**Fecha:** 2026-12-04  
**Módulo:** `src/narrative-knowledge-transmission.ts`

## Problema

La auditoría de cada transferencia de conocimiento filtraba la lista completa de eventos del proyecto para encontrar las adquisiciones del emisor con el mismo conocimiento y línea temporal. Con T transferencias y E eventos, esa búsqueda podía acercarse a O(T × E), aunque la mayoría de los eventos pertenecieran a personajes o conocimientos distintos.

## Implementación

- Se construye un índice por grupo de continuidad del personaje, `knowledgeId` y `timelineId`.
- Cada bucket se ordena una vez por orden editorial y orden cronológico explícitos; el identificador usa comparación ordinal estable como desempate.
- Para cada transferencia se usa una búsqueda binaria de límite inferior para localizar la adquisición anterior más reciente, el empate o la primera posterior.
- Se conserva la regla epistémica: un checkpoint ambiguo más reciente no queda oculto por una adquisición antigua confirmada.
- La ordenación final de hallazgos ya no depende del locale del entorno.

Coste esperado: O(E + Σ Kᵢ log Kᵢ + T log K), donde Kᵢ son los tamaños de buckets y K el tamaño del bucket consultado. La memoria adicional es O(E). No se vuelve a recorrer la lista completa de eventos por transferencia.

## Pruebas

La regresión añade 1.500 eventos sintéticos de otros conocimientos y verifica que la transferencia sigue apuntando a la adquisición previa correcta. Se mantienen las pruebas de checkpoint ambiguo, adquisición posterior, empate de orden, identidad no resuelta y evidencia ligada al snapshot.

## Límites interpretativos

El índice no interpreta por sí mismo el diálogo ni decide qué sabe realmente un personaje. Solo contrasta anotaciones explícitas `acquired`, bindings de identidad y evidencias exactas. Ausencia de anotación no significa ausencia de conocimiento; una transferencia no demuestra comprensión, aceptación o recuerdo por parte del receptor. La causalidad y la cronología narrativa no se deducen de este módulo.
