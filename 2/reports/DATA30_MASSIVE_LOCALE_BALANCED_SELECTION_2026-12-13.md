# DATA-30 — selección de checkpoints MASSIVE equilibrada por locale

**Fecha:** 2026-12-14  
**Ámbito:** exclusivamente `2/`  
**PR:** [#797](https://github.com/jmpixelapp-jpg/desarrollo/pull/797)  
**Estado experimental:** ejecución y pruebas completadas; no se demuestra mejora en el test reservado. Mantener la propuesta sin integrar mientras se investiga.

## Problema e hipótesis

El entrenador aplicaba ponderación de clases y locales durante el gradiente, pero la selección de checkpoint y la calibración posterior daban prioridad a la macro-F1 global por filas. La hipótesis era que seleccionar por macro-F1 con igual peso por locale mejoraría la generalización entre idiomas con volúmenes distintos sin degradar el rendimiento agregado.

## Cambio implementado

- `train-massive-intent-neural-head.mjs` calcula macro-F1 por locale con igual peso para cada locale que tiene ejemplos evaluables.
- La selección de epoch prioriza esa métrica; macro-F1 global y entropía cruzada son desempates.
- La calibración posterior utiliza el mismo criterio y solo validation.
- El test reservado no participa en selección, calibración ni early stopping.
- `train-massive-slot-presence-neural-head.mjs` incorpora `selectSlotThresholdMap`: valida cobertura idéntica de claves y umbrales finitos, y conserva la forma mapa slot→umbral al aplicar el fallback agrupado.
- Las pruebas cubren locales desbalanceados, splits vacíos, mapas completos/incompletos, fallback aceptado/rechazado y umbrales inválidos.

## Incidencia funcional detectada y corregida

La primera ejecución comparativa falló después de adquirir los datos y antes de publicar el modelo. Al rechazar la compuerta de validación, el fallback pasaba un array donde la inferencia posterior esperaba un mapa indexado por el nombre del slot; la lectura devolvía `undefined`. La corrección preserva y valida el mapa agrupado. La ejecución posterior terminó correctamente y publicó artefactos agregados; el texto fuente y el staging privado se eliminaron al finalizar.

## Condiciones de comparación

- Fuente: Amazon MASSIVE 1.1, licencia CC BY 4.0, atribución conservada.
- SHA-256 de archivo de origen en ambos runs: `4cba5faa11c71437928e17cb1b9b3d8b8e727e7ea363a3a9a8045e19c0491577`.
- Particiones idénticas: train 333.906; validation 58.957; test 86.246.
- Cobertura de la fuente: 29 locales exactos y 28 idiomas base; no representa 30 idiomas ni 97 variantes.
- Semilla y configuración de entrenamiento: idénticas; 10 epochs máximos, mejor epoch 10 para intención. La cabeza de slots conservó mejor epoch 9.
- Runs: baseline [#48995017724](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48995017724); nuevo [#49196710588](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49196710588).
- Ambos workflows completaron adquisición, pruebas, entrenamiento, verificación, publicación de artefactos agregados y limpieza privada.

## Resultado: intención

| Métrica | Baseline | Nuevo | Delta |
|---|---:|---:|---:|
| Validation accuracy | 0,425751 | 0,425547 | -0,000204 |
| Validation macro-F1 | 0,390490 | 0,390406 | -0,000084 |
| Validation macro-F1 locale | 0,386232 | 0,386983 | +0,000751 |
| Test accuracy | 0,434385 | 0,433759 | -0,000626 |
| Test macro-F1 | 0,393017 | 0,391755 | -0,001262 |
| Test cross-entropy | 2,187241 | 2,188342 | +0,001101 |
| Test macro-F1 locale | 0,389393 | 0,388886 | -0,000508 |

La selección por locale mejoró la métrica correspondiente en validation, pero el promedio por locale del test bajó ligeramente y también descendieron exactitud y macro-F1 globales. Hubo variación entre locales: Tamil mejoró (+0,006205 de macro-F1), mientras que Bengali (-0,006080), Arabic (-0,003807), Hindi (-0,003551) y otros locales retrocedieron. No hay evidencia suficiente de una mejora generalizable ni de una reducción consistente de la brecha lingüística.

El exponente de corrección posterior seleccionado cambió de 1,0 a 0,75. No se ajustó usando el test.

## Resultado: presencia de slots

La cabeza multietiqueta conservó exactamente los resultados baseline:

| Métrica test | Baseline | Nuevo |
|---|---:|---:|
| Macro-F1 | 0,172835 | 0,172835 |
| Micro-F1 | 0,241455 | 0,241455 |
| Micro-precision | 0,178134 | 0,178134 |
| Micro-recall | 0,374624 | 0,374624 |
| Exact-set accuracy | 0,165874 | 0,165874 |
| Binary cross-entropy | 0,375806 | 0,375806 |

Por tanto, la corrección del mapa de umbrales resolvió el fallo funcional y permitió completar el workflow, pero no mejoró la capacidad de predicción de slots.

## Decisión

**No aceptar como mejora neuronal demostrada.** Mantener la PR como experimento no integrado. No seleccionar por locale en producción solo porque la métrica de validation haya subido: el test independiente no confirmó la hipótesis. La corrección de la estructura mapa/array debe conservarse como arreglo de un fallo real si se separa de la propuesta de selección.

## Siguiente experimento

Investigar por qué la macro-F1 por locale de validation no predice el test: desglosar cambios por clase y locale, inspeccionar estabilidad de selección entre epochs y medir sensibilidad a la corrección posterior sin consultar el test para ajustar. Diseñar un experimento posterior con una sola variable de selección, mismo split y comparación de no-regresión predefinida. Mantener MASSIVE como supervisión auxiliar de intención/slots; no usarlo como corpus narrativo, gold ni evidencia de cobertura DATA-30 30/97.
