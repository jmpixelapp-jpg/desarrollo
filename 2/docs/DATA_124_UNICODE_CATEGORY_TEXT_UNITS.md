# DATA-124 — unidades de texto separadas por categoría Unicode

**Área:** 2 — adquisición de superficie y segmentación ortográfica inicial.  
**Módulo:** `src/source-text-units.ts`.  
**Versión del módulo:** 0.7.0.  
**Rama de trabajo:** `area2/data124-unicode-category-text-units`.

## Problema corregido

Antes, cada tramo no separado por espacios o puntuación podía acabar como candidato ortográfico, incluso si solo contenía números, emoji, símbolos, controles invisibles o grafemas aislados no clasificables. En CJK, parte de esos tramos podía terminar además en `unresolved-script-run`, mezclando residuo lexical con contenido que no es una palabra.

## Cambio ejecutable

El observador publica ahora cuatro familias no léxicas con spans independientes:

- `numeric-run`: clusters de categoría Unicode Number. En idiomas delimitados por espacios, identificadores mixtos como `Model3D` permanecen juntos; en zh/ja/th los dígitos se separan aunque toquen caracteres de escritura.
- `symbol-run`: símbolos Unicode, incluidos los grafemas emoji.
- `format-control-run`: controles Cf/Cc que aparecen como clusters independientes. ZWNJ, ZWJ y controles de formato internos entre letras se conservan dentro de la unidad ortográfica.
- `unclassified-run`: grafemas que no aportan letra, número, símbolo, puntuación ni control identificable; no se promocionan a candidatos léxicos.

La puntuación consulta primero la categoría Unicode Punctuation y conserva las excepciones y conectores internos del proyecto. Los cuatro arrays y contadores nuevos quedan expuestos en `SourceTextUnitResult`. Todos los spans siguen usando offsets UTF-16 inclusivos/exclusivos y la superficie original. La reconstrucción por concatenación debe seguir siendo idéntica al texto recibido.

## Reglas de cautela

- `numeric-run` es una clase de superficie Unicode; no convierte números ni interpreta fechas, importes, fracciones o medidas. Los separadores y signos numéricos continúan en sus señales específicas de puntuación/números.
- Los numerales ideográficos CJK siguen teniendo su observador numérico independiente; este cambio no pretende convertir los ideogramas a valores ni duplicar su análisis.
- `symbol-run` no equivale a emoción, intención ni semántica.
- `format-control-run` no implementa el algoritmo bidireccional UAX #9 ni decide si un control es seguro.
- `unclassified-run` es una abstención de clasificación, no un error de escritura.
- No se añaden diccionarios ni dependencias. No se modifica el texto fuente, el corpus o las puertas empíricas.

## Pruebas añadidas

Fixtures técnicos propios verifican números/símbolos/controles en texto latino y árabe, CJK con números pegados a Han, identificadores alfanuméricos, grafemas aislados, ZWNJ/ZWJ existentes, offsets UTF-16 y reconstrucción exacta. La prueba de recorrido integrado aplica el patrón a los 30 perfiles de idioma y comprueba que esas categorías no aparecen en `wordCandidates`.

Las fixtures son exclusivamente pruebas de comportamiento; no son corpus literario, datos humanos ni gold. Esta mejora no eleva PROFILE-30, G-EXTRACT-30, G-DATA-30 ni la cobertura humana/nativa.

## Estado al registrar la propuesta

Implementación, pruebas y documentación agregadas a la rama. Typecheck, build, suite completa de Área 2 e integración CI quedan pendientes hasta que termine la ejecución asociada al commit final.
