# Auditoría de evidencia de conectores — 2026-12-03

## Cambio implementado

El informe producido por `scripts/analyze-own-language-sample-drafts.mjs` conserva ahora, por muestra, cada candidato conectivo devuelto por el escáner multilingüe, no solo el total agregado.

Cada candidato conserva:
- identificador del candidato, categoría y forma léxica;
- evidencia exacta del texto fuente (offsets UTF-16 y fragmento);
- contexto izquierdo y derecho, también con evidencia y offsets;
- estado explícito `lexical-candidate-not-clause-relation`.

El resumen incorpora `connectiveCandidateCountsByKind`. El esquema del informe se incrementó a `assistant-generated-synthetic-sample-analysis-0.2.0`.

## Guardas de regresión

La integración de muestras valida que:
- cada fragmento de evidencia coincide exactamente con el snapshot;
- los contextos izquierdo y derecho coinciden con el texto original;
- los contextos no invaden el span del candidato;
- cada candidato tiene categoría y forma léxica.

## Límites semánticos

Un candidato léxico no demuestra que exista una relación entre cláusulas. Las formas pueden ser homógrafas, tener funciones discursivas o sintácticas distintas y aparecer en contextos no conectivos. El escáner no resuelve alcance, dependencia, causalidad ni subordinación. Los datos de prueba continúan siendo borradores sintéticos sin revisión humana ni anotación gold.

## Validación

La modificación se ha incorporado a la rama `area3/verb-frame-bridge-30-language-regression`. La ejecución CI del HEAD que contiene este cambio debe verificarse antes de marcar esta tanda como aprobada. No se atribuye aquí ningún resultado de ejecución no observado.
