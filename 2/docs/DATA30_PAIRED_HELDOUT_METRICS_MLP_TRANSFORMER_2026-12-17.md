# DATA-30 — métricas held-out agrupadas para ambos optimizadores (2026-12-17)

**Ámbito:** exclusivamente `2/`.  
**Rama:** `data30-cli-resumable-epoch-target-20261216`.  
**PR:** #921.

## Brecha identificada

El entrenador nativo calculaba evaluación agregada para MLP y Transformer, pero solo publicaba métricas held-out agrupadas por idioma y variante para Transformer. Esto dejaba sin desglose equivalente al MLP, aunque ambos optimizadores consumen el mismo inventario train-only y deben compararse sobre el mismo test propio.

## Cambio aplicado

- Se generan evaluaciones held-out MLP agrupadas por cada uno de los 30 idiomas base y las 97 variantes.
- Se conservan las evaluaciones Transformer agrupadas ya existentes.
- La ejecución falla de forma explícita si cualquiera de los dos optimizadores no devuelve los 30 grupos de idioma y 97 grupos de variante.
- El informe privado `report.json` conserva los cuatro desgloses: MLP por idioma/variante y Transformer por idioma/variante.
- La salida CLI expone los conteos de grupos evaluados por optimizador, sin publicar texto del corpus.

## Validación añadida

La integración determinista Tatoeba CC0 + Wikisource ahora comprueba los 30 idiomas y 97 variantes en los dos modelos. La prueba de contrato verifica que el informe conserva los cuatro campos agrupados.

## Interpretación y límites

Las métricas se calculan sobre el mismo test reservado del corpus original del proyecto; el recibo declara `externalExamplesUsed: 0`. Esto mejora la observabilidad comparativa, pero no constituye una mejora de calidad ni demuestra comprensión humana. El entrenamiento DATA-30 con adquisición externa real sigue pendiente de una ejecución nativa con recibo privado verificable.

## Revisión adicional de regresión

En la revisión de la integración se detectó que dos aserciones repetían por error el conteo del MLP, en lugar de comprobar por separado los mapas MLP y Transformer. Se corrigió la prueba para exigir explícitamente 30 idiomas y 97 variantes en ambos optimizadores, también en el escenario de dos fuentes. Además, la integración compara los campos `heldOutEvaluation` y `models` persistidos en `report.json` con el informe retornado en memoria.

Esta corrección fortalece la detección de regresiones en el contrato del informe; no modifica pesos, datos ni métricas y no constituye evidencia de entrenamiento de producción.
