# DATA-193 — Presupuesto reproducible para entrenamiento smoke multifuente

**Fecha:** 2026-12-09  
**Área:** 2 — DATA-30  
**Estado:** aplicado en la rama; CI debe confirmar entrenamiento y evaluación.

## Problema corregido

La matriz de cuatro candidatos del smoke ejecutaba hasta 24.000 muestras por época, tres épocas y vocabularios de hasta 8.192 símbolos. El predictor actual calcula softmax y gradientes sobre todo el vocabulario en cada muestra; ese presupuesto multiplica innecesariamente el tiempo de CI y retrasa la comprobación integrada de las cuatro fuentes.

## Cambio

Se mantienen cuatro candidatos comparables, la selección por calibración y la evaluación retenida en 30 idiomas y 97 variantes, pero se limita el coste del smoke:

| Candidato | Vocabulario máx. | Muestras | Épocas | Dimensión oculta |
|---|---:|---:|---:|---:|
| baseline-v0.2 | 1.024 | 4.000 | 1 | 8 |
| expanded-vocabulary-context-v0.3 | 2.048 | 5.000 | 1 | 12 |
| multilingual-balanced-long-context-v0.4 | 3.072 | 6.000 | 1 | 16 |
| cjk-expanded-vocabulary-v0.5 | 4.096 | 6.000 | 1 | 16 |

El muestreo sigue balanceado por locale exacto y fuente. El entrenamiento sigue incluyendo corpus original DATA-30, Tatoeba CC0, MASSIVE 1.1 y Wikisource; no se relajan las comprobaciones de licencia, hash, procedencia, atribución, privacidad, particiones ni uso real de cada fuente.

## Alcance y límites

Este presupuesto acelera la validación automatizada y la selección experimental; **no** se presenta como entrenamiento final ni como prueba de calidad superior. Los resultados deben compararse con el mismo presupuesto y particiones. La evaluación retenida debe seguir cubriendo 30 idiomas y 97 tags con muestras positivas. Los modelos continúan marcados como experimentales y no aptos para producción.

El entrenamiento a escala mayor debe ejecutarse como trabajo separado y dimensionado para recursos de cómputo disponibles, una vez que el smoke multifuente sea estable.


## DATA-196 — preservación de objetivos EOS bajo presupuesto limitado (2026-12-09)

El primer entrenamiento multifuente completo adquirió las fuentes y entrenó cuatro candidatos, pero la validación detectó que el límite global de 4.000 muestras cortaba el muestreo antes de llegar a los finales de documento: el informe registró 0 objetivos EOS. El muestreador ahora reserva un objetivo EOS por bucket de idioma/variante exacta y fuente antes de distribuir los objetivos de caracteres restantes en round-robin. La reserva queda limitada al 5 % del presupuesto, mantiene los registros Tatoeba/MASSIVE de dos muestras sin EOS y conserva el equilibrio por fuente/locale. Se añadió una regresión que reproduce el truncamiento global y exige objetivos EOS positivos sin superar el 5 %. El entrenamiento anterior no se considera aprobado; la nueva ejecución debe confirmar el arreglo con el corpus real.
