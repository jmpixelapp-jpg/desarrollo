# DATA-64 — segunda narración corta original en los 97 tags

**Fecha:** 2026-12-02  
**Área propietaria:** 2/  
**Paquete:** 0.29.0  
**Prioridad:** P0 — producción y adquisición original de datos

## Objetivo

Aumentar la muestra narrativa breve por tag sin reutilizar una semilla común, sin traducir una pieza base y sin presentar contenido asistido por IA como escritura humana. La cobertura exigida es de 30 idiomas base y 67 variantes regionales (97 tags en total).

## Contenido incorporado

Se añadieron 97 relatos breves de composición independiente, uno por cada tag del catálogo:

- Código base: género `original-short-prose-2` (30 textos).
- Variante regional: género `original-variant-short-prose-2` (67 textos).
- Total nuevo: 97 escritos únicos.
- Corpus resultante: 679 documentos (210 base + 469 regionales), siete por cada uno de los 97 tags.
- Las 97 piezas tienen IDs y source IDs exclusivos; ningún texto nuevo duplica otro texto existente.
- Cada registro conserva idioma base, tag exacto, script, dirección, familia literaria, partición y procedencia.

La estructura total por tag es: dos narraciones cortas, dos diálogos, una descripción, una carta y una narración extendida de tres párrafos.

## Ejecución técnica

El preparador `scripts/prepare-written-corpus-30.mjs` carga dos shards JSONL, exige los dos géneros cortos para cada tag base/regional y emite `shortProseStructure` (documentos, mínimo/máximo/promedio por tag y tags con dos muestras). Los 679 escritos deben pasar individualmente por `acquireSourceText`; el reporte conserva hashes y métricas, no el texto fuente ni spans.

Comandos reproducibles:

```sh
npm --prefix 2 run prepare:written-corpus-30
npm --prefix 2 run test
```

## Procedencia y límites

Todos los textos son originales del proyecto, escritos con asistencia de IA (`humanAuthored:false`, `thirdPartyContentUsed:false`, `goldStatus:not-gold`). No se usó contenido de terceros. Las muestras regionales están compuestas para su tag declarado, pero no constituyen certificación dialectal, revisión de hablante nativo ni gold. La presencia y extracción de superficie no demuestran naturalidad plena ni interpretación narrativa correcta.

**G-DATA-30 y G-EXTRACT-30 no se incrementan por estos escritos sintéticos.** La fase de interpretación permanece bloqueada. No se modificó ninguna ruta fuera de `2/`.

## Pruebas añadidas o ampliadas

- Cobertura de siete escritos por tag: 30/30 códigos base y 67/67 variantes.
- Unicidad de 679 IDs de documento, 679 source IDs y 679 cuerpos de texto.
- Cobertura 97/97 de la segunda narración corta.
- Verificación de familia, género y procedencia real.
- Ejecución integral de cada entrada por el observador de adquisición.
- Se mantienen las regresiones DATA-62 y DATA-63 sobre presupuestos y colas UTF-16.

## Resultado de CI

**CI confirmada:** run [46835260976](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46835260976) procesó 679/679 documentos completos (210 base + 469 regionales), 0 parciales, 173.579 unidades, 0 discrepancias de escritura/dirección y 97/97 tags con dos relatos cortos (194 documentos). Suite Área 2 **1.024/1.024 pass**; typecheck/build de Área 2 y auditoría QA 30 idiomas / 97 variantes: success. El workflow general concluyó failure por el build independiente de Área 3; sus pruebas y la integración 2→3 quedaron skipped. No se modificó Área 3.
