# DATA-150 — agregación de n-gramas antes del hash

**Área:** Carpeta 1  
**Rama:** `main`  
**Estado:** implementación y regresión publicadas; CI de esta revisión en ejecución.

## Problema

El entrenador anterior calculaba SHA-256 para cada ventana de carácter de órdenes 1, 2 y 3. En un corpus grande, la misma secuencia vuelve a aparecer muchas veces y provocaba cálculos criptográficos repetidos que no cambiaban la frecuencia acumulada.

## Cambio

- Durante el streaming verificado, cada idioma acumula las frecuencias usando el n-grama literal como clave de un `Map` en memoria.
- Cuando termina el recorrido, `finalizeOrder` calcula SHA-256 una sola vez por forma distinta y combina las frecuencias bajo la clave resultante.
- El perfil publicado mantiene las mismas claves SHA-256, frecuencias, órdenes 1–3, smoothing, metadatos y hash del manifiesto.
- No se cambia la selección de filas, la normalización Unicode ni el orden de adquisición.

## Privacidad

Los n-gramas literales existen únicamente en memoria durante el proceso. No se escriben en el modelo, no se imprimen, no se incorporan al manifiesto ni se suben a Git/artifacts. Las frases completas siguen procesándose en streaming y tampoco se persisten en el perfil.

## Prueba

Se añadió una regresión con dos textos superpuestos (`aaa` y `aa`) que comprueba frecuencias exactas de unigrama, bigrama y trigrama después de hashear las formas únicas. También se verifica que el acumulador mantiene una sola entrada por forma y que el artefacto conserva claves de 64 caracteres hexadecimales.

El benchmark sintético `bench/character-ngram-aggregation-benchmark.mjs` compara tres ejecuciones de cada método (con calentamiento), verifica igualdad exacta de todas las frecuencias y reporta reducción de operaciones hash y medianas de tiempo. Se ejecuta mediante `npm test`; no usa red ni corpus externo.

## Límite de la evidencia

La optimización reduce el número de operaciones SHA-256 desde una por ventana a una por n-grama distinto por idioma. No se publica un porcentaje de mejora de tiempo sin comparar benchmarks equivalentes sobre un corpus real y el mismo hardware. El ensayo real DATA-138 debe comprobar el tiempo final de perfilado y que el hash de salida se recalcule correctamente.


## Evidencia CI de la agregación optimizada

- [Área 1 #47031786229](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47031786229): `success`; type-check/build y suite **1.779/1.779 PASS**, incluida la regresión de agregación y salida hash.
- El benchmark comparativo añadido al comando `npm test` se valida en [Área 1 #47031984539](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47031984539); su resultado se documentará cuando el job cierre.


## Benchmark medido en CI

[Área 1 #47031984539](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47031984539): `success`, **1.779/1.779 PASS** y benchmark completo. Sobre 3.600 registros sintéticos (120 por cada uno de los 30 idiomas), el algoritmo anterior realizó 730.710 hashes; la agregación optimizada realizó 18.840 (**97,42% menos**). Medianas: 983,24 ms frente a 140,72 ms; aceleración medida **6,99×**. El benchmark comprobó igualdad exacta de hashes y frecuencias. Estas cifras son sintéticas y no se presentan como tiempo del corpus real.


## Repetición de benchmark — CI #47033284770

La siguiente ejecución independiente volvió a pasar **1.779/1.779 pruebas** y midió 730.710 hashes del método anterior frente a 18.840 del optimizado (**97,42% menos**). Medianas: 845,20 ms frente a 127,34 ms; velocidad medida **6,64×**. Igualdad de frecuencias/hash validada; los datos fueron totalmente sintéticos.


## Tercera medición en CI — #47033887530

El benchmark sintético volvió a comparar 730.710 hashes del algoritmo anterior con 18.840 del optimizado (**97,42% menos**). Medianas: 565,51 ms frente a 71,75 ms; aceleración medida **7,88×**. Las tres ejecuciones publicadas muestran 6,64×, 6,99× y 7,88×; los tiempos dependen del runner, pero el recorte de operaciones hash se mantuvo idéntico. No se usó corpus externo.
