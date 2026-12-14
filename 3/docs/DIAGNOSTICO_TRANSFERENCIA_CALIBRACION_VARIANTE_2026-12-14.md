# Diagnóstico de transferencia de calibración por variante — 2026-12-14

## Resultado externo-only

Run: #49220152423. Release Wikisource revisado: 61 páginas, 35 obras. Partición por obra: 31 train, 1 calibration, 3 test. Ejemplos: 2.495 train, 179 calibration, 232 test. El modelo consumió únicamente ejemplos de train; calibration ajustó umbrales y test quedó reservado. Cobertura: 30 idiomas base, 30/97 etiquetas exactas de variante. No se cargó DATA-77.

Memory:
- Calibration: 24 ejemplos, 12 positivos, 12 negativos; ROC-AUC 0,5833; AP 0,5188.
- Test: 52 ejemplos, 16 positivos, 36 negativos; ROC-AUC 0,5330; AP 0,3229; recall positivo 0; F1 positivo 0.
- Test por variante: zh no tiene positivos (no evaluable); th ROC-AUC 0,85 con solo 4 positivos; bn ROC-AUC 0,2431 con 12 positivos.
- Calibration cubre únicamente ja/ja. Test cubre zh/zh, th/th y bn/bn. Por tanto, el umbral global calibrado en japonés no tiene evidencia de transferencia a las variantes de test.

La ablación pareada de etiquetas cue-only vs cue+ancla léxica cambió 57 etiquetas de 138 ejemplos elegibles y aumentó los positivos Memory de entrenamiento de 14 a 71, pero no cambió en test recall, F1 ni balanced accuracy. Ningún brazo detectó positivos. La señal léxica añadida no resolvió el problema.

## Cambio implementado

Cuando existe un mapa de umbrales segmentados por idioma/variante, los pares sin umbral local suficiente usan 0,5 neutral, no el umbral global calibrado en otra variante. Los pares con calibración local suficiente conservan su umbral. Los checkpoints sin mapa segmentado mantienen el umbral global previo.

Este cambio es una política conservadora de no transferencia, no una mejora de aprendizaje demostrada. Debe medirse en el siguiente run con la misma partición, semilla y presupuesto. No ajustar política ni hiperparámetros mirando el test.

## Limitaciones y siguiente trabajo

- 1 sola obra calibration y 3 obras test: generalización entre obras e idiomas insuficientemente cubierta.
- 30/97 variantes exactas; no hay evidencia para las 67 restantes.
- Las etiquetas son weak-label; no son gold humano ni evalúan resolución semántica real de entidades.
- La diferencia entre calibration y test puede combinar cambio de idioma, obra y distribución de etiquetas.

Siguiente cuello de botella: ampliar obras elegibles con derechos revisados y diseñar particiones de calibración/test multiobra y multilingües sin compartir obra entre splits. No relajar gates de derechos ni introducir corpus sin revisión.


## Ejecución de verificación de política — run #49221827700

- La ejecución externa-only completó los 2.906 ejemplos admitidos: 2.495 train, 179 calibration y 232 test, distribuidos en 35 obras (31/1/3 por split). Gate de derechos, adquisición fijada, separación por obra, entrenamiento, publicación del agregado y eliminación de texto/manifiesto/paquete/checkpoint privados: SUCCESS.
- El test de Memory volvió a mostrar 52 ejemplos, 16 positivos y 36 negativos; ROC-AUC 0,5330, AP 0,3229, recall positivo 0 y F1 positivo 0. La ablación pareada cue-only vs cue+ancla mantuvo recall, F1 y balanced accuracy idénticos (todos los brazos con recall/F1 positivos 0).
- La calibración siguió limitada a ja/ja; test a zh/zh, th/th y bn/bn. El resultado no acredita transferencia entre idiomas ni comprensión semántica.
- Auditoría del agregado: el campo `thresholdTransfer` describía todavía el fallback global antiguo, aunque `NarrativeNeuralSequenceEngine` ya usaba 0,5 para pares sin umbral local cuando existe un mapa segmentado. Es una discrepancia de metadatos, no una razón para reinterpretar el test como mejora.
- Corrección de trazabilidad en el trainer: el informe distinguirá neutral fallback 0,5 cuando existe mapa segmentado, y fallback global solo en checkpoints sin dicho mapa; documentará además si los umbrales globales se aplicaron realmente. El comentario de contrato del checkpoint se alinea con el comportamiento ejecutado.
- La suite y las integraciones del commit previo pasaron; esta corrección documental/de generación de informe requiere su propia CI. No cambia pesos, datos, etiquetas, splits ni hiperparámetros.


## Diagnóstico de horizonte temporal de BPTT — siguiente experimento

Se añade al informe de entrenamiento `temporalGradientNormByLag`: norma media de la señal de gradiente local por distancia de token a la posición de predicción (lag 0, 1, 2–3, 4–7, 8–15 y 16+), número de posiciones observadas y razón respecto a lag 0. El valor se mide durante la retropropagación real, antes de actualizar parámetros. Es diagnóstico, no mecanismo de memoria ni métrica de comprensión: no permite inferir por sí solo retención semántica. Sirve para comprobar si la señal de aprendizaje se extingue con la distancia y para justificar —o descartar— cambios posteriores en el horizonte de BPTT. La prueba verifica cobertura, finitud y consistencia de conteos.


## Alineación entre secuencias de entrenamiento e inferencia

La revisión detectó que el entrenamiento construye una ventana muestreada de contexto previo + fragmento actual, mientras que `evaluate()` y la inferencia recurrente procesan el flujo completo mediante `advanceMemory()`. El reporte ahora incorpora `trainingInferenceContextAlignment`: ejemplos comparados, ejemplos con contexto previo, coincidencias exactas de secuencia, longitudes medias y cobertura de tokens de entrenamiento respecto del flujo completo de inferencia. La comparación excluye los dos tokens de condicionamiento idioma/variante en ambos lados. Esta métrica hace visible el desajuste de distribución, pero no lo corrige todavía ni demuestra comprensión. La siguiente decisión debe apoyarse en los resultados del entrenamiento reproducible y en una evaluación de secuencias largas reservadas.


Aclaración de compatibilidad: el campo histórico `averageTokenCoverage` mide la fracción retenida del fragmento actual, no del contexto previo completo. No se cambia su semántica para evitar romper consumidores; la cobertura combinada y la comparación con inferencia se exponen en `trainingInferenceContextAlignment`.
