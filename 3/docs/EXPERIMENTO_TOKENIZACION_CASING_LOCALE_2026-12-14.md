# Experimento: tokenización con casing sensible al locale — 2026-12-14

## Problema observado
El tokenizador de `narrative-neural-sequence-engine` seleccionaba fronteras de palabra con el locale de la variante, pero normalizaba mayúsculas con `toLocaleLowerCase("und")`. Para turco y azerí, esto fusiona o altera distinciones ortográficas: `I` debe convertirse en `ı` y `İ` en `i` bajo `tr-TR` / `az-Latn-AZ`.

## Hipótesis
Aplicar el casing Unicode con el locale exacto de la variante antes de segmentar preservará distinciones léxicas relevantes y reducirá colisiones de representación en los idiomas afectados, sin cambiar el comportamiento de otros locales.

## Cambio
- Normalización NFKC seguida de `toLocaleLowerCase(locale)`.
- Fallback a `und` solo cuando el locale no sea válido/no esté disponible.
- La segmentación sigue usando el mismo locale y el mismo fallback Unicode existente.
- Pruebas deterministas para `tr-TR` y `az-Latn-AZ`.

## Verificación y alcance
- Pruebas nuevas usan únicamente cadenas sintéticas mínimas para validar el contrato de casing; no son corpus, entrenamiento ni evaluación de comprensión.
- No se modifican pesos, datos, etiquetas, particiones ni arquitectura.
- Hipótesis de mejora lingüística localizada; aún no demuestra una mejora neuronal ni narrativa. Requiere CI y una evaluación controlada por locale antes de atribuir efecto de comprensión.
- Los locales no admitidos conservan el fallback `und` para evitar fallos de inferencia.

## Decisión
Conservar como corrección del preprocesamiento candidato si pasan type-check y suite; evaluar su impacto con ejemplos legítimamente admitidos de `tr` y `az` en la siguiente comparación, sin mezclar el cambio con otros experimentos.
