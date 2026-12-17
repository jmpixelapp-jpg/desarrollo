# DATA-202 — Línea base neuronal observada en DATA-77

**Tipo de evidencia:** ejecución real de entrenamiento en una rama de PR abierta, no una ejecución del nuevo feed DATA-201 y no un checkpoint integrado en main.
**PR:** [#946 — corregir partición del fixture de contradicción](https://github.com/jmpixelapp-jpg/desarrollo/pull/946), estado observado: abierta/no fusionada.
**Workflow:** [COMPRENSIÓN-30 neural multitask training — DATA-77 baseline, ejecución #50167523586](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50167523586).
**Commit ejecutado:** `8813386fb4f46a5d4a066795d6b3b39715946c11`; base del PR al iniciarse: `dd1b36a01e235892baa0c4b0491271d5856c01be`.

## Entrenamiento realmente ejecutado

La ejecución completó el build y la suite de COMPRENSIÓN-30, entrenó, calibró y evaluó el modelo original, verificó procedencia y publicó solo métricas agregadas. Resultado del workflow: `success`.

- Arquitectura declarada: `locale-segmented-unicode-token-elman-rnn-bptt-multitask-v2`.
- Versión declarada: `0.7.0`.
- Documentos DATA-77 leídos: **1.940**.
- Ejemplos consumidos por el modelo: **7.304 train**, **3.352 calibration** y **18.296 evaluation**.
- Ejemplos externos: **0**; ventanas nuevas de evidencia débil añadidas en ese ciclo: **0**.
- Entrenamiento: **2 épocas**, tokenSize 24, hiddenSize 16, maxTokens 80, learningRate 0,025.
- Accuracy train con etiquetas débiles: **88,51 %**.
- Accuracy global de evaluación con etiquetas débiles: **81,30 %**.

## Lo que las métricas revelan

La accuracy global oculta una fuerte asimetría entre clases. El reporte de evaluación por cabeza contiene estos valores:

| Tarea | Accuracy | Macro-F1 | Balanced accuracy | Recall positivo |
|---|---:|---:|---:|---:|
| Character | 93,79 % | 0,5168 | 0,5190 | 7,35 % |
| Memory | 95,63 % | 0,4888 | 0,4966 | 0,00 % |
| Event | 89,16 % | 0,5015 | 0,5023 | 5,06 % |
| Dialogue | 59,34 % | 0,4752 | 0,5013 | 36,46 % |
| Reference | 56,27 % | 0,5489 | 0,5780 | 61,87 % |
| Temporal | 81,68 % | 0,4985 | 0,5041 | 7,35 % |
| Causal | 82,82 % | 0,5089 | 0,5389 | 21,74 % |
| Coherence | 91,69 % | 0,4886 | 0,5005 | 1,18 % |

La mayoría de las cabezas tiene balanced accuracy próxima al azar y recall positivo bajo. Por tanto, la accuracy global de 81,30 % no demuestra que el modelo identifique de manera fiable los fenómenos narrativos positivos. La cabeza de memoria no mostró señal positiva fiable en este diagnóstico; la de coherencia también tuvo recall positivo muy bajo.

El subcomponente de recuperación de memoria informó que completó actualización conjunta recuperación→encoder mediante BPTT, pero mantuvo `labelQuality=weak-label`, `goldEvaluation=false` y `productionEligible=false`.

## Interpretación obligatoria

1. **Ejecutado:** el entrenamiento/calibración/evaluación indicados finalizaron en CI y el job concluyó success.
2. **Medido:** los valores de la tabla proceden del reporte agregado de esa ejecución.
3. **No validado como comprensión:** las etiquetas son débiles, el diagnóstico no es gold ni una evaluación humana independiente; las métricas de varias tareas muestran escasa discriminación positiva.
4. **No atribuido a DATA-201:** el nuevo contrato/feed DATA-200/201 no fue consumido en esa ejecución. El entrenamiento usó DATA-77.
5. **No conservado como checkpoint de producción:** el job completó también el paso de limpieza del checkpoint privado y del reporte privado. No se afirma que exista un artefacto de modelo recuperable de esa ejecución.

## Consecuencia técnica para el trabajo DATA-30

La siguiente integración neuronal debe consumir los ejemplos QA con contexto completo, no convertirlos en otra colección de señales binarias débiles. Debe medir por idioma, variante y tarea: answerability, exactitud de respuesta, abstención, citas con evidencia, memoria entre capítulos y continuación narrativa. Se deben priorizar positivos verificados de memoria, eventos, temporalidad, causalidad y coherencia, sin duplicar historias de evaluación ni fabricar gold.

Este baseline es una referencia diagnóstica previa. No modifica ni sustituye los criterios de comprensión narrativa real del proyecto.
