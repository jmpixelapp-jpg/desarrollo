# Evaluación independiente por variante lingüística

## Propósito

`multilingual-variant-interpretation-evaluation.ts` añade una capa de evaluación estrictamente separada para las 97 etiquetas objetivo. Reutiliza el evaluador gold existente, pero ejecuta una evaluación independiente por cada pareja idioma/variante.

## Reglas

- Cada registro declara una etiqueta exacta del catálogo `TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE`.
- Los documentos fuente y los IDs de registro no pueden duplicarse entre variantes.
- Gold, predicciones y unidades se filtran por los IDs de los documentos de esa variante antes de llamar al evaluador base.
- Una variante sin documentos se informa como `not-evaluated`; no hereda métricas del idioma base ni de otra variante.
- `complete` exige que las 97 variantes estén medidas con gold adjudicado. Una cobertura parcial nunca se presenta como completa.
- Los fixtures sintéticos verifican el contrato; no son gold humano ni validación lingüística.

## API

- `evaluateMultilingualInterpretationByVariant(input)`
- `MultilingualVariantInterpretationEvaluationReport`
- `InterpretationVariantCoverage`
- `InterpretationLanguageVariantCoverage`

La salida conserva las métricas detalladas del evaluador base en cada variante con documentos, además de un resumen por idioma y el inventario completo de 97 etiquetas.

## Controles de integridad global entre variantes

Antes de particionar la evaluación, la capa wrapper comprueba que toda anotación gold, predicción y unidad apunte a un registro declarado y conserve el idioma de ese registro. También exige identificadores gold y de predicción globalmente únicos y unidades únicas por registro/idioma/fenómeno. Así, los elementos huérfanos o discordantes no desaparecen silenciosamente al filtrar cada variante. La validación de offsets, doble revisión, adjudicación y consistencia de cada unidad sigue delegada al evaluador base.

Estos controles son de integridad estructural. No prueban calidad lingüística ni sustituyen la adjudicación humana.
