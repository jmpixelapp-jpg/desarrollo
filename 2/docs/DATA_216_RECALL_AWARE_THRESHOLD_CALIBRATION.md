# DATA-216 — calibración de umbrales sin colapso de clase positiva

**Fecha:** 2026-12-08  
**Área:** motor neuronal narrativo COMPRENSIÓN-30 / integración DATA-30  
**Estado:** cambio implementado en rama; CI de la PR pendiente.

## Evidencia que motivó el cambio

La ejecución real del workflow COMPRENSIÓN-30 del 8 de diciembre entrenó ocho cabezas con 4.240 ejemplos externos débiles de 30 obras/idiomas, separados estrictamente en train. El informe publicado mostró recall positivo cero en memoria y coherencia, y recall muy bajo en personaje y causalidad. La calibración disponible para algunas tareas era escasa (por ejemplo, ocho positivos para memoria), y la selección de umbral evaluaba solo una cuadrícula fija de 0,01 a 0,99.

## Defecto

Cuando las probabilidades corregidas de una clase rara quedan por debajo de 0,01, la cuadrícula no prueba los límites de decisión reales. Además, el objetivo ponderaba macro-F1/balanced accuracy de forma que un clasificador que nunca predijera la clase positiva podía ganar frente a candidatos con recuperación positiva.

## Corrección

- Evaluar todos los límites de decisión observados en la partición de calibración, además de 0, 0,5 y 1. Esto cubre distribuciones comprimidas en probabilidades pequeñas sin consultar el test.
- Seleccionar con un objetivo equilibrado (0,55 macro-F1 + 0,35 balanced accuracy + 0,10 F2 positivo, beta=2), y usar métricas restantes como desempates. F2 no puede imponerse cuando destruye la precisión y la separación de clases.
- Mantener la separación train/calibration/test y no cambiar etiquetas, datos ni licencias.
- Añadir una regresión con positivos escasos y probabilidades inferiores a 0,01 que antes quedaban fuera de la búsqueda.

## Validación y límites

La regresión `searches observed low-probability boundaries when rare positives are genuinely separable` pasó. La suite de Área 3 ejecutó 3.046 pruebas: 3.046 correctas y 0 fallidas. La suite de integración de productores/consumidores también terminó correctamente. PR #596 quedó integrada en `main` (merge commit `314d13fcaa399168300142a1740e71087d974e88`). La mejora de recall real debe medirse en una nueva ejecución con la misma partición test congelada. El F2 aporta sensibilidad a positivos raros sin dominar macro-F1 ni balance de clases; se publicarán precisión, recall, F2, macro-F1 y balanced accuracy por tarea. Las etiquetas siguen siendo señales débiles derivadas de texto, no gold humano. El cambio no demuestra comprensión narrativa ni competencia de idioma.
