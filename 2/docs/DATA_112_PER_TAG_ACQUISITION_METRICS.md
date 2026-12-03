# DATA-112 — métricas de adquisición por cada tag objetivo

**Fecha:** 3 de diciembre de 2026  
**Área:** `2/` — adquisición y preparación de escritos  
**Estado Git:** integrado en `main` mediante PR #110 y commit `747cbfa47ba903029b964e9d43fd6a4beb23ffbf`.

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

## Validación CI e integración

- PR #110 fusionada en `main`: https://github.com/jmpixelapp-jpg/desarrollo/pull/110.
- Commit de integración: `747cbfa47ba903029b964e9d43fd6a4beb23ffbf`.
- Área 2 → Área 3, workflow #47152544617: `success`; suite de Área 2 1.142/1.142, auditoría QA aprobada, suite de Área 3 2.303/2.303 e integración 2→3 16/16.
- Integración transversal, workflow #47152544658: `success`; suite de Área 2 1.142/1.142, auditoría QA aprobada, suite de Área 3 2.303/2.303 e integración 1→2→3 23/23.
- La regresión nueva aparece como test 698 de la suite: `la auditoría de adquisición conserva métricas independientes para cada tag`.

La validación CI acredita compilación, suites e integración del cambio y su test con corpus temporal. No significa que el comando global se haya ejecutado sobre los 2.989 documentos en este workflow. Para obtener la distribución real por cada tag, ejecutar `npm --prefix 2 run audit:owned-written-corpus:acquire` y conservar su informe agregado.

## Estado integrado y límites

DATA-112 está integrado en `main`. La vista `acquisition.byTag` agrega datos separados para cada tag del catálogo, incluidos tags sin documentos. No evalúa naturalidad, corrección semántica, autenticidad humana, adecuación dialectal ni estado gold. No cambia `G-DATA-30`, `G-EXTRACT-30` ni habilita interpretación del producto.

Esta ampliación mejora la trazabilidad técnica de los 97 tags. No evalúa naturalidad, corrección semántica, autenticidad humana, adecuación dialectal ni estado gold. No cambia `G-DATA-30`, `G-EXTRACT-30` ni habilita interpretación del producto. La suite CI confirmó la regresión con corpus temporal; la ejecución global de este auditor sobre los 2.989 documentos de `main` queda como comprobación separada.
