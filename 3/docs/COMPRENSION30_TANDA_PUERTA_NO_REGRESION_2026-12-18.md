# COMPRENSIÓN-30 — puerta de no-regresión para adaptación de memoria

Fecha: 2026-12-18

## Motivo medido

La ejecución DATA-77 #5074 del head padre `364ae1ee99fa3bcabce813501161c756dd66cd5d` completó el entrenamiento de memoria y el reentrenamiento de las ocho cabezas, pero mostró un intercambio importante en el holdout de desarrollo con etiquetas débiles:

| Métrica de memoria | Codificador base | Adaptado | Delta |
|---|---:|---:|---:|
| Exactitud de consulta | 45,12 % | 37,26 % | -7,86 pp |
| Exactitud balanceada | 48,40 % | 56,94 % | +8,55 pp |
| Recall de consultas respondibles | 48,92 % | 20,80 % | -28,12 pp |
| Recall de consultas no respondibles | 47,87 % | 93,09 % | +45,21 pp |
| MRR de consultas respondibles | 94,93 % | 93,93 % | -1,00 pp |

La mejora de exactitud balanceada proviene principalmente de una abstención mucho más agresiva y no compensa la pérdida de recuperación de consultas respondibles. La pérdida de recuperación baja de 1,9482 a 0,7817, pero esa reducción tampoco demuestra una mejora de comprensión.

La calibración previa a la adaptación tenía recall respondible 58,97 % y recall no respondible 48,28 %; la adaptación calibrada obtuvo 25,64 % y 94,25 %, respectivamente. Son diagnósticos sobre etiquetas débiles generadas por reglas, no anotación humana ni evaluación gold.

## Implementación en esta rama

- Se añade `assessNarrativeNeuralCalibrationNonRegression`, una puerta que compara puntuaciones calculadas exclusivamente con calibration.
- La puerta exige que las métricas macro principales y las métricas por cada una de las ocho cabezas no empeoren más de 1 punto porcentual: F2/recall positivo, exactitud balanceada y macro-F1.
- El pipeline reentrena las cabezas sobre el codificador adaptado, pero solo adopta ese checkpoint compartido si supera la puerta.
- Si el candidato falla, conserva las ocho cabezas del codificador base y mantiene el codificador de memoria adaptado como artefacto separado, emparejado con su propio recuperador.
- La compatibilidad de artefactos comprueba explícitamente ambas configuraciones permitidas: codificador compartido adaptado o clasificador base preservado más memoria adaptada aislada.
- Se añaden pruebas unitarias para regresión localizada en una cabeza, variaciones dentro de tolerancia e invalidación de tolerancias.

## Validación y límites

La implementación y las pruebas se han añadido a la rama `comprension30/calibration-nonregression-gate-20261218`. La ejecución CI de esta nueva revisión está pendiente; no se atribuyen aún resultados a este cambio.

El gate usa solo calibration y no inspecciona test para elegir el checkpoint. No convierte etiquetas débiles en gold, no prueba comprensión humana y no garantiza que el recuperador de memoria aislado mejore. El siguiente entrenamiento debe publicar las métricas comparables del codificador base y del adaptado, el resultado de la puerta, las ocho métricas por tarea y los deltas del holdout. La producción sigue deshabilitada.
