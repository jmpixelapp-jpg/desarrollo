# DATA-30 — profundidad estadística de evaluación BPE por variante

**Fecha:** 2026-12-11  
**Ámbito:** exclusivamente `2/`  
**Estado:** cambio de evaluación y ampliación del inventario BPE por idioma añadidos; smoke DATA-77 de CI superado; nueva ejecución externa pendiente.

## Problema medido

El informe externo anterior comparó BPE-MLP y BPE-Transformer sobre 30 idiomas y 97 variantes, pero varias evaluaciones por variante puntuaban solo **8 muestras**. En ese experimento, el Transformer obtuvo menor entropía cruzada macro y mejor pérdida global retenida, pero fue descartado porque 8 variantes superaban al MLP por más de 0,02 y una regresión máxima era 0,372.

Con ocho objetivos por grupo, la decisión por variante es sensible a la selección de posiciones y no ofrece suficiente evidencia para aplicar una barrera de regresión tan estricta. No es correcto rebajar la barrera; hay que mejorar la medición.

## Cambio

Las evaluaciones BPE-MLP y Transformer usan ahora hasta **64 objetivos por documento** en las comparaciones por idioma, variante, calibración y test retenido, manteniendo los mismos documentos y posiciones deterministas para ambos candidatos. El smoke DATA-77 confirmó 64 objetivos mínimos, medianos y máximos por cada una de las 97 variantes tanto en calibración como en test.

La comparación informa, tanto para calibración como para test, el número mínimo, mediano y máximo de muestras por variante. El Transformer solo puede superar la barrera de robustez si las 97 variantes tienen al menos **32 objetivos de calibración**. Si algún grupo no alcanza esa profundidad, la selección conservadora mantiene BPE-MLP y declara insuficiente la evidencia para promover el Transformer.

Además, se amplió el máximo de documentos BPE seleccionables de **192 a 512 por idioma base**. No se duplican documentos: el selector conserva el reparto entre las variantes exactas y las fuentes, y el optimizador mantiene los límites existentes de 1.600 muestras por idioma y 48.000 en total. El smoke DATA-77 solo tiene 1.522 documentos disponibles, por lo que no demuestra todavía cuánto aumentará el inventario BPE con las fuentes externas completas. Ese aumento se medirá con el siguiente recibo externo.\n\nNo cambia el optimizador ni las particiones o licencias; el aumento del límite solo permite seleccionar más documentos ya adquiridos y autorizados. El test sigue reservado para evaluación final y nunca se utiliza para seleccionar hiperparámetros.

## Pruebas

Las pruebas BPE-MLP y Transformer comprueban que las evaluaciones agrupadas por idioma y por variante consumen 32 muestras cuando el fixture ofrece longitud suficiente. Esto evita regresar al límite accidental de ocho muestras. La CI de smoke DATA-77 verificó las 97 variantes con 64 objetivos por grupo y seleccionó el Transformer como candidato experimental. En calibración, el Transformer obtuvo entropía cruzada macro de 5,379 por idioma y 5,431 por variante, frente a 5,919 y 5,967 del MLP; ninguna variante superó al MLP en regresión. En el test retenido agregado (3.120 objetivos, 6.479 bytes UTF-8), el Transformer obtuvo entropía cruzada 5,352 y 3,719 bits/byte, frente a 5,941 y 4,127 bits/byte del MLP. El test no intervino en la selección. Son resultados del smoke DATA-77, no prueba de calidad de producción ni sustituyen la ejecución externa completa.

## Criterios de aceptación

- Área 2, integración y smoke de entrenamiento pasan.\n- La siguiente ejecución externa acredita si la selección ampliada eleva documentos y muestras BPE realmente consumidos.
- Ambos candidatos puntúan los mismos objetivos por grupo.
- Las 97 variantes aparecen en calibración y evaluación retenida.
- El informe acredita al menos 32 objetivos de calibración por variante o impide seleccionar el Transformer.
- Se comparan cross-entropy, perplejidad, exactitud siguiente-token y bits por byte con los mismos textos retenidos.
- Ningún candidato pasa a producción por el cambio de evaluación.

La mejora buscada es una selección más fiable del candidato que realmente generaliza; aumentar el número de métricas no equivale por sí solo a mejorar el modelo.
