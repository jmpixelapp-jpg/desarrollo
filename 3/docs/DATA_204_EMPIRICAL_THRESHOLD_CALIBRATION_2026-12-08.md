# DATA-204 — calibración empírica de umbrales para probabilidades muy bajas

**Fecha:** 2026-12-08  
**Área:** 3 — motor neuronal integrado con DATA-30  
**Rama:** `area3/fix-exact-threshold-calibration-20261208`  
**Estado:** corrección implementada; reentrenamiento y validación pendientes.

## Incidencia observada

La ejecución real del RNN multitarea DATA-77 (workflow `48077669672`) obtuvo exactitud de evaluación weak-label de aproximadamente 70,6 %, pero varias tareas presentaron exactitud balanceada de 0,50 y recall de la clase positiva igual a cero. La calibración de decisión recorría únicamente umbrales fijos de 0,01 a 0,99.

La ponderación inversa de clases seguida de corrección del prior puede producir probabilidades positivas inferiores a 0,01. En ese escenario, todos los umbrales probados predicen la clase negativa y la calibración no puede recuperar un ranking útil aunque exista separación entre las puntuaciones.

## Corrección

- Sustituye la cuadrícula fija de centésimas por una búsqueda sobre puntuaciones observadas y puntos medios entre valores consecutivos.
- Mantiene la selección exclusivamente en calibration; el test reservado no se consulta.
- Conserva el objetivo macro-F1/balanced-accuracy/F2 y el desempate determinista.
- Añade una regresión con puntuaciones de 0,0001 a 0,003: la selección debe recuperar las tres muestras positivas y rechazar las tres negativas.
- No cambia los pesos del modelo, la partición, las etiquetas ni el contenido del corpus.

## Validación pendiente

El workflow debe volver a entrenar el RNN y mostrar, por tarea:
- precision, recall, F1 de ambas clases y balanced accuracy;
- prevalencia positiva y precision lift;
- umbral elegido y puntuaciones de calibración;
- comparación de candidatos en calibration y evaluación reservada una sola vez.

La corrección del umbral no garantiza por sí sola que el modelo aprenda señales útiles. Si el ranking de probabilidades tampoco separa positivos y negativos, se necesitarán más ejemplos positivos revisados y/o mejoras de representación y BPTT.

Las etiquetas actuales son weak supervision, no gold humano. No se declara comprensión narrativa ni aptitud de producción a partir de esta corrección.

## Evidencia integrada posterior

El workflow `48077448814` terminó correctamente con adquisición de 3.664 ejemplos Wikisource train-only (27 obras, 29 páginas, 27 idiomas), 7.358 ejemplos de entrenamiento total, 1.496 de calibración y 10.368 de evaluación reservada. La cobertura de inventario reportada fue 30 idiomas y 97 tags, procedente de DATA-77; esto no convierte las etiquetas en gold.

El test weak-label obtuvo recall positivo por tarea: character 0,105; memory 0; event 0,194; dialogue 0,753; reference 0,609; temporal 0,465; causal 0,318; coherence 0. La exactitud balanceada fue 0,50 en memory y coherence y cercana a 0,50 en varias tareas adicionales. Esto confirma que el problema es real y que la mejora de calibración necesita reentrenamiento integrado antes de aceptarse.

El job terminó con `goldEvaluation=false` y `productionEligible=false`. La salida de test no se reutiliza para seleccionar el umbral; el siguiente workflow debe volver a entrenar y calibrar con los mismos splits, y evaluar test una sola vez.
