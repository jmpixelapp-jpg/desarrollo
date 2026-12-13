# DATA-30 — control de frescura de Tatoeba CC0

**Fecha:** 13 de diciembre de 2026  
**Área:** exclusivamente `2/`  
**Rama de trabajo:** `data30/tatoeba-freshness-guard-20261213`

## Problema corregido

La política anterior validaba que `datasetVersion` fuera una fecha ISO válida y posterior al inicio de la autorización, pero aceptaba fechas futuras. Como el recibo de adquisición y el entrenador usan esa etiqueta para decidir si un paquete Tatoeba puede entrar al entrenamiento, una etiqueta futura podía hacer que un archivo antiguo pareciera una adquisición reciente.

## Cambio implementado

- `scripts/external-training-source-policy.mjs`: `isTatoebaFreshRetrievalDate(value, now)` valida el calendario y exige que la fecha no sea posterior al día UTC actual. El argumento `now` permite pruebas deterministas.
- `assertArea2ExternalDatasetAllowed` hereda el control más estricto al validar cada importación y uso de entrenamiento.
- `tests/external-training-source-policy.test.mjs`: se sustituyó la expectativa incorrecta que aceptaba fechas futuras por casos deterministas para hoy, ayer, futuro, fecha imposible y fecha anterior a la autorización.
- Se conservan el umbral de autorización del 8 de diciembre de 2026, la fuente oficial `sentences_CC0.csv`, la licencia CC0-1.0 y los pins exactos de reconstrucción histórica. No se amplía la lista de licencias ni se habilita el archivo general CC-BY.

## Validación y entrenamiento

La suite de política y de importación Tatoeba se ejecuta en GitHub Actions mediante el workflow existente `.github/workflows/area2-external-corpus-intake.yml`. La ejecución de entrenamiento posterior debe confirmar en el informe que Tatoeba aportó muestras al optimizador, que IndicCorpV2 aportó muestras en bn/hi/ta/ur y que la evaluación reservada cubrió 30 idiomas y 97 variantes.

**No se atribuye mejora al modelo por este cambio de política.** El cambio evita aceptar una fecha de adquisición falsa; solo una ejecución completa de entrenamiento y evaluación puede demostrar cambios de aprendizaje.

## Límites mantenidos

- Tatoeba sigue siendo una fuente auxiliar de entrenamiento, no corpus original de DATA-30.
- Las frases Tatoeba sin etiqueta regional explícita siguen mapeadas solo a idioma base; no acreditan cobertura de variantes regionales.
- Los textos fuente y los JSONL preparados permanecen privados y no se publican en Git ni en artefactos CI.
- Los informes agregados no equivalen a evaluación humana ni a certificación de comprensión.
