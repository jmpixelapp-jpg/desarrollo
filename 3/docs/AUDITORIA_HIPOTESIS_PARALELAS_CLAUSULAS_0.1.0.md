# Auditoría de hipótesis paralelas entre cláusulas (0.1.0)

Fecha: 2026-12-03. Área exclusiva: `3/` (COMPRENSIÓN-30).

## Cambio ejecutable

`multilingual-clause-hypothesis-audit.ts` compone la auditoría existente del grafo de cláusulas y hace explícitas tres situaciones que antes quedaban dispersas entre las aristas:

- varias etiquetas para el mismo par ordenado de proposiciones (`competing-labels`);
- varias anotaciones con una misma etiqueta (`repeated-same-label`);
- anotaciones en ambas direcciones para el mismo par no ordenado (`reciprocal-direction-hypotheses-review-only`).

El informe conserva IDs, etiquetas, spans y procedencia de cada hipótesis. Cada grupo también publica conteos separados de relaciones humanas y sintéticas, junto con el número de spans distintos, para evitar que una mezcla de orígenes quede reducida a una etiqueta de procedencia sin cuantificación. No elimina anotaciones ni escoge una lectura preferida. Las direcciones recíprocas son una señal de revisión, no una contradicción gramatical.

## Contrato y validación

La entrada usa snapshots, marcos y relaciones ya validados por `auditMultilingualClauseGraph`. Por tanto, las evidencias deben corresponder exactamente al proyecto, documento, revisión y offsets del snapshot; los endpoints deben tener marcos válidos.

Pruebas añadidas: etiquetas competidoras, repetición de la misma etiqueta, direcciones recíprocas, procedencia, orden determinista y rechazo de evidencia inválida y conteos de procedencia por grupo. Ejecutar desde `3/` con `npm test` (Node.js >=22.13.0).

## Límites de aceptación

Los casos nuevos son fixtures sintéticos. No prueban comprensión ni gramática de ningún idioma, y no cuentan como revisión humana. Las etiquetas continúan siendo anotaciones explícitas. La aceptación requiere CI verde y adjudicación lingüística humana competente; no se cambia ningún gate de corpus ni el estado 0/30 de comprensión humana validada.
