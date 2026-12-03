# DATA-112 — métricas de adquisición por cada tag objetivo

**Fecha:** 3 de diciembre de 2026  
**Área:** `2/` — adquisición y preparación de escritos  
**Estado Git:** implementación en `area2/data112-per-tag-acquisition-audit`; pendiente de CI y revisión; todavía no integrado en `main`.

## Brecha que corrige

El auditor global ya resumía adquisición por idioma base y comprobaba la presencia de los 97 tags, pero no exponía las métricas técnicas de adquisición para cada variante individual. Una variante podía estar representada en el inventario sin que el informe mostrara separadamente sus documentos completos/parciales, unidades o residuos.

## Implementación

`scripts/audit-owned-written-corpus.mjs` ahora construye `acquisition.byTag` con una fila para cada tag del registro de objetivos, no solo para los que tengan documentos. Cada fila incluye:

- documentos inventariados, completos y parciales;
- puntos de código, grafemas y unidades procesadas;
- grafemas no resueltos;
- discrepancias de escritura y dirección.

El resumen por idioma base se conserva sin cambios. La vista por tag es adicional y no altera el inventario, los textos fuente, el léxico, los estados de revisión ni las puertas de aceptación.

## Prueba de regresión

`tests/owned-written-corpus-by-tag.test.mjs` crea un corpus temporal con tags `en`, `en-US` y `es`, inyecta resultados de adquisición completos y parciales y comprueba que:

1. las variantes se contabilizan por separado;
2. se agregan correctamente unidades, grafemas no resueltos y discrepancias;
3. el estado general pasa a revisión cuando hay adquisición parcial o mismatch;
4. el informe no revela el texto fuente.

## Ejecución

El comando existente usa automáticamente el nuevo campo:

```bash
npm --prefix 2 run audit:owned-written-corpus:acquire
```

La prueba forma parte de la suite habitual:

```bash
npm --prefix 2 test
```

## Límites

Esta ampliación mejora la trazabilidad técnica de los 97 tags. No evalúa naturalidad, corrección semántica, autenticidad humana, adecuación dialectal ni estado gold. No cambia `G-DATA-30`, `G-EXTRACT-30` ni habilita interpretación del producto. El recuento real del corpus y el resultado CI se registrarán solamente después de ejecutar el workflow sobre esta rama.
