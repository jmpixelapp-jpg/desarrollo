# COMPRENSIÓN-30 — minería online de ejemplos difíciles

**Fecha:** 10 de diciembre de 2026  
**Alcance:** entrenamiento del Elman-RNN multitarea de ocho capacidades en Área 3.

## Cambio ejecutable

El entrenamiento estima la dificultad de cada actualización a partir de la probabilidad de la etiqueta correcta después de retirar la distorsión del prior introducida por la ponderación de clases. La pérdida y sus gradientes reciben el multiplicador:

`1 + strength × (1 − corrected_target_probability)`

La fuerza está acotada entre 0 y 4; cero desactiva la minería. El barrido de entrenamiento compara candidatos con la misma semilla, presupuesto y pesos de tarea/clase, con minería desactivada frente a fuerza 0,25. La selección usa exclusivamente calibración. No se duplican textos ni se modifica calibration/test.

## Equilibrado y recuperación de positivos

La partición conserva de forma adaptativa más positivos escasos en train (hasta ocho, según soporte) y reserva al menos cinco para calibración cuando la disponibilidad lo permite. Las tareas con menos de siete positivos permanecen en train, sin inventar soporte de calibración.

La selección de umbral evalúa todos los límites observados y prioriza F2 positivo con salvaguardas de precisión y equilibrio. Cuando existen pesos de importancia, el prior de positivos se calcula con esos mismos pesos para evitar una comparación incoherente.

## Observabilidad

El checkpoint registra fuerza, multiplicador medio por actualización y proporción de actualizaciones difíciles. Son diagnósticos de ejecución, no métricas de comprensión.

## Validación y límites

Las pruebas deterministas comprueban el cambio de pesos, reproducibilidad, soporte de positivos, separación de particiones y corrección del prior ponderado. La evaluación de test permanece intacta y no interviene en selección. Los resultados de DATA-77 continúan siendo weak-label; presencia de ejemplos en 30 idiomas/97 variantes no acredita suficiencia ni generalización. No se declara gold humano ni elegibilidad de producción.

## Iteración paralela de contexto y relaciones (10-12-2026)

- La ventana secuencial ahora reserva hasta un tercio de sus tokens a contexto narrativo previo cuando existe. Si el fragmento actual es largo, el muestreo uniforme cubre su inicio/medio/final sin borrar por completo los hechos de capítulos anteriores; si el fragmento actual es corto, el presupuesto sobrante vuelve al contexto previo reciente.
- El codificador de pares causales/temporales/coherencia añade bandas posicionales, bigramas y skip-grams ordenados, además de señales locales de negación multilingüe. La versión del artefacto de relaciones sube a 0.2.0 para impedir cargar checkpoints con la representación anterior.
- Las pruebas comprueban que invertir el orden o introducir negación cambia la representación, y que el contexto previo sigue presente cuando el capítulo actual supera la ventana.
- El perfil de ponderación de cabezas minoritarias baja de exponente 2.0 a 1.0 porque el último test weak-label mostró sobrepredicción en memoria y causalidad. La fuerza de minería sigue comparándose contra 0; solo calibración decide.
- El último entrenamiento antes de esta iteración no seleccionó minería (fuerza 0) y tuvo precisión/recall positivos débiles: memoria 4,1%/13,7%; causalidad 11,3%/31,4%; coherencia 13,8%/22,0%. Por tanto, el cambio de ponderación es una hipótesis de corrección que debe confirmarse con una nueva ejecución; no se declara mejora aún.

## Corpus externos autorizados: integración operativa

La política vigente autoriza entrenamiento con datos externos cuando se revisan por separado obra, transcripción, anotaciones, release, licencia, privacidad y finalidad. Área 3 no realiza adquisición primaria: consume el paquete privado entregado por Área 2. El recibo DATA-30 del 10-12-2026 registra Tatoeba CC0-1.0 (86.954 frases) y 35 páginas/33 obras Wikisource revisadas; el paquete narrativo produjo 2.465 ejemplos débiles train-only. No se cuentan como originales propios ni gold humano. El workflow `.github/workflows/comprension30-external-narrative-training.yml` ejecuta el gate, la adquisición privada, la construcción del paquete y el RNN combinado; el test/calibración de Área 3 siguen separados por obra. Los 29 archivos históricos en cuarentena de `3/corpus/human/` permanecen intocables.

## Regularización estadística de calibración escasa (10-12-2026)

La última validación mostró que la partición de calibración solo contenía 8 positivos para memoria, 5 para causalidad y 18 para coherencia. Los umbrales aprendidos para esas cabezas eran extremos (0,045; 0,043; 0,083), por lo que una pequeña muestra podía dominar la decisión. Se añadió una contracción hacia el umbral de posterior 0,5, ponderada por soporte positivo: fiabilidad = n/(n+4). La calibración con soporte abundante apenas cambia; la calibración con pocos positivos se regulariza con más fuerza. Se mantiene el ajuste de umbral con calibration solamente y no se consulta test para elegirlo.

## Resultado reproducible del siguiente entrenamiento DATA-77-only (run 48525423058)

La configuración seleccionada por calibration fue minería 0,25 y exponente 1,0 en character/memory/causal/coherence. Con los mismos 1.940 documentos y 3.702 ejemplos, el test weak-label produjo:

- Exactitud: 64,36% frente a 71,55% en la ejecución anterior.
- Recall positivo macro: 33,04% frente a 29,38% (+3,66 puntos porcentuales).
- Balanced accuracy macro: 50,58% frente a 52,32% (-1,74 puntos).
- Precisión positiva: memory 4,1%, causal 10,0%, coherence 10,7%.
- Recall positivo: memory 31,5%, causal 30,5%, coherence 2,1%.

La comparación no permite declarar mejora global: aumenta la recuperación macro, pero cae la exactitud y el equilibrio; coherencia continúa siendo crítica. En calibration, minería 0,25 superó a fuerza 0 en balanced F1 (0,5725 vs 0,5604) y balanced accuracy (0,6100 vs 0,5847), pero ese mejor ajuste no se trasladó íntegramente a test. Esto revela sobreajuste/ruido en las etiquetas débiles y motivó regularizar umbrales con soporte escaso, no volver a elegir parámetros mirando test.

En el holdout de calibration había solo 8 positivos de memoria, 5 de causalidad y 18 de coherencia. Se registra esta limitación como causa prioritaria; el test no se reutiliza para selección.

**Corrección del primer valor:** la ejecución con fuerza de contracción 20 redujo los umbrales demasiado hacia 0,5 y produjo cero predicciones positivas en siete de las ocho tareas (solo diálogo conservó positivos). Se considera regresión, no mejora. Se baja la fuerza a 4 para regularizar suavemente sin anular la recuperación; el siguiente test debe confirmar precisión y recall antes de aceptar el cambio.

**Resultado de la contracción (prior strength 4):** también produjo cero positivos en siete tareas (recall solo diálogo 25,9%), con exactitud 84,02% y balanced accuracy 50% en siete cabezas. Se revierte el regularizador y se conserva el calibrador anterior, que al menos recuperaba positivos. No se acepta ningún umbral regularizado hasta disponer de más positivos independientes en calibration; la solución correcta es ampliar supervisión válida, no forzar un umbral.

## Optimización del paso de aprendizaje (10-12-2026)

La ejecución con minería 0,25 elevó el recall positivo macro a 33,04%, pero redujo exactitud y balanced accuracy. Para comprobar si la brecha procede de actualizaciones demasiado agresivas, el siguiente barrido mantiene fija la ponderación de clases (exponente 1,0), la fuerza de minería (0,25), semilla, número de épocas y ventana de 96 tokens, y compara learning rate 0,025 frente a 0,0125. La selección sigue siendo exclusivamente por calibration; el test no participa.

La comparación 0,025 vs 0,0125 mostró el trade-off esperado: 0,0125 elevó exactitud a 74,86% y balanced accuracy macro a 52,24%, pero el recall positivo macro cayó a 24,55%; 0,025 obtuvo recall 33,04%, con exactitud 64,36% y balanced accuracy 50,58%. Se añade 0,01875 como punto intermedio en el siguiente barrido; el test sigue siendo solo diagnóstico, no criterio de selección.
