# DATA-30 — profundidad estadística de evaluación BPE por variante

**Fecha:** 2026-12-11  
**Ámbito:** exclusivamente `2/`  
**Estado:** evaluación profunda, cap de documentos y recuperación del rendimiento de muestreo BPE en implementación/CI; no se considera un aumento de capacidad hasta que la nueva ejecución externa confirme más muestras consumidas y métricas no regresivas.

## Problema medido

El informe externo anterior comparó BPE-MLP y BPE-Transformer sobre 30 idiomas y 97 variantes, pero varias evaluaciones por variante puntuaban solo **8 muestras**. En ese experimento, el Transformer obtuvo menor entropía cruzada macro y mejor pérdida global retenida, pero fue descartado porque 8 variantes superaban al MLP por más de 0,02 y una regresión máxima era 0,372.

Con ocho objetivos por grupo, la decisión por variante es sensible a la selección de posiciones y no ofrece suficiente evidencia para aplicar una barrera de regresión tan estricta. No es correcto rebajar la barrera; hay que mejorar la medición.

## Cambio

Las evaluaciones BPE-MLP y Transformer usan ahora hasta **64 objetivos por documento** en las comparaciones por idioma, variante, calibración y test retenido, manteniendo los mismos documentos y posiciones deterministas para ambos candidatos. El smoke DATA-77 confirmó 64 objetivos mínimos, medianos y máximos por cada una de las 97 variantes tanto en calibración como en test.

La comparación informa, tanto para calibración como para test, el número mínimo, mediano y máximo de muestras por variante. El Transformer solo puede superar la barrera de robustez si las 97 variantes tienen al menos **32 objetivos de calibración**. Si algún grupo no alcanza esa profundidad, la selección conservadora mantiene BPE-MLP y declara insuficiente la evidencia para promover el Transformer.

Además, se amplió el máximo de documentos BPE seleccionables de **192 a 512 por idioma base**. No se duplican documentos: el selector conserva el reparto entre las variantes exactas y las fuentes, y el optimizador mantiene los límites existentes de 1.600 muestras por idioma y 48.000 en total. El smoke DATA-77 solo tiene 1.522 documentos disponibles, por lo que no demuestra todavía cuánto aumentará el inventario BPE con las fuentes externas completas. Ese aumento se medirá con el siguiente recibo externo.\n\nNo cambia el optimizador ni las particiones o licencias; el aumento del límite solo permite seleccionar más documentos ya adquiridos y autorizados. El test sigue reservado para evaluación final y nunca se utiliza para seleccionar hiperparámetros.


## Resultado externo de 2026-12-11 y cuello de botella encontrado

La ejecución externa posterior a la ampliación del cap seleccionó **5.636 documentos BPE**, frente a 3.892 en la ejecución externa anterior (44,8 % más documentos seleccionados). Sin embargo, el optimizador solo consumió **18.450 muestras**, 615 por idioma. La ejecución anterior había registrado 22.728 muestras. Por tanto, el aumento de documentos no produjo por sí solo más actualizaciones útiles: más documentos añadidos eran cortos después de tokenizar, y la cuota balanceada quedó limitada por la disponibilidad del idioma más débil.

En esa misma ejecución, el Transformer fue seleccionado como candidato experimental robusto: 64 objetivos en cada grupo de calibración/test (97/97 variantes), 4 variantes con regresión superior a 0,02 y regresión máxima de 0,1353, por debajo de la barrera de 0,25. En test retenido obtuvo entropía cruzada 5,1600 y 3,6733 bits/byte frente a 5,6516 y 4,0232 del MLP. No se ha promovido a producción.

## Recuperación de muestras BPE

Para que la ampliación de documentos se traduzca en aprendizaje efectivo, los dos candidatos aumentan las posiciones objetivo por documento de **12 a 64**, seleccionadas de forma determinista y espaciada a lo largo del texto BPE. Se conserva el techo de **1.600 muestras por idioma** y **48.000 globales**. También se corrige el reparto entre variantes: antes el techo de cada locale dependía de dividir el presupuesto global entre las 97 etiquetas, lo que podía limitar a idiomas con solo dos variantes a menos de su cuota común. Ahora la cuota local se calcula dividiendo el presupuesto del propio idioma entre sus variantes exactas; el intercalado por fuente y variante continúa y los techos global/base-language impiden exceder 48.000/1.600. No se clonan ni duplican textos, no se aumenta el peso de idiomas con más variantes y no se elimina la regla que limita el presupuesto común a la disponibilidad del idioma más débil.

El recibo registra ahora, por modelo, documentos seleccionados por idioma, tokens BPE disponibles por idioma, muestras candidatas disponibles antes de la cuota balanceada, cuota común efectiva y muestras que realmente recibe el optimizador. Esto permite distinguir falta de textos, textos demasiado cortos y límites de muestreo.

Una prueba de fixture verifica que, con documentos largos y dos idiomas equilibrados, aumentar de 12 a 64 posiciones eleva las muestras candidatas de 48 a 256 por idioma sin sobrepasar el límite ni alterar la paridad. **La mejora en el corpus externo aún está pendiente de una ejecución CI completa**; no se declara hasta que su recibo muestre el aumento efectivo y las evaluaciones por idioma/variante no regresen.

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
