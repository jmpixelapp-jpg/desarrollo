# COMPRENSIÓN-30 — reutilización acotada de vectores de token durante entrenamiento

**Fecha:** 2026-12-14  
**Rama:** `main`  
**Alcance:** únicamente `3/src/narrative-neural-sequence-engine.ts` y su prueba unitaria correspondiente.  
**Estado:** implementación y prueba añadidas; validación CI posterior al commit pendiente.

## Cambio ejecutado

El preprocesamiento del RNN reconstruía el mismo vector Unicode hash/ngrama para cada aparición de un token repetido en todos los ejemplos. Se añadió una caché local al entrenamiento, compartida por el lote y acotada a 65.536 tokens únicos. Los vectores cacheados se reutilizan sin mutarlos durante forward/BPTT. Los tokens que excedan el límite se vectorizan normalmente y no se insertan en la caché.

El informe de entrenamiento registra:
- `tokenVectorCacheHits`: apariciones que reutilizaron un vector ya calculado.
- `tokenVectorCacheEntries`: vectores únicos retenidos, con máximo 65.536.

## Garantías de no regresión

- La clave es el token exacto; seed y dimensión permanecen constantes dentro del lote.
- No cambia tokenización, muestreo, orden de ejemplos, inicialización aleatoria, forward, BPTT, gradientes, pérdidas, pesos ni inferencia.
- No se añaden datos, dependencias, corpus ni pesos externos.
- La caché vive solo durante el preprocesamiento del entrenamiento y tiene límite explícito de memoria auxiliar.
- La prueba exige reutilización real y respeta el límite configurado.

## Evidencia y límites

Commits:
- Motor: `747851fd5eb27d0c39cb192a92a66bfa1f15a755`.
- Prueba: `e9879ebaa8533a5ea18baeadc34da6fe68069107`.

La reutilización se verifica mediante contadores; todavía no se declara una mejora de latencia o memoria porque falta ejecutar benchmark controlado antes/después. Esta optimización no modifica la capacidad representacional ni demuestra comprensión narrativa. Las métricas weak-label y la falta de evaluación gold humana permanecen sin cambios.
