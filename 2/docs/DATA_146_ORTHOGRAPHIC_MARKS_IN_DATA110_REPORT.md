# DATA-146 — trazabilidad de marcas ortográficas en el resumen DATA-110

**Fecha:** 4 de diciembre de 2026  
**Área:** 2 — adquisición y calidad de corpus

## Cambio funcional

El preparador \`prepareOriginalCommunityServiceStories30\` agrega las dos capas especializadas incorporadas por DATA-142 y DATA-143 a los resúmenes por idioma y total. Se conservan estados \`complete\`, \`partial\`, \`notApplicable\` y \`unavailable\`, unidades UTF-16 procesadas, marcas, grafemas contenedores, asociación estructural y contadores por familia.

## Controles fail-closed

La preparación falla si falta una capa, su versión no está declarada, los contadores son negativos, los subtotales de familia no suman el total, la asociación estructural no concilia o una capa completa no cubre el texto UTF-16. Los estados no aplicables se admiten solo si todos los contadores, incluido el texto procesado, son cero.

La CI Área 2→3 ejecuta el preparador DATA-110 explícitamente antes de la suite, además de la prueba automatizada.

## Cobertura esperada

- RTL: 4 documentos activos (ar, ur, fa, he) y 26 no aplicables.
- Índica: 3 documentos activos (hi, bn, ta) y 27 no aplicables.
- Ambas capas: cero parciales y cero no disponibles.

## Privacidad y límites

El informe solo incluye agregados; no publica contenido fuente, IDs, hashes de texto ni spans. Los 30 escritos continúan clasificados como asistidos por IA, no humanos, no gold y no revisados por hablantes nativos. DATA-146 no altera G-DATA-30/G-EXTRACT-30 ni abre COMPRENSIÓN-30.
