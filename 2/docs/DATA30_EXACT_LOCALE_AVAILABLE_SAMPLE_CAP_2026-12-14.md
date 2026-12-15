# DATA-30 — asignación exact-locale con límite por muestras disponibles (v1.6)

**Fecha:** 2026-12-14  
**Ámbito:** exclusivamente `2/`  
**Estado:** candidato y prueba sintética añadidos; CI y entrenamiento real pendientes.

## Motivo

La auditoría del checkpoint 49274809203 encontró que el candidato de caracteres usó entre 1.950 y 8.796 muestras por idioma (coeficiente de variación 0,47). El muestreador v4 equilibra familias dentro de cada etiqueta exacta, pero reparte un mínimo común: un idioma con menos textos puede hacer que los demás desperdicien muestras disponibles.

## Candidato v1.6 / estrategia v8

`family-balanced-exact-locale-available-cap-v1.6` conserva las colas por etiqueta exacta y los IDs de cada fuente, pero agrupa temporalmente esas colas por familia de procedencia dentro del idioma para distribuir el presupuesto disponible hasta el límite configurado de 3.200. Primero intercala etiquetas exactas dentro de cada familia y después intercala las familias. A diferencia de v4, no limita a todos los idiomas al tamaño del idioma con menos datos. La agrupación solo altera el orden de selección: no traslada registros, no cambia sus etiquetas regionales ni modifica su procedencia.

La selección conserva los IDs de fuente, y el entrenamiento falla si omite una fuente externa admitida o si una variante que dispone de ambas familias no recibe muestras de ambas. Dentro de cada idioma base, v8 conserva una cola identificada por etiqueta exacta y origen. Intercala las colas de variantes dentro de cada familia y luego las familias dentro del límite del idioma. Así, una fuente CC0 presente en `en` no se descarta prematuramente por una variante `en-US` más pequeña; y los registros `en-US` seleccionados siguen etiquetados como `en-US`, sin convertirse en `en`. El límite por cola se fija en 3.200 para que un idioma con una sola etiqueta exacta también pueda usar su presupuesto completo.

## Prueba

El test sintético compara dos idiomas con distinta cantidad disponible y dos etiquetas inglesas con capacidades desiguales: `en-US` aporta solo 10 muestras, mientras `en` dispone de suficientes para completar el presupuesto de 80. El test exige que el total inglés llegue a 80, que la muestra Tatoeba permanezca bajo `en` y que `en-US` no reciba muestras que no posee.

## Criterio de aceptación

No se seleccionará el candidato por volumen. Debe pasar calibración y el mismo gate de robustez por 97 variantes, incluidas tasas de regresión, máximo deterioro individual y peor decil. Hasta que la corrida real publique muestras consumidas, comparación retenida y el gate completo, v1.6 es solo una hipótesis evaluable.
