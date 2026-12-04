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

## Resultado de CI — Área 2→3

[Workflow #47244792966](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47244792966), HEAD probado DATA-146 `e18de1ce0b9f9d278724bc0e27977a100bda70b6): **success**.

- Área 2: **1.240/1.240** pruebas aprobadas.
- Área 3: **2.537/2.537** pruebas aprobadas.
- Integración real 2→3: **16/16** aprobadas.
- DATA-110: **30/30** documentos completos, 0 parciales, 0 discordancias de escritura/dirección. Inventario global 3.076; núcleo DATA-30 1.940.
- Capa RTL: 4 completos / 26 no aplicables; 7 marcas candidatas, todas asociadas estructuralmente a su base.
- Capa índica: 3 completos / 27 no aplicables; 854 marcas en 747 grafemas, 851 asociadas y 3 sin asociación. Familias: 616 signos vocálicos, 176 viramas, 31 marcas de nasalización y 31 nukta.
- Ambas capas: 0 parciales, 0 no disponibles; `orthographicMarkCoverage=complete`.

Las métricas son observaciones técnicas de grafemas y marcas, no gold, revisión nativa ni evaluación de naturalidad. Los escritos permanecen clasificados como asistidos por IA, no humanos y no gold. G-DATA-30/G-EXTRACT-30 no se declaran cerradas.

## DATA-147 — CI diagnóstica de recepción, calidad y separación de fuentes

**Fecha:** 4 de diciembre de 2026  
**Workflow:** `.github/workflows/area-2-3-integration.yml`

La CI dedicada a Área 2→3 ejecuta ahora tres comprobaciones independientes además de la adquisición DATA-110:

1. Prepara el workspace privado vacío a partir del catálogo 30/97, con 194 slots (dos familias por tag). No genera documentos ni modifica paquetes de Área 1.
2. Audita recepción, estructura, duplicados de sourceId/texto/resourceId y estado de revisión/firmas. Los estados `empty`, `partial` y `pending` se conservan como diagnóstico no admisible; solo una colisión/integridad bloqueante o un error de ejecución hace fallar el job. La salida agrega slots recibidos, no recibidos, completos, bloqueados y pendientes de revisión/firma.
3. Ejecuta DATA-119 sobre los escritos propios activos, por idioma base y variantes regionales, con forma, diversidad léxica aproximada, párrafos repetidos y similitud Jaccard de shingles de cuatro tokens. El informe se guarda fuera del repositorio y no incluye texto, IDs ni hashes individuales.

Una cuarta comprobación ejecuta DATA-134 para solapamientos con corpus externos privados que estén realmente disponibles en el runner. Sin corpus privado preparado el resultado es `not-run`, no una afirmación de ausencia de solapamientos.

Estas comprobaciones son diagnósticas, no gates de admisión. No marcan recursos humanos, no autentican firmas, no insertan candidatos léxicos y no modifican G-DATA-30/G-EXTRACT-30. DATA-30 y la interpretación siguen bloqueados hasta recibir originales propios y completar revisión humana verificable.
