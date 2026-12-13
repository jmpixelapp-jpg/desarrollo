# DATA-30 — candidato v1.4 con techo externo por idioma

**Fecha:** 2026-12-13  
**Ámbito:** exclusivamente `2/`  
**Estado:** implementación propuesta; entrenamiento y evaluación reales pendientes.

## Motivación basada en resultados

El candidato de dosis intermedia v1.3 consumió 48.000 muestras, con 9.606 externas licenciadas y 38.394 originales. Aun con menos muestras totales que v1.1, su proporción externa fue aproximadamente 20,0 % y falló gravemente la puerta de calibración: 39/97 variantes regresaron más de 0,02, la regresión máxima fue 0,81893 y la exactitud macro cayó 1,33 puntos porcentuales. Reducir el presupuesto total por idioma no controló directamente la proporción de muestras externas.

## Cambio de muestreo

Se incorpora la estrategia experimental `round-robin-by-base-language-family-with-external-ceiling-v7`:

- Conserva el presupuesto total por idioma base y la intercalación por variante/familia.
- Aplica un techo independiente de muestras de la familia `licensed-external` por idioma base.
- Cuando se alcanza el techo externo, completa la cuota con muestras `project-original` disponibles.
- No cambia la política de admisión, licencias, splits ni procedencia.
- El recibo verifica el techo externo para los 30 idiomas, incluyendo explícitamente cero cuando no hay fuente externa disponible.

El candidato `family-balanced-external-feed-external-ceiling-v1.4` conserva arquitectura, semilla, tasa de aprendizaje y épocas del candidato de familia equilibrada, con un máximo de 3.200 muestras por idioma, un techo externo de 256 por idioma y un techo de 2.048 por locale para permitir que los originales completen la cuota. El máximo teórico externo es 7.680 muestras, pero el valor real depende de la disponibilidad de fuentes y se verificará en el recibo.

## Pruebas

Se añadió una prueba multiidioma con dos variantes inglesas y dos francesas, originales propios y dos fuentes externas licenciadas (Tatoeba CC0 e IndicCorpV2). Exige 20 muestras por idioma, exactamente 3 externas como máximo por idioma (6 en total), relleno de las cuotas restantes con originales y rechazo de un techo negativo. Esto verifica que el límite no se reinicie por variante ni por identificador de fuente. La primera ejecución de integración que contiene la versión anterior de la prueba completó correctamente; la versión ampliada está pendiente de su propia ejecución en GitHub Actions.

## Criterio de aceptación

El candidato no se seleccionará por volumen. Debe superar la misma puerta de robustez por variante, conservar cobertura completa de 30 idiomas/97 variantes y compararse con el mismo conjunto reservado. Si falla, se mantiene el candidato de referencia. No se afirma todavía ninguna mejora ni aumento efectivo del entrenamiento.

## Límites

La implementación del sampler no incorpora datos nuevos. Solo cambia cómo se seleccionan ejemplos ya admitidos. El entrenamiento v1.4 solo se considerará realizado cuando un workflow complete la adquisición, el optimizador y la evaluación, y su recibo pruebe el consumo efectivo por fuente y por idioma.
