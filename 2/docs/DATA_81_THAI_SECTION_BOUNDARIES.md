# DATA-81 — separación de límites de sección y candidatos de oración en tailandés

**Área:** 2 — adquisición de estructura textual  
**Módulos:** `src/source-structure-observations.ts`, `src/source-punctuation-observations.ts`  
**Versiones:** estructura 0.2.2; puntuación 0.1.1  
**Estado:** implementación, regresiones y CI de Área 2→3 confirmados. Run [46880035383](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46880035383), HEAD probado `a14f787677125d632176f8dd6c2c12a950a5bab5`: typecheck/build de Áreas 2 y 3, suite de Área 2 **1.056/1.056**, auditoría QA 30/97, suite de Área 3 **2.243/2.243** e integración real 2→3 **16/16**, todo en success.

## Defecto

El extractor estructural trataba U+0E5A (`๚`, ANGKHANKHU) y U+0E5B (`๛`, KHOMUT) como terminadores de oración en tailandés. Eso podía dividir un texto en candidatos de oración donde el signo realmente señala un límite de sección, verso, capítulo o documento.

## Fundamento Unicode

El capítulo 16 de Unicode 18.0.0 especifica que U+0E5A marca el final de un segmento largo de texto y, combinado con U+0E30 SARA A (`๚ะ`), puede marcar el final de un verso. U+0E5B marca el final de un capítulo o documento y sigue a la secuencia U+0E5A + U+0E30 (`๚ะ๛`). No son equivalentes a un punto final ordinario.

Fuentes normativas:
- Unicode 18.0.0, capítulo 16, sección de escritura tailandesa: https://www.unicode.org/versions/Unicode18.0.0/core-spec/chapter-16/
- Tabla oficial Unicode 18.0.0 del bloque tailandés: https://www.unicode.org/Public/18.0.0/charts/PDF/U0E00.pdf

## Cambios ejecutables

1. Se retiran U+0E5A y U+0E5B de `LANGUAGE_SPECIFIC_TERMINALS`; ya no dividen `sentenceCandidates`.
2. El extractor estructural expone `sectionBoundaries`, con offsets UTF-16, superficie literal, ordinal y tipo explícito: `long-section-end` para U+0E5A y `chapter-or-document-end` para U+0E5B.
3. La lista de límites usa `maxItems`. Si el presupuesto se agota, el resultado queda `partial` y conserva el rango UTF-16 sin procesar.
4. El observador tipográfico asigna a ambos caracteres el rol independiente `section-boundary`, no `sentence-terminal` ni `other-mark`.
5. Se versionan los contratos: estructura 0.2.1 → 0.2.2; puntuación 0.1.0 → 0.1.1.

## Regresiones

- Un fragmento tailandés que contiene `๚ะ` y `๚ะ๛` produce un único candidato de cola no terminada y tres registros: dos límites `long-section-end` (uno independiente y otro dentro de la secuencia de capítulo) y un límite `chapter-or-document-end`, todos con offsets literales verificables.
- Los dos caracteres se cuentan como `section-boundary` en el observador tipográfico y no aumentan los contadores de oración ni de marcas genéricas.
- Un presupuesto de un solo límite conserva el segundo signo y el resto del texto en `unprocessedRange`.
- Las pruebas mantienen el comportamiento de los terminadores del griego y la corrección previa de los puntos tamil reservados.

## Alcance y límites

Esta mejora preserva señales tipográficas y estructurales. No pretende identificar sintácticamente oraciones tailandesas, reconstruir por completo jerarquías de versos/capítulos, inferir párrafos, ni certificar naturalidad regional. No añade escritos al corpus DATA-30 y no cambia G-DATA-30, G-EXTRACT-30, RUNTIME-30 ni la puerta de interpretación. Las pruebas son fixtures técnicos propios, no muestras humanas ni gold.

