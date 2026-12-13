# DATA-30 — muestreo BPE independiente del orden de shards

Fecha: 2026-12-13  
Rama: `data30/tatoeba-freshness-guard-20261213`  
PR: [#779](https://github.com/jmpixelapp-jpg/desarrollo/pull/779)

## Problema técnico

El selector de documentos del tokenizador BPE equilibraba presupuestos por idioma, variante y familia de procedencia, pero el orden interno de cada fuente conservaba el orden de llegada de sus filas. En exportaciones y shards concatenados, los primeros documentos podían quedar sobrerrepresentados en el límite por idioma. Reordenar shards sin cambiar el conjunto de documentos podía cambiar la muestra efectiva.

## Cambio implementado en `2/scripts/multilingual-subword-tokenizer.mjs`

- Se calcula una clave SHA-256 estable a partir del idioma, variante, familia/ID de fuente, identificador documental y hash SHA-256 del texto NFC.
- Se ordenan las filas de cada variante por esa clave antes de intercalar fuentes.
- Se conserva el reparto jerárquico existente: variante, familia de procedencia y fuente.
- No se usa aleatoriedad, estado global ni dependencia externa. El mismo conjunto de documentos genera la misma muestra, independientemente del orden de concatenación de shards.
- No se modifican textos, licencias, procedencia, particiones ni identificadores de origen.

## Prueba añadida

`2/tests/multilingual-subword-tokenizer.test.mjs` incorpora un caso con tres fuentes y 90 documentos. Compara el conjunto seleccionado con el corpus en orden directo e inverso, y exige 21 IDs únicos y el mismo resultado.

La lógica del caso se ejecutó aisladamente en Node.js: **21 seleccionados, conjunto idéntico al invertir el orden de entrada y sin duplicados**. Esto valida la propiedad algorítmica del selector; no sustituye la ejecución de la suite completa del repositorio.

## Integración y límites de ejecución

No se modificó ningún archivo fuera de `2/`. El workflow existente no incluye actualmente el selector BPE entre sus rutas de activación automática, por lo que esta modificación no ha iniciado por sí sola una nueva ejecución de entrenamiento.

## Estado de evidencia

- Cambio de código y prueba: commit de rama.
- Prueba aislada de invariancia: ejecutada correctamente.
- Suite completa del proyecto: pendiente de ejecución confirmada.
- Nuevo entrenamiento neural con el selector modificado: pendiente.
- Comparación held-out antes/después: pendiente.

No se declara mejora de pérdida, bits por byte, cobertura ni calidad hasta que el entrenamiento completo y la evaluación independiente produzcan resultados comparables. El objetivo del cambio es eliminar el sesgo accidental de orden y hacer reproducible el muestreo antes de volver a medir el modelo.

## Optimización adicional del cálculo de claves (2026-12-13)

Se evita recalcular SHA-256 dentro del comparador de ordenación: cada fila se decora una sola vez con su clave estable, se ordena por esa clave y se retira la decoración antes de continuar el intercalado. Esto reduce el número de operaciones de hash de un patrón potencialmente O(n log n) por variante a exactamente una clave documental por fila seleccionada para ordenar (más el hash del texto incorporado en esa clave). Se añade desempate por índice de entrada únicamente cuando dos filas tienen la misma clave completa; en ese caso comparten idioma, variante, fuente, identificador y hash del texto NFC, por lo que son indistinguibles para el criterio de muestreo disponible.

Commit de optimización: `11df1475ebd085cb3412cac7ccf759300f216b2f`. No se ejecutó todavía la suite completa ni un entrenamiento posterior a esta optimización; por tanto, no se cuantifica una mejora de tiempo real ni una mejora del modelo.
