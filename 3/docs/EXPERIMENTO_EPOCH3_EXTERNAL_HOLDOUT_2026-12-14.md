# COMPRENSIÓN-30 — ablación controlada de tres épocas en holdout externo

**Fecha:** 2026-12-14  
**PR:** #822  
**Modelo:** RNN Elman propio, v0.8.1  
**Decisión:** rechazar tres épocas; conservar dos.

## Problema e hipótesis

La memoria narrativa obtuvo recall positivo 0 en el test externo, pese a que la calibración japonesa mostró recall 0,917. Se planteó que dos épocas podían dejar el RNN insuficientemente optimizado y que una tercera época mejoraría la representación recurrente.

## Comparación

Se compararon dos ejecuciones sobre la misma release externa fijada de Wikisource (61 páginas, 35 obras), idénticos work splits, mismos IDs de ejemplos, seed 3012026 y parámetros restantes:

- 2.495 ejemplos de entrenamiento, 179 de calibración y 232 de test.
- 31 obras train, 1 calibration y 3 test.
- Test con 232 ejemplos; memoria tiene 52 ejemplos y 16 positivos weak-label.
- 30 idiomas base y 30 tags exactos representados; no equivale a cobertura de 97 variantes.
- tokenSize=24, hiddenSize=16, maxTokens=96, learningRate=0,025, gradientClipNorm=1000, classLossWeightExponent=0,5.
- En ambos runs se compararon recent-tail-v1 y global-plus-recent-v2; el brazo de ablación cue-only mantuvo los mismos IDs, seed e hiperparámetros.
- La única variable cambiada fue epochs: 2 frente a 3 en ambos candidatos de muestreo y en el brazo cue-only.

El presupuesto de la ejecución de tres épocas fue 1.379.635.200 operaciones de un máximo de 1.500.000.000; conservó la ventana de 96 tokens (94 de texto más 2 tokens de idioma/variante).

## Resultados

| Métrica | 2 épocas | 3 épocas |
|---|---:|---:|
| Pérdida final train | 0,66232 | 0,65712 |
| Accuracy train weak-label | 0,70982 | 0,72385 |
| Accuracy test weak-label | 0,53879 | 0,50000 |
| Recall positivo memoria | 0,000 | 0,000 |
| F1 positivo memoria | 0,000 | 0,000 |
| Balanced accuracy memoria | 0,47222 | 0,47222 |
| Macro-task balanced F1 calibration | 0,67226 | 0,68694 |

La tercera época redujo la pérdida de entrenamiento y elevó su accuracy, pero no mejoró la memoria ni la generalización: el accuracy total del test cayó 3,88 puntos porcentuales. El test de referencia cayó de 0,6818 a 0,3182; causalidad mantuvo accuracy 0,4032 y su recall positivo bajó de 0,6154 a 0,5769. El aumento de ajuste en calibration no se transfirió al test.

La ablación de etiquetas de memoria también quedó sin efecto: el brazo combinado entrenó con 71 positivos y el cue-only con 14, pero ambos obtuvieron exactamente recall 0, F1 0 y balanced accuracy 0,47222 en los mismos 52 ejemplos de test.

La ablación de muestreo sí cambió entradas: 652/664 ejemplos con historial previo tuvieron secuencias distintas y hubo 13.324 posiciones de token diferentes. Aun así, las métricas del test y las métricas del optimizador fueron idénticas entre recent-tail-v1 y global-plus-recent-v2. No hay evidencia de beneficio por el muestreo global.

## Interpretación y limitaciones

- La tercera época aumenta el ajuste a train/calibration, pero no la generalización a obras retenidas.
- El modelo no recupera positivos de memoria en test, incluso cuando la supervisión de entrenamiento se amplía con anclas léxicas del contexto anterior.
- Calibration procede únicamente de ja/ja; test procede de bn/bn, th/th y zh/zh. Los umbrales globales transfieren entre idiomas sin calibración específica y el resultado no permite separar completamente cambio de representación y cambio de distribución.
- Las etiquetas son weak labels léxicas/estructurales, no gold humano.
- Character, event y temporal no tienen positivos en el test; reference solo tiene tres positivos. No son validaciones suficientes.
- La evidencia no demuestra comprensión humana ni calidad semántica generalizable.

## Decisión y siguiente paso

**Rechazar tres épocas y restaurar dos**, porque el modelo de tres épocas no mejora memoria y empeora el resultado agregado del mismo test. Se añade una prueba del presupuesto externo real: con 2.495 ejemplos y tres bloques de tres épocas, el cálculo conserva 96 tokens dentro del límite de operaciones.

Siguiente investigación: medir discriminación independiente del umbral (ROC-AUC y average precision) por tarea/idioma, y después probar un mecanismo neuronal de recuperación de estados del contexto anterior. No ajustar umbrales con test ni volver a aumentar épocas sin una hipótesis nueva. Ampliar la evaluación gold humana y el número de obras independientes por idioma antes de afirmar generalización.
