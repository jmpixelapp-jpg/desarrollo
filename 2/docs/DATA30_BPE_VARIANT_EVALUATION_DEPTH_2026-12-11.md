# DATA-30 — profundidad estadística de evaluación BPE por variante

**Fecha:** 2026-12-11  
**Ámbito:** exclusivamente `2/`  
**Estado:** cambio de evaluación añadido; pendiente de CI y de nueva ejecución externa.

## Problema medido

El informe externo anterior comparó BPE-MLP y BPE-Transformer sobre 30 idiomas y 97 variantes, pero varias evaluaciones por variante puntuaban solo **8 muestras**. En ese experimento, el Transformer obtuvo menor entropía cruzada macro y mejor pérdida global retenida, pero fue descartado porque 8 variantes superaban al MLP por más de 0,02 y una regresión máxima era 0,372.

Con ocho objetivos por grupo, la decisión por variante es sensible a la selección de posiciones y no ofrece suficiente evidencia para aplicar una barrera de regresión tan estricta. No es correcto rebajar la barrera; hay que mejorar la medición.

## Cambio

Las evaluaciones BPE-MLP y Transformer usan ahora hasta **64 objetivos por documento** en las comparaciones por idioma, variante, calibración y test retenido, manteniendo los mismos documentos y posiciones deterministas para ambos candidatos.

La comparación informa, tanto para calibración como para test, el número mínimo, mediano y máximo de muestras por variante. El Transformer solo puede superar la barrera de robustez si las 97 variantes tienen al menos **32 objetivos de calibración**. Si algún grupo no alcanza esa profundidad, la selección conservadora mantiene BPE-MLP y declara insuficiente la evidencia para promover el Transformer.

No cambia el conjunto de entrenamiento, el optimizador, la arquitectura, las licencias ni las particiones. El test sigue reservado para evaluación final y nunca se utiliza para seleccionar hiperparámetros.

## Pruebas

Las pruebas BPE-MLP y Transformer comprueban que las evaluaciones agrupadas por idioma y por variante consumen 32 muestras cuando el fixture ofrece longitud suficiente. Esto evita regresar al límite accidental de ocho muestras.

## Criterios de aceptación

- Área 2, integración y smoke de entrenamiento pasan.
- Ambos candidatos puntúan los mismos objetivos por grupo.
- Las 97 variantes aparecen en calibración y evaluación retenida.
- El informe acredita al menos 32 objetivos de calibración por variante o impide seleccionar el Transformer.
- Se comparan cross-entropy, perplejidad, exactitud siguiente-token y bits por byte con los mismos textos retenidos.
- Ningún candidato pasa a producción por el cambio de evaluación.

La mejora buscada es una selección más fiable del candidato que realmente generaliza; aumentar el número de métricas no equivale por sí solo a mejorar el modelo.
