# Hipótesis de fragmentos de cláusula multilingües 0.1.0

Fecha: 2026-12-02  
Ámbito: `3/` — COMPRENSIÓN-30

## Objetivo
Producir hipótesis auditables de división de fragmentos alrededor de conectores léxicos ya detectados y de separadores puntuacionales ASCII, CJK y árabes dentro de unidades ortográficas.

## API
`proposeMultilingualClauseFragments(snapshot)` combina `segmentMultilingualSentenceUnits` y `scanMultilingualConnectiveCandidates`. Cada salida conserva el disparador, los fragmentos laterales disponibles y evidencia UTF-16 exacta vinculada a la revisión. Para conectores, los fragmentos laterales se limitan a ventanas de hasta 40 unidades UTF-16 alrededor del disparador; para puntuación, se usan los extremos de la unidad ortográfica.

## Interpretación permitida
Solo se afirma que existe un disparador superficial y una partición geométrica candidata. La salida se etiqueta `fragment-boundary-hypothesis-not-clause`. No se debe convertir directamente en cláusula, proposición, relación causal, temporal o condicional.

## Limitaciones
La puntuación no equivale a límites sintácticos. Los conectores pueden ser ambiguos, homógrafos o no conectivos. Los inventarios léxicos son iniciales y desiguales. Las hipótesis pueden solaparse y no se elige una partición ganadora.

## Pruebas
24 pruebas sintéticas en `tests/multilingual-clause-fragment-candidates.test.mjs`; CI remota de Área 3 ejecuta esta suite junto con el resto de pruebas del área.

## Protección de recursos
El informe admite como máximo 100.000 hipótesis combinadas de conector y puntuación. Al superar el límite se lanza un error explícito; no se devuelve una lista parcial como si fuera completa. La prueba de regresión utiliza puntuación repetitiva para ejercitar la ruta de disparadores ortográficos.
