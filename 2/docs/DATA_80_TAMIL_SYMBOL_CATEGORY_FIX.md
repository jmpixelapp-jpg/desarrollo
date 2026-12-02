# DATA-80 — clasificación de signos calendáricos y contables tamiles

**Área:** 2 — adquisición de superficie Unicode  
**Módulo:** `src/source-surface-observations.ts`  
**Versión del observador de superficie:** 0.7.1  
**Estado:** código, regresión y CI confirmados. Área 2→3 run [46878201560](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46878201560) y cross-area run [46878201685](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46878201685), commit probado `19a56a65204c1d7fb6495dad24a4f4504e2f7021`: typecheck/build, 1.054/1.054 pruebas de Área 2, auditoría QA 30/97, 2.243/2.243 pruebas de Área 3 e integración 2→3 16/16, todo en success.

## Defecto

El rango U+0BF3–U+0BFA aparecía en la tabla interna de puntuación. Los caracteres de ese bloque incluyen signos tamiles de día, mes, año, débito, crédito, «como arriba», rupia y número. Unicode los clasifica como símbolos (`So` o `Sc`), no como signos de puntuación.

Como el clasificador consulta la tabla de puntuación antes de la tabla de símbolos, esos ocho caracteres podían inflar los contadores de puntuación y contaminar estadísticas tipográficas.

## Corrección ejecutable

- Se retira U+0BF3–U+0BFA de `PUNCTUATION_RANGES`.
- Se añade el rango a `SYMBOL_RANGES`.
- El extractor sigue preservando la superficie fuente y sus offsets UTF-16; no reemplaza ni normaliza estos caracteres.
- El resultado cambia de 0.7.0 a 0.7.1 para hacer explícita la revisión del contrato de observación.

## Prueba de regresión

La prueba nueva procesa la secuencia U+0BF3–U+0BFA con el idioma declarado `ta` y verifica que los ocho puntos de código se conserven como símbolos, que el contador de símbolos aumente en ocho y que el contador de puntuación permanezca en cero.

Los fixtures son propios y comprueban la clasificación del código. No equivalen a corpus humano, revisión lingüística ni validación empírica completa del tamil.

## Fuente normativa

Unicode Character Name Index, bloque Tamil:  
https://www.unicode.org/Public/UCD/latest/charts/nameslist/0b80/

Los nombres y categorías de esos caracteres sustentan la clasificación como signos/símbolos, no como puntuación. Esta corrección es específica de estos ocho valores y no convierte las tablas del proyecto en una implementación completa del Unicode Character Database.

## Alcance y gates

La mejora corrige una señal de adquisición para el tamil. No certifica convenciones editoriales, variante regional, segmentación lingüística ni G-EXTRACT-30. No cambia G-DATA-30, G-EXTRACT-30, el inventario de corpus propio ni la puerta de interpretación.
