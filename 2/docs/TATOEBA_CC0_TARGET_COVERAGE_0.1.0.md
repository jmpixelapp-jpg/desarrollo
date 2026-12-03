# Cobertura honesta del export Tatoeba CC0 — Área 2

**Versión:** 0.1.0  
**Fecha:** 2026-12-03  
**Alcance:** instrumentación del importador privado; no incorpora datos descargados ni eleva puertas del producto.

## Problema

El export oficial `sentences_CC0.csv` identifica cada frase mediante un código de idioma ISO 639-3. Ese código permite mapear una frase a uno de los 30 idiomas base, pero no demuestra por sí solo una variante regional BCP 47. Por ejemplo, `por` puede acreditar portugués (`pt`), pero no permite afirmar que la frase sea brasileña (`pt-BR`).

El informe anterior mostraba idiomas observados y tags derivados del resultado del mapper, sin separar explícitamente la evidencia base de la regional. Eso podía inducir a interpretar presencia de un idioma base como cobertura de todas sus variantes.

## Cambio

Se añade `buildExternalTargetCoverage(records, catalog)` al importador `scripts/prepare-external-training-corpus.mjs`. El modo de descarga Tatoeba incluye ahora `targetCoverage` con:

- cobertura de idiomas base: presentes, faltantes y porcentaje sobre los 30;
- cobertura total de tags: presentes, faltantes y porcentaje sobre los 97;
- cobertura regional separada: tags regionales probados, no probados y porcentaje;
- política explícita `regionalTagsInferred: false`.

## Regla de evidencia

1. Un registro aceptado asignado a un idioma base acredita únicamente ese idioma base.
2. Un tag regional solo se acredita cuando el registro conserva un tag regional exacto admitido por el catálogo y `languageTagWasExplicit === true`.
3. Los tags regionales ausentes nunca se completan por herencia desde el idioma base.
4. La presencia de registros no significa volumen de entrenamiento suficiente. El estado de perfiles n-grama y sus umbrales continúa informado por separado.
5. El export Tatoeba se mantiene como corpus auxiliar de frases CC0 para entrenamiento superficial; no se clasifica como corpus literario ni como gold.

## Pruebas

La suite `tests/external-training-corpus.test.mjs` comprueba un catálogo reducido de cinco idiomas y nueve tags, con un registro explícito `pt-BR`. Verifica que `en`, `no` y `pt` figuren como idiomas base presentes, que solo `pt-BR` se cuente como regional probado, y que `en-US`, `nb` y `nn` sigan ausentes. También prueba rechazo de catálogos duplicados o malformados.

## Estado de adquisición

Este cambio **no afirma que Tatoeba haya sido descargado**. El runtime de esta sesión no resolvió DNS para el host oficial, así que no fue posible obtener el fichero ni producir cifras observadas de cobertura. La descarga real sigue siendo:

```bash
npm --prefix 2 run download:tatoeba-cc0-training -- --dataset-version 2026-11-28
```

El comando descarga únicamente el export oficial CC0, valida el host final HTTPS, tamaño y UTF-8, calcula SHA-256, filtra al catálogo y guarda los datos/modelos bajo `2/.private-training-corpus/`, fuera de Git. Tras ejecutarlo en un equipo con red, `preparation-report.json` debe usarse para comunicar los números reales.

## Límites

- No certifica dialecto, naturalidad nativa, autoría, calidad literaria ni comprensión semántica.
- No cambia DATA-30, G-DATA-30, G-EXTRACT-30 ni el inventario de corpus propio.
- No mueve textos externos al repositorio ni mezcla corpus externo con los suplementos originales asistidos por IA.
- No cambia ningún archivo de las áreas 1 o 3.
