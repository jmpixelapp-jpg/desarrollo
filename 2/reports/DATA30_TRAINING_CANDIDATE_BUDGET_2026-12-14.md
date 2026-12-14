# DATA-30 — presupuesto de candidatos de entrenamiento

**Fecha:** 2026-12-14  
**Ámbito:** exclusivamente `2/`.  
**Motivo:** evitar que cada entrenamiento de validación repita una batería de modelos que ya han servido como ablaciones de investigación.

## Plan normal de entrenamiento externo

Una ejecución con fuentes externas usa tres candidatos esenciales:

1. `expanded-sample-budget-v0.3`: referencia de 48.000 muestras.
2. `expanded-external-feed-v0.5`: comparación de dosis ampliada, con límite de 96.000 muestras.
3. `family-balanced-exact-locale-external-dose-v1.5`: comparación de 48.000 muestras que pondera las fuentes dentro de cada etiqueta regional exacta.

El selector conserva la calibración independiente de los **30 idiomas y 97 variantes** para cada candidato; se mantienen el gate de regresión regional y la evaluación reservada posterior a la selección. No se reducen idiomas evaluados, variantes, pruebas ni controles de procedencia.

## Ablaciones completas

Las variantes históricas v1.0, v1.1, v1.2, v1.3, v1.4, v0.7 y v0.9 continúan disponibles como investigación explícita. Para ejecutar esa batería ampliada se define:

`DATA30_RUN_FULL_EXTERNAL_ABLATIONS=1`

El muestreador v0.8 se controla por separado mediante `DATA30_RUN_EQUAL_BASE_LANGUAGE_ABLATION=1`. Por defecto esas pruebas no se entrenan repetidamente en cada workflow ordinario, porque varias ya han mostrado regresiones regionales o son pares de capacidad/tasa de aprendizaje. No se eliminan del código ni se presentan como candidatas ganadoras.

## Trazabilidad

El recibo de entrenamiento ahora declara `candidateEvaluationMode`, `candidateCount`, `candidateIds` y `fullExternalAblationsEnabled`. Así puede comprobarse exactamente qué modelos se entrenaron en una ejecución, en lugar de inferirlo por el número de documentos disponibles.

Esta optimización reduce ejecuciones redundantes; no garantiza por sí sola una mejora de calidad. El candidato v1.5 solo será aceptado si supera el gate completo en los 30 idiomas y 97 variantes y la comparación held-out.
