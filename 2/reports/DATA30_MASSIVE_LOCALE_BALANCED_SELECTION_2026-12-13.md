# DATA-30 — selección de checkpoints MASSIVE equilibrada por locale

**Fecha:** 2026-12-13  
**Ámbito:** exclusivamente `2/`  
**PR:** [#797](https://github.com/jmpixelapp-jpg/desarrollo/pull/797)  
**Estado:** implementación y pruebas añadidas; entrenamiento comparativo pendiente de CI.

## Problema medido

El entrenador MASSIVE ya aplica ponderación de clases y locales durante el gradiente, y reporta métricas por locale. Sin embargo, la selección del mejor epoch y del exponente de corrección posterior priorizaba la macro-F1 agregada por clases sobre todas las filas. Un locale con muchos más ejemplos podía, por tanto, pesar más en las decisiones de checkpoint que un locale de bajo volumen, pese a que el objetivo de DATA-30 requiere cobertura multilingüe equilibrada.

El recibo anterior, [entrenamiento MASSIVE del 12-12](DATA30_MASSIVE_AUXILIARY_TRAINING_2026-12-12.md), registró 333.906 ejemplos de entrenamiento por cabeza; 29 locales/28 idiomas; intent test accuracy 43,4385 % y macro-F1 0,393017. En presencia de tipos de slot, el macro-F1 test fue 0,172835. Tamil, hindi, bengalí, japonés y hebreo aparecieron entre los grupos más débiles. La repetición anterior no había demostrado una mejora incremental.

## Cambio aplicado en el entrenador

`train-massive-intent-neural-head.mjs` ahora calcula `macroLocaleF1` como la media aritmética de macro-F1 de los locales con ejemplos evaluables:

- Cada locale evaluado aporta el mismo peso, independientemente de su número de filas.
- Los locales sin ejemplos en un split se excluyen del promedio, sin inventar una métrica.
- El checkpoint se selecciona primero por macro-F1 equilibrada por locale; la macro-F1 global y la entropía cruzada actúan como desempates.
- La calibración posterior usa el mismo orden y permanece restringida a validation.
- El split test no participa en selección, calibración ni early stopping; se evalúa después de fijar el checkpoint.

El recibo registra `checkpointSelectionMetric=equal-weight-macro-f1-over-evaluated-locales`, y el historial por epoch contiene la métrica nueva.

## Pruebas añadidas

`train-massive-intent-neural-head.test.mjs` añade comprobaciones para:
- Igualdad de peso entre un locale con 9.000 filas y otro con 90.
- Exclusión de un locale cuyo split no tiene ejemplos.
- Rechazo de entradas vacías, sin soporte o con macro-F1 inválida.

## Validación y criterio de impacto

El PR cambia únicamente dos archivos de código/pruebas y este informe, todos bajo `2/`. El workflow existente MASSIVE adquiere el archivo público oficial, mantiene CC BY 4.0 y atribución, entrena con el split train, selecciona con validation y mide el test reservado.

La aceptación requiere:
1. Pruebas automatizadas en verde.
2. Una ejecución nueva del entrenamiento MASSIVE y su recibo completo.
3. Comparación con el run anterior usando el mismo split de origen.
4. Inspección de macro-F1, exactitud y cobertura por los 29 locales/28 idiomas, además de las métricas globales.
5. Ningún empeoramiento desproporcionado en los idiomas de menor volumen.

**No se afirma todavía una mejora de calidad.** Este cambio optimiza la selección del clasificador auxiliar de intenciones de MASSIVE; no añade registros al corpus generativo, no cambia el LM autoregresivo/BPE ni demuestra comprensión narrativa o cobertura externa de 30 idiomas y 97 variantes. MASSIVE sigue limitado a supervisión auxiliar de clasificación de intención y presencia de tipos de slot.
