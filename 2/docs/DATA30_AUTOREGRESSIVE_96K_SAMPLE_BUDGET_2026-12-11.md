# DATA-30 — presupuesto de entrenamiento autoregresivo de 96k

**Fecha:** 2026-12-11  
**Ámbito:** exclusivamente `2/`  
**Estado:** evidencia experimental existente; CI de confirmación del nuevo par de candidatos pendiente.  
**Modelo:** predictor neuronal autoregresivo de caracteres; no equivale a comprensión semántica.

## Evidencia medida

En la ejecución [48813295419](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48813295419), el paso de entrenamiento y evaluación terminó y produjo un recibo completo. La comprobación posterior del workflow falló porque el informe contenía tres candidatos mientras el workflow exigía dos; el fallo ocurrió después de producir las métricas y no invalida los cálculos del recibo. La siguiente ejecución satisfactoria de smoke [48814343504](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48814343504) confirmó el par anterior (48k + muestreo equitativo), pero no volvió a ejecutar el candidato de 96k.

El recibo de 48813295419 comparó ambos candidatos con el mismo conjunto de 5.000 objetivos retenidos, la misma semilla y la misma partición DATA-77:

| Métrica retenida | Referencia v0.3 (48.000 muestras) | Candidato v0.5 (94.175 muestras) |
|---|---:|---:|
| Cross-entropy | 3,6890259 | **3,5771592** |
| Perplexity | 40,0058574 | **35,7717755** |
| Exactitud siguiente carácter | 0,1678 | **0,1708** |
| Bits por byte UTF-8 | 3,1995547 | **3,1025309** |
| Objetivos retenidos | 5.000 | 5.000 |

El candidato v0.5 consumió **94.175 muestras** de **1.522 documentos** distribuidos en 30 idiomas, 97 variantes y 19 fuentes del corpus propio/suplementario. No se atribuyen estas muestras a corpus externos: esta ejecución fue DATA-77-only. La disponibilidad por idioma fue desigual porque el selector no duplica muestras ni inventa material.

En calibración, v0.5 obtuvo macro cross-entropy 3,4611073, frente a 3,6970031 de la referencia. Pasó el control robusto por variante: 8/97 variantes con regresión superior a 0,02 (8,25 %), regresión máxima 0,223781, bajo el límite de 0,25; la media del peor decil también mejoró de 6,485158 a 6,257146. La selección se hizo en calibración; el test retenido se utilizó después, solo para evaluación.

La mejora observada en el test es de 3,03 % en bits por byte y 10,63 % en cross-entropy, con mejora pequeña en exactitud siguiente carácter. El resultado es predictivo y experimental; no demuestra fluidez, comprensión semántica, calidad humana ni aptitud de producción.

## Cambio aplicado al ciclo rutinario

El entrenamiento rutinario compara ahora:

1. `expanded-sample-budget-v0.3`: referencia de 48.000 muestras.
2. `expanded-external-feed-v0.5`: candidato de 96.000 muestras, también cuando el smoke usa solo DATA-77.

La variante `equal-base-language-sample-budget-v0.8` queda disponible únicamente con `DATA30_RUN_EQUAL_BASE_LANGUAGE_ABLATION=1`. En la evaluación anterior obtuvo algo más de exactitud siguiente carácter, pero falló la barrera de generalización: 47/97 variantes regresaron más de 0,02 y la regresión máxima fue 0,838849. No debe competir automáticamente en cada ciclo hasta que cambie la evidencia de datos o de muestreo.

Cuando hay corpus externos admitidos, el candidato de capacidad `expanded-external-feed-capacity-v0.7` sigue comparándose con v0.5 usando la misma distribución de entrenamiento. No se relajan las comprobaciones de licencia, procedencia, train-only, hash o separación del test.

## Validación pendiente

- CI debe comprobar exactamente dos candidatos en el smoke DATA-77 habitual.
- El informe nuevo debe confirmar que v0.5 consume más muestras que la referencia y que la selección supera la barrera robusta de calibración.
- Se deben comparar las mismas 5.000 posiciones retenidas y conservar desglose por idioma y variante.
- Mantener `humanGold=false` y `productionEligible=false`.

No se declara aún una mejora de `main` por el cambio de configuración: la siguiente ejecución CI de esta rama debe reproducir el resultado con el par de candidatos corregido.
