# DATA-30 — ablación controlada de ventana contextual

**Fecha:** 2026-12-11  
**Alcance:** únicamente el candidato autoregresivo de caracteres de `2/`.

## Hipótesis verificable

El modelo de caracteres usa una ventana fija de 8 code points. Una ventana de 16 puede aportar contexto ortográfico y morfológico adicional. La hipótesis se evalúa con una ablación de una sola variable; no se da por cierta de antemano.

## Comparación

| Parámetro | Referencia | Candidato |
|---|---:|---:|
| Ventana contextual | 8 | 16 |
| Vocabulario máximo | 4.096 | 4.096 |
| Embedding | 8 | 8 |
| Capa oculta | 16 | 16 |
| Épocas | 2 | 2 |
| Tasa de aprendizaje | 0,035 | 0,035 |
| Muestras máximas | 48.000 | 48.000 |
| Muestras máximas por locale | 512 | 512 |
| Semilla | 30120826 | 30120826 |

Se mantienen idénticos los documentos train-only, sus hashes y particiones, el muestreo, la semilla y el presupuesto de optimización. La única variable experimental es la longitud contextual.

## Selección y evaluación

- La selección del candidato se realiza mediante calibración, con macro cross-entropy equilibrada por 30 idiomas y 97 variantes.
- Se mantiene el control de regresiones por variante y del peor decil.
- El test retenido no participa en selección ni ajuste; solo se evalúa después de elegir el candidato.
- El informe debe conservar cross-entropy, perplexity, bits por byte, next-character accuracy y métricas macro por idioma/variante, además de la comparación por candidato.
- La contribución MOT sigue verificándose por idioma y por candidato.

## Estado

Experimento implementado; pendiente de CI y entrenamiento con los datos autorizados. No se afirma mejora hasta que el candidato de contexto 16 venza al baseline en calibración y confirme el resultado en el mismo test retenido sin rebasar las guardas de robustez.
