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
