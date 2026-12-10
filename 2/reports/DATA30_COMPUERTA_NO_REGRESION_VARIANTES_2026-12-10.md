# DATA-30 — compuerta de no-regresión por variante (2026-12-10)

## Motivo

La comparación de los dos candidatos en el test reservado DATA-77 mostró que el candidato de contexto 12 mejoraba el promedio global frente a la referencia, pero empeoraba la cross-entropy en 39 de las 97 variantes. El resultado global por sí solo no es suficiente para promoverlo: ocultaría regresiones en idiomas con menos material.

En esa ejecución:
- Referencia v0.2: cross-entropy 4,41637; perplejidad 82,7954; precisión siguiente carácter 12,28%.
- Candidato contexto 12: cross-entropy 4,40252; perplejidad 81,6560; precisión 15,42%.
- El candidato mejoró el promedio, pero tuvo regresiones en 39/97 variantes del test.

El test se utilizó únicamente para diagnóstico posterior; nunca para seleccionar hiperparámetros.

## Corrección de selección

La selección ahora se hace solo con calibración y compara cada candidato con la referencia en las 97 variantes. Un candidato alternativo solo es elegible si cumple simultáneamente:

- no más del 20% de variantes con regresión superior a 0,02 de cross-entropy;
- ninguna regresión individual superior a 0,25;
- media de la peor decila de variantes no más de 0,1 por encima de la referencia.

Entre los candidatos elegibles se minimiza la macro cross-entropy, con tasa UNK y precisión como desempates. La referencia siempre permanece elegible.

El informe incluye la compuerta y las métricas de calibración por variante de cada candidato. También evalúa todos los candidatos en test después de seleccionar, para medir generalización sin filtrar el test al proceso de selección.

## Estado

La modificación quedó en el commit `6e415e3fde35844f2d422801a91dca02e687b333`. La ejecución smoke terminó correctamente en [run 48447380154](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48447380154).

## Resultado de la compuerta

En calibración, el candidato contexto 12 / vocabulario 4096 empeoró más de 0,02 en 29/97 variantes (29,9%) y tuvo una regresión máxima de 0,3066; por tanto, quedó **no elegible**. La referencia v0.2 se conservó automáticamente. Esta decisión respeta el criterio de no sacrificar variantes minoritarias por el promedio global.

La comparación en test, realizada solo después de la selección, mostró que el candidato no elegible tenía menor cross-entropy global (4,40252 frente a 4,41637) y mayor precisión (15,42% frente a 12,28%), pero ese promedio no compensa las regresiones por variante. El test no se usó para seleccionar.

Se añadió un tercer candidato conservador, `long-context-conservative-v0.4` (vocabulario 2048, contexto 12, tasa 0,02), para aislar el efecto de contexto largo sin ampliar simultáneamente el vocabulario. Su validación está pendiente.
