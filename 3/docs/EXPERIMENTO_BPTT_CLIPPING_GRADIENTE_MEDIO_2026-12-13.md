# Experimento COMPRENSIÓN-30 — clipping BPTT invariante al tamaño de supervisión

**Fecha:** 2026-12-13  
**Área:** 3 — motor neuronal secuencial propio  
**Rama:** `research/comprension30-bptt-mean-gradient-clipping-20261213`  
**Base:** PR #781 (que apila los cambios de fronteras y offsets explícitos)  
**Estado:** implementación y regresión añadidas; CI pendiente. No se ha ejecutado entrenamiento narrativo ni se han modificado checkpoints.

## Problema observado

En el optimizador BPTT por ventana, el motor acumulaba los gradientes de encoder recurrente y cabezas multitarea, calculaba la norma L2 de esa suma, aplicaba clipping y solo después dividía la actualización por `windowLabels`.

La actualización aplicada es un gradiente medio, pero el umbral de clipping operaba sobre el gradiente sumado. Por tanto, al duplicar etiquetas supervisadas idénticas dentro de la misma ventana, la norma crecía con el tamaño del lote y el factor de clipping cambiaba, aunque la dirección y el gradiente medio fueran iguales. El resultado podía depender del número de anotaciones repetidas, no de la señal media de entrenamiento.

## Hipótesis

Calcular la norma del gradiente medio —norma L2 del gradiente conjunto dividida por el número de etiquetas supervisadas de la ventana— antes del clipping global debe hacer que el paso de optimización sea invariante a duplicar supervisión idéntica dentro de la misma secuencia/ventana, sin cambiar el objetivo de pérdida ni separar artificialmente las ocho cabezas.

## Cambio funcional

- La norma registrada y comparada con `gradientClipNorm` ahora es `sqrt(sum(g²)) / windowLabels`.
- La actualización continúa aplicando `learningRate / windowLabels` al gradiente acumulado; por tanto, el clipping actúa sobre el mismo gradiente medio que define el paso de optimización.
- Se conserva una única norma global conjunta para input weights, recurrent weights, recurrent/carry biases y todas las cabezas supervisadas.
- El informe del checkpoint identifica `gradientClippingNormalization: "mean-per-supervised-example-v1"` y documenta que las normas son previas al clipping y corresponden al gradiente medio por etiqueta.
- Se añade una regresión que entrena el mismo span fuente con dos etiquetas por tarea y luego con copias exactas duplicadas en el mismo span. Con idéntica semilla y configuración, exige clipping activo y parámetros iguales para encoder y las ocho cabezas.

## Archivos modificados

- `3/src/narrative-neural-sequence-engine.ts`
- `3/tests/narrative-neural-sequence-engine.test.mjs`
- `3/docs/EXPERIMENTO_BPTT_CLIPPING_GRADIENTE_MEDIO_2026-12-13.md`
- `3/ESTADO_Y_PROGRESO.md`

## Datos, particiones y configuración

No se utilizaron corpus narrativos, paquetes externos, datos históricos en cuarentena, calibración ni test. La regresión emplea fixtures sintéticos solo para verificar una propiedad matemática del optimizador y activa `allowSyntheticTestData` exclusivamente en la prueba. Para activar clipping con el umbral mínimo permitido, cada tarea usa una distribución 15:1 de clases y `classLossWeightExponent=2`; las copias duplican todas las filas exactamente.

Configuración de la regresión: semilla `20261213`, `tokenSize=24`, `hiddenSize=8`, `maxTokens=16`, `bpttTokens=64`, `epochs=3`, `learningRate=0.025`, `gradientClipNorm=0.01`, `classLossWeightExponent=2`. Se comparan el lote original y el mismo lote duplicado exactamente, agrupado en un mismo span de continuidad.

## Validación y resultados

- Primera CI de Área 3: TypeScript aprobado; 3.117 pruebas aprobadas y una nueva regresión fallida porque el fixture balanceado no activaba clipping con el umbral 0,01. Se cambió a un fixture desbalanceado 15:1 con ponderación de clase explícita para probar la propiedad bajo clipping activo. La nueva CI está pendiente.
- Workflows transversales de esta revisión: pendientes.
- La nueva prueba debe verificar igualdad numérica de input/recurrent weights, recurrent/carry bias y pesos/bias de las ocho cabezas con tolerancia (10^{-12}), además de igualdad de normas y número de ventanas recortadas.
- No se ha ejecutado entrenamiento con narraciones humanas o corpus externos admitidos.
- No hay métricas anteriores/posteriores de comprensión ni cambio de checkpoint de producción. No se declara mejora neuronal demostrada.

## Limitaciones

La invariancia probada se limita a duplicaciones idénticas agrupadas en la misma ventana y con las mismas condiciones. No prueba invariancia al reordenamiento de obras, al cambio de particiones, a anotaciones contradictorias ni a ventanas BPTT distintas. El gradiente medio por etiqueta es la semántica prevista por el optimizador actual; si el diseño futuro usa ponderación por obra/span en lugar de por etiqueta, deberá definir otro denominador y otra prueba.

## Decisión provisional

Conservar si CI completa y la regresión matemática pasa. No integrar mientras los gates obligatorios de la rama base o esta nueva rama estén rojos. La mejora es una corrección de escala del optimizador y de reproducibilidad del entrenamiento, no una afirmación de mejor comprensión narrativa.

## Siguiente paso técnico

Después de CI, inspeccionar los gradientes retrieval→RNN y el denominador de sus actualizaciones para confirmar que el criterio de normalización por unidad de objetivo está documentado de forma coherente. Cuando haya secuencias humanas/licenciadas admitidas y adjudicadas, ejecutar comparación pareada del mismo checkpoint anterior/nuevo en recuperación de hechos antiguos, continuidad de personajes y causalidad por distancia entre spans, sin ajustar con el test.
