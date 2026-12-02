# DATA-86 — medición de grafemas y puntos de código no reconocidos

**Área:** 2 — adquisición de unidades de texto  
**Módulos:** `scripts/observe-source-text.mjs`, `scripts/prepare-written-corpus-30.mjs`  
**Estado:** implementación y regresiones incorporadas; CI del HEAD pendiente.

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

