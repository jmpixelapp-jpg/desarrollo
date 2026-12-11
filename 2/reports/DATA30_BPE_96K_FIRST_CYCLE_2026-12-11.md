# DATA-30 — primer ciclo BPE con presupuesto ampliado (2026-12-11)

## Alcance y reproducibilidad

Experimento ejecutado en la rama `data30/bpe-96k-balanced-training-20261211`, exclusivamente con documentos y suplementos originales ya presentes en Área 2. No se incorporaron corpus externos en esta primera ejecución. El test retenido permaneció separado de la selección, que usa únicamente calibración.

- Commit del primer experimento: `2c486c2c3e308adc1d905e5224255144cddb3c78`.
- CI de entrenamiento: [run 48830275968](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48830275968), resultado `success`.
- Integración Folder 2/3: [run 48830275905](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48830275905), resultado `success`.
- Integración de contratos y suites de Folder 1/2/3: [run 48830275841](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48830275841), resultado `success`.

## Cambio medido

El presupuesto anterior de BPE consumía 43.200 ventanas: 1.440 por cada idioma base. El nuevo límite eleva el tope global a 96.000, las posiciones por documento a 96 y los topes por locale/idioma a 3.200, sin cambiar corpus, semilla, épocas ni dimensiones de MLP/Transformer.

El consumo real del primer smoke ampliado fue 76.680 ventanas en MLP y 76.680 en Transformer, con 2.556 ventanas por idioma base. El tope 96.000 es capacidad configurada, no consumo real.

## Comparación del BPE-MLP en el mismo test retenido

| Métrica | Referencia 48k | Candidato 96k | Cambio |
|---|---:|---:|---:|
| Ventanas realmente consumidas | 43.200 | 76.680 | +77,5 % |
| Ventanas por idioma | 1.440 | 2.556 | +77,5 % |
| Muestras de evaluación | 3.840 | 3.840 | — |
| Bytes objetivo UTF-8 | 8.075 | 8.075 | — |
| Entropía cruzada | 5,1830196 | 4,6105095 | -11,1 % |
| Bits por byte | 3,5558717 | 3,1630944 | -11,1 % |
| Precisión siguiente token | 5,3646 % | 7,3438 % | +1,98 puntos |

Macro promedio por idioma base en el candidato 96k: entropía cruzada 4,6006656; bits/byte 3,3261506; precisión siguiente token 7,9123 % (30 grupos).
Macro promedio por variante exacta: entropía cruzada 4,7954337; bits/byte 3,4301979; precisión siguiente token 7,3293 % (97 grupos).

## Criterio de selección MLP/Transformer

El Transformer de presupuesto ampliado obtiene mejores cifras globales en test que el MLP, pero la selección no utiliza test. En calibración, el Transformer registró regresiones superiores al umbral en 27 de 97 variantes y no superó la puerta de robustez. El candidato seleccionado fue por ello `bpe-mlp`; ningún checkpoint se declara apto para producción.

## Cobertura y límites de afirmación

El entrenamiento consumió 1.522 documentos de 19 fuentes de escritura original, 587.112 puntos de código Unicode, los 30 idiomas base y 97 etiquetas exactas. La generación experimental produjo al menos un token nuevo por idioma para el MLP.

Este smoke no demuestra comprensión lingüística ni calidad humana de generación. El modelo permanece experimental; el informe no acredita datos de variantes a partir de etiquetas base.

## Siguiente ciclo de adquisición autorizado

Se ha incorporado por separado a esta PR la activación en GitHub Actions del subconjunto IndicCorpV2 fijado y aprobado en el registro de Área 2: CC0-1.0, commit `cc702752758fc4ee2c62ce0bdd1e7a0acbb8b0eb`, cuatro ficheros fijados por Git blob SHA-1/SHA-256, solo `bn`, `hi`, `ta` y `ur`, train-only. No se cuenta como corpus original ni como evidencia de las variantes regionales; queda excluido de calibración, test y runtime. La segunda ejecución de CI debe comprobar cuántos documentos y ventanas de esos cuatro idiomas se incorporan realmente antes de declarar su impacto.

Common Voice no se activa porque su workflow requiere `MDC_API_KEY`. No se activan fuentes sin autorización específica. No se cambió la allowlist ni se tocaron carpetas fuera de `2/`.
