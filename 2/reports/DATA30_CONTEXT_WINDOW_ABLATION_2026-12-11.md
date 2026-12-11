# DATA-30 — comparación controlada de ventana contextual

**Fecha:** 2026-12-11

El candidato autoregresivo `longer-context-v0.5` duplica la ventana de contexto de 8 a 16 code points. Vocabulario (4.096), embedding (8), capa oculta (16), épocas (2), tasa de aprendizaje (0,035), límite de 48.000 muestras, 512 muestras por locale y semilla (30120826) se mantienen iguales al candidato `baseline-v0.2`. La única variable cambiada es el contexto.

La selección usa únicamente calibración por 30 idiomas y 97 variantes con guardas contra regresiones por variante y peor decil. El test retenido solo se evalúa después de elegir; no se usa para optimizar. La mejora no se declara hasta comparar el informe del mismo test.

En paralelo, el informe exige muestras de MOT por cada uno de sus nueve idiomas en cada candidato de caracteres y en BPE/Transformer, no solo un contador global por fuente.
