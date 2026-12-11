# DATA-30 — ablación controlada de ventana contextual

**Fecha:** 2026-12-11  
**Experimento:** `baseline-v0.2` frente a `longer-context-v0.5`.

| Parámetro | Baseline | Candidato |
|---|---:|---:|
| Ventana contextual | 8 code points | 16 code points |
| Vocabulario máximo | 4.096 | 4.096 |
| Embedding | 8 | 8 |
| Capa oculta | 16 | 16 |
| Épocas | 2 | 2 |
| Tasa de aprendizaje | 0,035 | 0,035 |
| Muestras máximas | 48.000 | 48.000 |
| Muestras por documento | 96 | 96 |
| Muestras máximas por locale | 512 | 512 |
| Semilla | 30120826 | 30120826 |

Solo cambia la ventana contextual. Los candidatos usan los mismos documentos train-only, los mismos splits, semilla y presupuesto. La selección usa exclusivamente calibration: cross-entropy macro equilibrada por 30 idiomas y 97 variantes, con las guardas existentes por variante y peor decil. El conjunto test no participa en selección ni ajuste.

Una mejora solo se declara si `longer-context-v0.5` supera al baseline en calibration y confirma la ventaja en el mismo test retenido sin regresiones lingüísticas desproporcionadas. Más parámetros de entrada no equivalen por sí solos a mayor capacidad útil.

El informe final debe conservar hiperparámetros, pérdida, perplexity, bits por byte, exactitud de siguiente carácter, métricas por idioma/variante y generación por idioma.
