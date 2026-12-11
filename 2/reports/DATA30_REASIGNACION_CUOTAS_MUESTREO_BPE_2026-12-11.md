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

- [x] Prueba unitaria de reasignación de cuotas: incluida en `tests/neural-subword-language-model.test.mjs` y ejecutada por la suite de carpeta 2.
- [x] Build/type-check de carpeta 2 en GitHub Actions.
- [x] Suite de pruebas de carpeta 2 en la ejecución Área 2–3.
- [ ] Smoke de entrenamiento DATA-77 que ejercite el candidato BPE actualizado (no se ha confirmado en esta PR).
- [ ] Revisar nuevas métricas macro y mínimos por idioma/variante; no promover automáticamente BPE ni Transformer.

## Resultado de validación CI — 2026-12-11

- Pull request: [#690](https://github.com/jmpixelapp-jpg/desarrollo/pull/690).
- [Área 2–3 narrative integration, run 48731357343](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48731357343): build de carpeta 2 y carpeta 3 completados con `success`; auditoría de unión del corpus externo, preparación/auditoría de intake, calidad del corpus original, solapamiento externo y suite de pruebas de carpeta 2 completadas con `success`. La auditoría de QA original 30/97 también terminó correctamente. En la última consulta, la suite de carpeta 3 estaba en ejecución.
- [Cross-area contract integration, run 48731357249](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48731357249): builds independientes de carpetas 1, 2 y 3, verificación de recursos originales e interpretación de borradores completados con `success`; en la última consulta estaba ejecutando la suite de carpeta 1.
- No se registra todavía conclusión global de ambos workflows ni una nueva comparación de entrenamiento/evaluación BPE. El smoke de entrenamiento DATA-77 no se cuenta como ejecutado por esta PR.
- La PR permanece abierta y sin fusionar. No se ha modificado `main` ni ninguna ruta fuera de `2/`.


### Cierre de la integración Área 2–3

La ejecución [48731357343](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48731357343) terminó con **success**. Además del build y la suite de carpeta 2, también finalizaron correctamente la suite de carpeta 3 y las pruebas reales de integración Folder 2 → Folder 3. El commit de código probado fue `a7c82951419dc1efe33ca130e739f3df022bd374`; el cambio posterior en el informe solo documenta los resultados y no altera código ni pruebas.


## Segunda ronda CI — 11 de diciembre de 2026

La versión ampliada de esta rama también pasó:

- [DATA-30 autoregressive neural LM smoke, run 48732312199](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48732312199): `success`; ejecutó MLP y Transformer BPE con entrenamiento original DATA-77, 30 idiomas y 97 variantes.
- [Área 2–3 integration, run 48732312118](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48732312118): la suite de carpeta 2 terminó con **1.447/1.447 pruebas aprobadas**, cero fallos; también terminaron con éxito la suite de carpeta 3 y la integración real carpeta 2 → carpeta 3.
- La prueba BPE de reasignación de cuotas y la prueba UTF-8 bits/byte de ambos modelos constan como pruebas aprobadas en la suite.
- El build/type-check de las carpetas 2 y 3 y las auditorías de unión externa, intake, integridad y solapamiento también terminaron correctamente.
- La integración transversal de las carpetas 1/2/3 seguía ejecutándose en la última lectura; no se declara éxito global antes de su conclusión.

La revalidación de entrenamiento fue DATA-77-only y, por tanto, no reentrenó BPE con Tatoeba ni Wikisource. La compuerta de aporte externo ya está implementada y exige que cada fuente externa admitida aporte muestras a los gradientes en el próximo flujo de entrenamiento externo.


## Cierre final de integración — 2026-12-11

[Área 2–3 run 48733085530](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48733085530) finalizó con `success`: build de carpetas 2 y 3, auditorías de fuentes/integridad y solapamiento, **1.450/1.450 pruebas de carpeta 2**, suite de carpeta 3 e integración Folder 2 → Folder 3. La suite de carpeta 2 incluye las pruebas de reasignación de cuotas, bits/byte UTF-8 y las tres pruebas de la compuerta de procedencia externa. El smoke [48733085562](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48733085562) también concluyó `success`, entrenando ambos candidatos con DATA-77 original. No se hizo un nuevo reentrenamiento externo en esta ejecución.
