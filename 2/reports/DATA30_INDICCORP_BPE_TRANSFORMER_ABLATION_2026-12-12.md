# DATA-30 — Ablación de IndicCorp en el Transformer BPE

**Fecha de ejecución:** 2026-12-12  
**Workflow:** [DATA-30 autoregressive neural LM smoke training #48986521572](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48986521572)  
**Job:** `train-and-evaluate-data77-only`  
**Commit evaluado:** `f1cf58cc272af935004a0afcedd8288cce555d7b`  
**Dataset externo:** IndicCorpV2, subconjunto CC0-1.0, revisión `cc702752758fc4ee2c62ce0bdd1e7a0acbb8b0eb`.

## Conclusión ejecutiva

IndicCorp contribuye a una mejora media pequeña pero medible del Transformer BPE en el conjunto de prueba retenido, con el tokenizador BPE fijo. La mejora no es uniforme: 69 de las 97 variantes mejoran en entropía cruzada y 28 empeoran. Por tanto, la evidencia justifica mantener IndicCorp como fuente experimental con controles por lengua y variante, pero **no** justifica declarar que mejora todas las variantes ni promover este checkpoint a producción.

Esta ablación mide solo la contribución de los documentos IndicCorp al entrenamiento del Transformer. El tokenizador se entrenó una sola vez y se mantuvo idéntico en ambos brazos; no es una ablación integral del efecto de IndicCorp sobre el tokenizador.

## Diseño emparejado

Se entrenaron dos Transformers BPE autoregresivos con:

- El mismo tokenizador BPE previamente entrenado.
- La misma arquitectura, configuración, semilla y tasa de aprendizaje.
- 3 épocas, dimensión de embedding 8, capa oculta 16 y contexto 4.
- 48.000 muestras de entrenamiento en cada brazo.
- Exactamente 1.600 muestras por cada uno de los 30 idiomas base.
- Los mismos documentos de calibración y el mismo test retenido.
- Evaluación separada por 30 idiomas base y 97 variantes exactas.
- Generación comprobada en los 30 idiomas.

El brazo con IndicCorp incluyó 1.856 documentos IndicCorp en el subconjunto de entrenamiento BPE y consumió 3.200 muestras reales de esa fuente: 800 por idioma en bengalí (bn), hindi (hi), tamil (ta) y urdu (ur). El brazo de control excluyó esos 1.856 documentos y verificó que no quedara ninguna muestra IndicCorp en el recibo. Su presupuesto se mantuvo en 48.000 muestras; los documentos de proyecto restantes rellenaron las cuotas.

| Comprobación | Con IndicCorp | Sin IndicCorp |
|---|---:|---:|
| Documentos de entrenamiento BPE | 3.378 | 1.522 |
| Muestras totales | 48.000 | 48.000 |
| Muestras por idioma base | 1.600 | 1.600 |
| Muestras IndicCorp | 3.200 | 0 |
| Idiomas representados | 30 | 30 |
| Variantes representadas | 97 | 97 |
| Configuración y tokenizador | Iguales | Iguales |

La ablación se detiene con error si cualquiera de las cuotas difiere, si queda una muestra IndicCorp en el control o si falla la evaluación 30/97 y la generación.

## Test retenido: métricas globales

El test retenido no se utilizó para elegir hiperparámetros. Ambos modelos evaluaron los mismos 3.840 objetivos y 8.097 bytes UTF-8; no hubo objetivos desconocidos.

| Métrica | Con IndicCorp | Sin IndicCorp | Diferencia con − sin |
|---|---:|---:|---:|
| Entropía cruzada | 4,63378 | 4,66965 | −0,03587 |
| Bits por byte UTF-8 | 3,17042 | 3,19496 | −0,02454 |
| Exactitud siguiente token | 6,5365 % | 5,8333 % | +0,7031 puntos porcentuales |
| Perplejidad | 102,90 | 106,66 | −3,76 |

Una menor entropía, menor bits por byte y menor perplejidad son mejores; una mayor exactitud es mejor.

## Promedios macro por grupo

| Agrupación del test | Métrica | Con IndicCorp | Sin IndicCorp | Diferencia |
|---|---|---:|---:|---:|
| 30 idiomas | Entropía cruzada | 4,62324 | 4,66781 | −0,04457 |
| 30 idiomas | Bits por byte | 3,34413 | 3,37583 | −0,03170 |
| 30 idiomas | Exactitud siguiente token | 6,9792 % | 5,8637 % | +1,1155 pp |
| 97 variantes | Entropía cruzada | 4,80632 | 4,86387 | −0,05755 |
| 97 variantes | Bits por byte | 3,44691 | 3,48562 | −0,03871 |
| 97 variantes | Exactitud siguiente token | 6,6205 % | 5,1546 % | +1,4659 pp |

En la comparación variante por variante, 69/97 mejoraron en entropía cruzada y 28/97 empeoraron. La mayor regresión observada fue en la variante hindi base (hi), +0,30093 de entropía cruzada; también empeoraron bn-BD (+0,24083), fa (+0,21571) y ta (+0,17468). Las mejoras mayores aparecieron en zh-CN (−0,40016), zh-HK (−0,38913), zh-TW (−0,30420) y ta-LK (−0,25051).

## Lenguas donde se incorporó IndicCorp

Diferencia de test retenido en entropía cruzada (con IndicCorp menos sin IndicCorp):

| Lengua base | Diferencia CE | Diferencia de exactitud | Lectura |
|---|---:|---:|---|
| Bengalí (bn) | +0,05243 | −0,52 pp | Empeora |
| Hindi (hi) | +0,07844 | −3,13 pp | Empeora |
| Tamil (ta) | −0,05915 | +5,08 pp | Mejora |
| Urdu (ur) | +0,03877 | +1,04 pp | Resultado mixto |

No se asignaron etiquetas regionales a documentos IndicCorp. La fuente aporta los idiomas base `bn`, `hi`, `ta` y `ur`; cualquier lectura de variantes debe basarse en su evaluación retenida, no en una variante regional inventada durante la importación.

## Interpretación y siguiente experimento

La fuente produce una señal positiva global bajo este presupuesto emparejado, pero la señal por lengua y variante es heterogénea. El test retenido es una medida de generalización del modelo completo sobre el test de proyecto; no demuestra que cada variante concreta reciba una ganancia causal por IndicCorp ni mide comprensión semántica.

Siguiente experimento recomendado: comparar proporciones de mezcla más bajas y calibradas por idioma base, manteniendo el mismo presupuesto y tokenizador fijo. La distribución candidata debe decidirse únicamente con calibración; el test retenido debe permanecer sin uso hasta la evaluación final. Deben bloquearse las configuraciones que reduzcan el volumen total de muestras o empeoren de forma desproporcionada la cola de variantes.

## Estado

- Ablación ejecutada y recibo verificado.
- Build de carpeta 2, suite de carpeta 2, suite de carpeta 3 e integración 2→3: correctos en el workflow asociado al PR #755.
- Ambos Transformers siguen siendo experimentales; el informe no promueve ningún modelo a producción.
- Los archivos fuente preparados y artefactos privados no se publican en GitHub. Este reporte contiene solo métricas agregadas, recibos y procedencia.
