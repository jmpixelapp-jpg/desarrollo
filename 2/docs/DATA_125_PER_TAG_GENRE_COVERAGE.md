# DATA-125 — distribución de familias y géneros por idioma/tag

**Área:** 2 — adquisición y preparación.  
**Estado:** implementación propuesta en rama; requiere CI sobre el HEAD final.  
**Alcance:** diagnóstico agregado del corpus original asistido por IA. No altera DATA-30 ni las puertas de aceptación.

## Brecha

El auditor DATA-119 ya mide extensión, párrafos, diversidad aproximada, puntuación y similitud superficial. Sin embargo, no resume por idioma y tag qué valores exactos de `family` y `genre` aparecen en el inventario. Un conteo total puede ocultar que un tag regional no tiene documentos o que la distribución de géneros está concentrada en pocas variantes.

## Cambio ejecutable

`analyzeOriginalWrittenCorpusQuality` incorpora `contentTaxonomy`:

- `byBaseLanguage`: documentos, familias distintas y géneros distintos por cada idioma base;
- `byTag`: los mismos recuentos para cada tag del catálogo, incluidos los tags sin documentos;
- `families` y `genres`: etiquetas exactas declaradas en cada registro con su número de documentos;
- orden lexicográfico determinista para facilitar diffs y auditorías reproducibles.

No se normalizan ni infieren etiquetas. La salida es agregada y no incluye texto fuente, IDs documentales, IDs de fuente ni hashes individuales.

## Verificación

```bash
npm --prefix 2 run build
node --test 2/tests/original-written-genre-coverage.test.mjs
npm --prefix 2 test
npm --prefix 2 run audit:original-writing-quality
```

La última orden ejecuta el inventario real presente en el checkout. Su resultado debe adjuntarse al recibo de CI antes de considerar comprobada la cobertura del corpus.

## Interpretación y límites

Las familias y los géneros proceden de metadatos declarados por el preparador. La distribución muestra presencia y concentración de etiquetas, no demuestra que un texto cumpla realmente el género, ni evalúa gramática, naturalidad, originalidad semántica o calidad narrativa. Las fixtures son pruebas técnicas propias; no son corpus humano ni gold. No se activan gates, no se promueve contenido al producto y no se inicia la fase de interpretación.
