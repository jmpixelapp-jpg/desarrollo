# DATA-30 — candidato de dosis externa por variante exacta (v1.5)

**Fecha:** 2026-12-14  
**Estado:** candidato experimental añadido; aún no seleccionado ni validado en el entrenamiento completo.

## Problema observado

Los candidatos con más datos externos mejoraron notablemente varias lenguas con baja disponibilidad (por ejemplo, hindi, japonés, coreano y bengalí), pero el muestreo que agrupaba variantes de un mismo idioma podía trasladar el efecto de una fuente disponible en la etiqueta base a variantes regionales con un dominio de texto distinto. El candidato ponderado v1.4 obtuvo mejor calibración en varios idiomas, pero incumplió la barrera de regresión: 39 de 97 variantes superaron el umbral de regresión de 0,02.

## Cambio

Se añade una estrategia v8 que aplica la dosis 1:9 de fuentes externas frente a textos originales **dentro de cada locale exacto**, sin agrupar fuentes entre variantes regionales. La adquisición externa presente en `en` no puede sustituir muestras de `en-US` o `en-GB`; cada locale usa únicamente los registros que tienen esa etiqueta.

El candidato `family-balanced-exact-locale-external-dose-v1.5` conserva el presupuesto de 48.000 muestras, arquitectura, semilla, tasa de aprendizaje y épocas del candidato de referencia. Es una ablación controlada de asignación de muestras. No sustituye el modelo ganador salvo que supere el mismo gate de calibración de 30 idiomas y 97 tags.

## Prueba añadida

La prueba sintética incluye dos idiomas con variantes regionales y una fuente externa disponible únicamente en los tags base. Comprueba que la proporción 1:9 se aplica solo a los tags donde existe la fuente y que las variantes regionales reciben exclusivamente muestras de sus propias etiquetas.

## Criterio

La estrategia no se considera una mejora por el mero hecho de ejecutarse. La aceptación exige cobertura de las 30 lenguas, 97 variantes, todas las fuentes admitidas representadas, calibración independiente, tasa de regresión y peor decil dentro de los límites ya establecidos, y evaluación held-out después de la selección.
