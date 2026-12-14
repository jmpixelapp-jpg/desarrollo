# DATA-30 — asignación exact-locale con límite por muestras disponibles (v1.6)

**Fecha:** 2026-12-14  
**Ámbito:** exclusivamente `2/`  
**Estado:** candidato y prueba sintética añadidos; CI y entrenamiento real pendientes.

## Motivo

La auditoría del checkpoint 49274809203 encontró que el candidato de caracteres usó entre 1.950 y 8.796 muestras por idioma (coeficiente de variación 0,47). El muestreador v4 equilibra familias dentro de cada etiqueta exacta, pero reparte un mínimo común: un idioma con menos textos puede hacer que los demás desperdicien muestras disponibles.

## Candidato v1.6 / estrategia v8

`family-balanced-exact-locale-available-cap-v1.6` mantiene el equilibrio de fuentes en cada locale exacto, y después asigna a cada idioma sus muestras disponibles hasta el límite configurado de 3.200. A diferencia de v5/v6, no agrupa ni traslada muestras entre variantes regionales. A diferencia de v4, no limita a todos los idiomas al tamaño del idioma con menos datos.

La selección conserva los IDs de fuente, y el entrenamiento falla si omite una fuente externa admitida o si una variante que dispone de ambas familias no recibe muestras de ambas.

## Prueba

El test sintético compara dos idiomas con distinta cantidad disponible: el idioma con más datos obtiene su presupuesto configurado y el idioma pequeño consume todo lo que tiene disponible; el total no se reduce al mínimo común. También comprueba que los ejemplos Tatoeba de `en` no aparecen en `en-US`.

## Criterio de aceptación

No se seleccionará el candidato por volumen. Debe pasar calibración y el mismo gate de robustez por 97 variantes, incluidas tasas de regresión, máximo deterioro individual y peor decil. Hasta que la corrida real publique muestras consumidas, comparación retenida y el gate completo, v1.6 es solo una hipótesis evaluable.
