# COMPRENSIÓN-30 — ablation de ventanas cortas para memoria y causalidad

**Fecha:** 2026-12-11  
**Estado:** experimento rechazado; código de entrenamiento revertido.

## Hipótesis

La supervisión DATA-77 tenía muy pocos positivos para memoria (10) y causalidad (6). Se probó añadir ventanas locales más cortas y solapadas exclusivamente a ejemplos positivos de entrenamiento de esas dos tareas: 240 caracteres, stride 120, máximo 3 ventanas por documento. Calibración y test permanecieron a nivel documento y no se modificaron.

## Ejecuciones

- Baseline DATA-77 #2307, commit `e2765c5`, artifact 16524649802.
- Ablación #2314, commit `8fbec05`, artifact 16525795742.
- Ambos: 457 documentos train, 187 calibration, 1.296 test; 10.368 ejemplos de evaluación; mismo test, mismo modelo base y misma semilla.
- Baseline: 3.686 ejemplos train, 30 ventanas débiles adicionales.
- Ablación: 3.704 ejemplos train, 48 ventanas débiles adicionales; de ellas 13 memory y 5 causal.
- Los informes agregados se publicaron; los checkpoints privados se eliminaron al finalizar cada workflow.

## Test por tarea

| Tarea | Baseline F2 | Ablación F2 | Baseline F1 | Ablación F1 |
|---|---:|---:|---:|---:|
| Personajes | 0,1059 | 0,1099 | 0,1538 | 0,1176 |
| Memoria | 0,0000 | 0,0000 | 0,0000 | 0,0000 |
| Acontecimientos | 0,2750 | 0,1891 | 0,1818 | 0,1441 |
| Diálogo | 0,3017 | 0,3724 | 0,2013 | 0,2181 |
| Referencias | 0,5678 | 0,6029 | 0,5181 | 0,5234 |
| Temporalidad | 0,3781 | 0,1367 | 0,2518 | 0,1455 |
| Causalidad | 0,0709 | 0,0939 | 0,0782 | 0,1098 |
| Coherencia | 0,2935 | 0,0714 | 0,2027 | 0,0870 |

## Decisión

Se rechaza la configuración. La causalidad subió modestamente, pero memoria no aprendió a predecir positivos y hubo regresiones importantes en temporalidad, coherencia y acontecimientos. Diálogo y referencias mejoraron, pero no compensan las pérdidas. La precisión de personajes también cayó sustancialmente.

No se ajustarán más hiperparámetros usando estos resultados de test. La próxima hipótesis debe abordar la calidad/estructura de supervisión de memoria y causalidad, no aumentar mecánicamente ventanas débiles. Hace falta evaluación independiente humana para medir recuperación de hechos y relaciones causales reales; las métricas de este informe son concordancia con etiquetas débiles.

## Reversión

Se revirtió el uso de ventanas específicas de memoria/causalidad y se restauró el muestreador genérico. Se conserva por separado la corrección de continuidad que mantiene límites de capítulo y reparte el historial entre capítulos anteriores. La capacidad genérica de memoria entre capítulos queda pendiente de entrenamiento con el paquete multicapítulo y evaluación específica.
