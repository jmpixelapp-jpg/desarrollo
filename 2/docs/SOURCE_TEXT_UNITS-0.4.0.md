# DATA-39 — marcas japonesas de repetición en unidades de origen 0.4.0

**Área:** 2 — adquisición de datos textuales  
**Prioridad:** P0 — preservar unidades de la fuente antes de interpretar  
**Módulo:** `src/source-text-units.ts`  
**API:** `observeNarrativeTextUnits(snapshot, options?)`  
**Ruta integrada:** `observeNarrativeSourceSurface(snapshot, options?)` → `textUnits`

## Brecha

El rango de puntuación U+3001–U+303F contiene puntuación japonesa y marcas de repetición. La versión anterior podía clasificar U+3005 (`々`), U+303B (`〻`) y U+3031–U+3035 (`〱`–`〵`) como límites de puntuación. Las marcas de repetición de hiragana/katakana también podían separarse de un candidato léxico anterior.

## Corrección

Para idioma declarado `ja`, las siguientes marcas se adhieren al span precedente:
- U+3005 `々` y U+303B `〻`.
- U+3031–U+3035 `〱`–`〵`.
- U+309D–U+309E `ゝ` / `ゞ`.
- U+30FD–U+30FE `ヽ` / `ヾ`.

No se expanden ni interpretan. Cuando el prefijo coincide con el léxico interno provisional, el span completo queda como `lexicon-word-candidate`; cuando no coincide, permanece como `unresolved-script-run`. Las marcas no se clasifican como puntuación ni se eliminan.

## Regresiones

- `人々`, `人〻`, `人〱`: unidos al candidato provisional `人`.
- `時々`, `時ゞ`: span completo no resuelto, sin fragmentación por puntuación.
- Ruta integrada: `observeNarrativeSourceSurface` devuelve `人々` como una unidad literal.
- Se mantienen las pruebas existentes del separador japonés U+30FB y de los demás idiomas.

Son fixtures técnicos originales; no son corpus humano, gold ni evidencia de precisión lingüística/variante.

## Límites y validación

La regla solo se activa para `ja`; no reconoce lemas ni hace análisis morfológico o interpretación. Los spans y offsets UTF-16 siguen correspondiendo al texto fuente. Versión del extractor 0.4.0 y paquete 0.12.90. Typecheck/build/suite completa deberán quedar acreditados por CI del HEAD que contiene este cambio. Las puertas empíricas no cambian.


## Validación CI

En el snapshot `5ff3df57eaed50e66e69e1bc83ddce322503f912`, GitHub Actions verificó typecheck/build independiente de Carpeta 2: success; suite de Carpeta 2: **964/964 aprobadas, 0 fallidas**; ambas regresiones DATA-39 pasaron; auditoría técnica sintética de 30 idiomas / 97 variantes: success.

El workflow global terminó en failure por errores TypeScript de Carpeta 3 en archivos bajo `3/src/`; se omitieron la suite e integración de esa área. No se modificó Carpeta 3. [Workflow 46801494731](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46801494731). La auditoría es sintética, no corpus humano/gold y no cambia las puertas.
