# DATA-86 — medición de grafemas y puntos de código no reconocidos

**Área:** 2 — adquisición de unidades de texto  
**Módulos:** `scripts/observe-source-text.mjs`, `scripts/prepare-written-corpus-30.mjs`  
**Estado:** implementación, regresiones y CI de Área 2→3 confirmados. Run [46886251472](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46886251472), HEAD probado `578fe7a002d042ccfec48f6d84a9192579e86a0a`: build/typecheck de áreas, suite de Área 2 **1.060/1.060**, QA 30/97, suite de Área 3 **2.243/2.243** e integración **16/16**, todo en success. El lote de 1.940 escritos completos (0 parciales) registra 24.830 grafemas no reconocidos: chino 15.460/18.657 (828,64 por 1.000), japonés 3.193/4.936 (646,88) y tailandés 6.177/7.533 (819,99).

## Motivo

`unresolvedRuns` cuenta secuencias desconocidas, pero no su longitud. Al introducir un término conocido dentro de una secuencia extensa, el segmentador puede dividir una sola secuencia no reconocida en dos o más segmentos menores. Por ello, el número de tramos puede aumentar aunque el contenido no reconocido disminuya. No es correcto usar esa cuenta aislada como medida de avance.

## Métricas nuevas

- `unresolvedGraphemeCount`: cantidad de clusters de grafema contenidos dentro de tramos `unresolved-script-run`, calculada por solapamiento de sus offsets UTF-16 con los clusters de la capa de grafemas.
- `unresolvedCodePointCount`: suma de los puntos de código de la superficie de los tramos desconocidos.
- `unresolvedGraphemes`: suma de los grafemas desconocidos en el agregado.
- `unresolvedCodePoints`: suma de los puntos de código desconocidos.
- `unresolvedGraphemesPer1000Graphemes`: densidad normalizada por cada 1.000 grafemas de entrada.

Los informes conservan también `unresolvedRuns` y `unresolvedRunsPer1000Graphemes`; no se sustituyen ni se ocultan. Las métricas se publican globalmente, por idioma y por tag/variante. El CI ordena los tags por densidad de grafemas no reconocidos y muestra separadamente las cantidades de tramos.

## Pruebas

1. El test de adquisición usa un documento chino con `includeSpans` para recomputar independientemente los grafemas contenidos en los tramos y compara esa cuenta con el resumen sin spans.
2. Verifica también los puntos de código no reconocidos y que el resumen predeterminado no incluya texto/superficies.
3. La suite del corpus verifica la suma de las métricas desde los 1.940 documentos, las tasas globales y las 30/97 agregaciones.

## Interpretación

Para seleccionar candidatos léxicos en escrituras CJK, la densidad de grafemas no reconocidos mide cuánto contenido permanece sin coincidencia y es más informativa que la cantidad de secuencias, aunque tampoco prueba que las coincidencias existentes sean semánticamente correctas. La cantidad de tramos sigue siendo útil para medir fragmentación y comportamiento del segmentador. Deben leerse ambas junto con muestras inspeccionadas y pruebas específicas.

Las métricas son técnicas y no certifican la segmentación humana, el reconocimiento de palabras, la comprensión, la naturalidad, la cobertura dialectal ni G-EXTRACT-30. El corpus continúa siendo original asistido por IA, no corpus humano ni gold.

