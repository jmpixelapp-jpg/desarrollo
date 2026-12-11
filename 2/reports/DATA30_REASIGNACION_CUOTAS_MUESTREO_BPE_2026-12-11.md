# DATA-30 — reasignación del presupuesto de muestreo BPE entre variantes

**Fecha:** 2026-12-11  
**Ámbito:** exclusivamente `2/`  
**Estado:** implementación y prueba unitaria añadidas; smoke de GitHub Actions pendiente de confirmar.

## Problema reproducible

El muestreador del candidato BPE calculaba una cuota inicial como `ceil(maxSamples / locales)` y se detenía al alcanzar esa cuota por locale. Cuando uno o más locales tenían menos muestras disponibles que la cuota, las posiciones restantes quedaban sin reasignar. Por ejemplo, con un presupuesto global de 120 muestras y tres locales con disponibilidades de 5, 100 y 100, el algoritmo anterior seleccionaba solo 85 muestras (5 + 40 + 40).

La limitación era especialmente relevante para DATA-30: el conjunto presenta cobertura desigual entre idiomas y variantes. El algoritmo desaprovechaba muestras útiles de locales con mayor disponibilidad sin obtener ningún beneficio adicional para los locales escasos.

## Corrección aplicada

En `scripts/neural-subword-language-model.mjs` se sustituyó la cuota fija por una asignación round-robin dinámica:

1. Se conserva el intercalado determinista por fuente dentro de cada locale.
2. Cada ronda toma como máximo una muestra por locale disponible.
3. Cuando un locale agota sus muestras, su cuota no utilizada queda disponible para los demás.
4. Ningún locale supera `perLocaleSampleLimit`.
5. El proceso termina al agotar `maxSamples` o cuando todos los locales alcanzan su límite o se quedan sin muestras.

La nueva estrategia queda registrada como `round-robin-by-locale-with-underfilled-quota-reallocation-and-source-interleave-bpe-v2`. Afecta tanto al candidato BPE-MLP como al Transformer BPE porque ambos comparten el constructor de muestras. No cambia la arquitectura, el optimizador, las particiones ni los datos.

## Prueba de regresión

Se añade una prueba sintética al archivo `tests/neural-subword-language-model.test.mjs` con tres locales: uno escaso y dos con abundancia suficiente. La prueba exige:

- uso exacto del presupuesto de 120 muestras;
- consumo de las cinco muestras disponibles en el locale escaso;
- reparto de las 115 restantes entre los otros dos locales con diferencia máxima de una muestra;
- conservación del registro de procedencia locale+fuente.

El fixture solo utiliza documentos `split=train`. No añade texto fuente al repositorio.

## Interpretación y límites

Este cambio mejora el aprovechamiento del presupuesto de entrenamiento y la eficiencia del muestreo; **no demuestra por sí mismo una mejora de pérdida, perplejidad, precisión o comprensión**. Los resultados de calidad solo podrán actualizarse tras ejecutar el smoke y comparar calibración/test con la misma configuración y particiones. El modelo de referencia de caracteres permanece intacto y sigue siendo la referencia principal hasta superar las compuertas de no regresión.

## Validación pendiente

- [ ] Prueba unitaria de reasignación de cuotas.
- [ ] Smoke de entrenamiento DATA-77 en GitHub Actions.
- [ ] Suite de integración de carpeta 2.
- [ ] Revisar métricas macro y mínimos por idioma/variante; no promover automáticamente BPE ni Transformer.
